import { Link } from "expo-router";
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
import { EyeIcon, EyeOffIcon } from '../../../assets/svg/EyeIcons';

export function LoginForm() {
    const [showPassword, setShowPassword] = useState(false);
    const [loginIdentifier, setLoginIdentifier] = useState(""); // email or phone number
    const [password, setPassword] = useState("");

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
                        <Text style={styles.label}>Email or Phone Number</Text>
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

                    <TouchableOpacity style={styles.button}>
                        <Text style={styles.buttonText}>Sign In</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity>
                    <Link href={"/register"}>
                        <Text style={styles.registerLink}>Don`t have an account? Sign Up</Text>
                    </Link>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    )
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
});
