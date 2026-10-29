import { logIn, verify2FA } from "@/api/sso";
import { LogInRequest, LogInResponse } from "@/dto/sso";
import { saveToken } from "@/tokens/tokenStorage";
import * as Location from 'expo-location';
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import DeviceInfo from 'react-native-device-info';
import { EyeIcon, EyeOffIcon } from '../../../assets/svg/EyeIcons';

export function LoginForm() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [loginIdentifier, setLoginIdentifier] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const [code, setCode] = useState<string>("");
    const [jwt2FaToken, setJwt2FaToken] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const [loginLoading, setLoginLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [is2FAView, setIs2FAView] = useState<boolean>(false);

    const [device, setDevice] = useState<string>()
    const [lat, setLat] = useState<string>("")
    const [long, setLong] = useState<string>("")

    const getCurrentLocation = async (): Promise<{ lat: string; long: string }> => {
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                console.log('No access to geolocation');
                setLat("0");
                setLong("0");
                return { lat: "0", long: "0" };
            }
          
            let location = await Location.getCurrentPositionAsync({});
            const newLat = location.coords.latitude.toString();
            const newLong = location.coords.longitude.toString();
            
            setLat(newLat);
            setLong(newLong);
            
            console.log('Location obtained:', newLat, newLong);
            return { lat: newLat, long: newLong };
        } catch (error) {
            console.error('Error getting location:', error);
            setLat("0");
            setLong("0");
            return { lat: "0", long: "0" };
        }
    };


    const handleLogin = async () => {
        if (!loginIdentifier.trim() || !password) return;

        setLoginLoading(true);
        setError(null);

        try {
            // Сначала запрашиваем разрешение на геолокацию и получаем данные устройства
            const deviceName = await DeviceInfo.getModel();
            setDevice(deviceName);

            // Получаем координаты — используем возвращаемое значение напрямую,
            // а не состояние React, которое обновляется асинхронно
            const { lat: locationLat, long: locationLong } = await getCurrentLocation();

            const logInRequest: LogInRequest = {
                email: loginIdentifier.trim(),
                password,
                device: deviceName,
                lat: locationLat,
                long: locationLong
            };

            console.log('Login request:', {
                email: loginIdentifier.trim(),
                device: deviceName,
                lat: locationLat,
                long: locationLong
            });

            const response: LogInResponse = await logIn(logInRequest);

            console.log('Login response from server:', response);
            console.log('Response keys:', Object.keys(response || {}));
            console.log('accessToken:', response.accessToken);
            console.log('refreshToken:', response.refreshToken);
            console.log('sessionID:', response.sessionID);
            console.log('jwt_2fa_token:', response.jwt_2fa_token);

            // Поддерживаем оба варианта имён полей (camelCase и snake_case)
            const accessToken = response.accessToken || (response as any).access_token || "";
            const refreshToken = response.refreshToken || (response as any).refresh_token || "";
            const sessionID = response.sessionID || (response as any).session_id || "";
            const jwt2FaToken = response.jwt_2fa_token || "";

            if (jwt2FaToken !== "") {
                setJwt2FaToken(jwt2FaToken);
                setIs2FAView(true);
            } else if (accessToken && refreshToken && sessionID) {
                await saveToken("session_id", sessionID);
                await saveToken("access_token", accessToken);
                await saveToken("refresh_token", refreshToken);

                console.log('Tokens saved successfully');
                router.replace("/");
            } else {
                setError("Incorrect login or password");
            }
        } catch (e: any) {
            console.error('Login error:', e);
            setError(e.message || "Network error");
        } finally {
            setLoginLoading(false);
        }
    };   

    const handleVerify2FA = async () => {
        if (!code.trim()) return;

        setLoading(true);
        setError(null);

        try {
            const response: LogInResponse = await verify2FA({
                jwt_2fa_token: jwt2FaToken,
                code: code.trim()
            });

            console.log('2FA response from server:', response);

            const accessToken = response.accessToken || (response as any).access_token || "";
            const refreshToken = response.refreshToken || (response as any).refresh_token || "";
            const sessionID = response.sessionID || (response as any).session_id || "";

            if (accessToken && refreshToken && sessionID) {
                await saveToken("session_id", sessionID);
                await saveToken("access_token", accessToken);
                await saveToken("refresh_token", refreshToken);

                console.log('2FA tokens saved successfully');
                router.replace("/");
            } else {
                setError("Incorrect code");
            }
        } catch (e: any) {
            setError(e.message || "Network error");
        } finally {
            setLoading(false);
        }
    };

    if (is2FAView) {
        return (
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={styles.container}
            >
                <View style={styles.loginContainer}>
                    <Text style={styles.title}>Enter the code</Text>
                    <Text style={styles.subtitle}>A confirmation code has been sent to your email.</Text>

                    {error && <Text style={styles.error}>{error}</Text>}

                    <View style={styles.formContainer}>
                        <View style={styles.inputWrapper}>
                            <Text style={styles.label}>code</Text>
                            <TextInput
                                style={styles.inputs}
                                placeholder="777777"
                                placeholderTextColor="#999"
                                value={code}
                                onChangeText={setCode}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="numeric"
                                maxLength={6}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.button, styles.verifyButton]}
                            onPress={handleVerify2FA}
                            disabled={loading || !code.trim()}
                        >
                            <Text style={styles.buttonText}>
                                {loading ? "Examination..." : "Confirm"}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => {
                                setJwt2FaToken("");
                                setCode("");
                                setIs2FAView(false);
                                setError(null);
                            }}
                            style={styles.resendContainer}
                        >
                            <Text style={styles.resendLink}>Resend code</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity onPress={() => setIs2FAView(false)}>
                        <Text style={styles.backLink}>Back to the entrance</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        );
    }

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
        >
            <View style={styles.loginContainer}>
                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>Sign in to continue</Text>
                
                <View style={styles.formContainer}>
                    <View style={styles.inputWrapper}>
                        <Text style={styles.label}>Email</Text>
                        <TextInput 
                            style={styles.inputs} 
                            placeholder="Enter your email or phone number"
                            placeholderTextColor="#999"
                            value={loginIdentifier}
                            onChangeText={setLoginIdentifier}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoComplete="email"
                            textContentType="username"
                            importantForAutofill="yes"
                            autoCorrect={false}
                        />
                    </View>
                    
                    <View style={styles.inputWrapper}>
                        <Text style={styles.label}>Password</Text>
                        <View style={styles.passwordContainer}>
                            <TextInput 
                                style={styles.passwordInput}
                                placeholder="Enter your password"
                                placeholderTextColor="#999"
                                secureTextEntry={!showPassword}
                                value={password}
                                onChangeText={setPassword}
                            />
                            <TouchableOpacity 
                                onPress={() => setShowPassword(!showPassword)}
                                style={styles.eyeIcon}
                            >
                                {showPassword ? (
                                    <EyeOffIcon size={24} color="#999" />
                                ) : (
                                    <EyeIcon size={24} color="#999" />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.forgotPasswordContainer}>
                        <Text style={styles.forgotPasswordLink}>Forgot Password?</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, styles.loginButton]}
                        onPress={() => handleLogin()}
                        disabled={loginLoading}
                    >
                        <Text style={styles.buttonText}>
                            {loginLoading ? "Signing in..." : "Sign In"}
                        </Text>
                    </TouchableOpacity>
                </View>

                {error && <Text style={styles.error}>{error}</Text>}

                <TouchableOpacity>
                    <Link href={"/register"}>
                        <Text style={styles.registerLink}>Don`t have an account? Sign Up</Text>
                    </Link>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );

}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
    },
    loginContainer: {
        width: '85%',
        maxWidth: 400,
        backgroundColor: 'rgba(22, 18, 18, 0.85)',
        borderRadius: 20,
        padding: 25,
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 10,
        },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
        backdropFilter: 'blur(10px)',
    },
    title: {
        fontSize: 36,
        fontFamily: "bold",
        color: "#FFF",
        textAlign: 'center',
        marginBottom: 5,
    },
    subtitle: {
        fontSize: 16,
        color: "#CCC",
        textAlign: 'center',
        marginBottom: 30,
        fontFamily: "regular",
    },
    formContainer: {
        gap: 20,
        marginBottom: 20,
    },
    inputWrapper: {
        width: '100%',
    },
    label: {
        color: "#FFF",
        fontSize: 14,
        marginBottom: 8,
        marginLeft: 5,
        fontFamily: "medium",
    },
    inputs: {
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
        borderRadius: 15,
        color: "#FFF",
        padding: 15,
        fontSize: 16,
        backgroundColor: 'rgba(255,255,255,0.1)',
        width: '100%',
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
        borderRadius: 15,
        backgroundColor: 'rgba(255,255,255,0.1)',
        width: '100%',
    },
    passwordInput: {
        flex: 1,
        color: "#FFF",
        padding: 15,
        fontSize: 16,
    },
    eyeIcon: {
        padding: 15,
    },
    forgotPasswordContainer: {
        alignItems: 'flex-end',
        marginTop: -10,
    },
    forgotPasswordLink: {
        color: "#463df3",
        fontSize: 14,
        fontFamily: "medium",
    },
    button: {
        backgroundColor: '#463df3',
        borderRadius: 15,
        padding: 18,
        alignItems: 'center',
        marginTop: 10,
        shadowColor: "#463df3",
        shadowOffset: {
            width: 0,
            height: 5,
        },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    buttonText: {
        color: "#FFF",
        fontSize: 18,
        fontFamily: "bold",
    },
    registerLink: {
        color: "#CCC",
        textAlign: 'center',
        fontSize: 14,
        marginTop: 15,
        fontFamily: "regular",
    },
    error: {
        color: "#FF6B6B",
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 15,
        fontFamily: "regular",
    },
    loginButton: {
        backgroundColor: '#463df3',
        borderRadius: 15,
        padding: 18,
        alignItems: 'center',
        marginTop: 10,
        shadowColor: "#463df3",
        shadowOffset: {
            width: 0,
            height: 5,
        },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    verifyButton: {
        backgroundColor: '#463df3',
        borderRadius: 15,
        padding: 18,
        alignItems: 'center',
        marginTop: 10,
        shadowColor: "#463df3",
        shadowOffset: {
            width: 0,
            height: 5,
        },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    resendContainer: {
        alignItems: 'center',
        marginTop: 15,
    },
    resendLink: {
        color: "#463df3",
        fontSize: 14,
        fontFamily: "medium",
    },
    backLink: {
        color: "#CCC",
        textAlign: 'center',
        fontSize: 14,
        marginTop: 15,
        fontFamily: "regular",
    },
});
