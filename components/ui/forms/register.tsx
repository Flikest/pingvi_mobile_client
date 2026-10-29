import { logUp } from "@/api/sso";
import { CreateUserRequest } from "@/dto/sso";
import { Link } from "expo-router";
import { linkTo } from "expo-router/build/global-state/routing";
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

export function RegisterForm() {
    const [showPassword, setShowPassword] = useState(false);

    const [name, setName] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [password, setPassword] = useState<string>("");


    const handleRegister = async () => {
        const logUpRequest: CreateUserRequest = {
            name: name,
            email: email,
            password: password
        }

        const response = await logUp(logUpRequest)
        if (response.name !== "") {
            console.log("User created successfully");
            linkTo("/login")
        }
    }

    return (
        <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
        >
            <View style={styles.registerContainer}>
                <Text style={styles.title}>Create Account</Text>
                <Text style={styles.subtitle}>Join us today</Text>
                
                <View style={styles.formContainer}>
                    <View style={styles.inputWrapper}>
                        <Text style={styles.label}>Username</Text>
                        <TextInput 
                            style={styles.inputs} 
                            placeholder="Enter your username"
                            placeholderTextColor="#999"
                            onChangeText={setName}
                        />
                    </View>
                    
                    <View style={styles.inputWrapper}>
                        <Text style={styles.label}>Email</Text>
                        <TextInput 
                            style={styles.inputs} 
                            placeholder="Enter your email"
                            placeholderTextColor="#999"
                            keyboardType="email-address"
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            autoComplete="email"
                            textContentType="emailAddress"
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
                                onChangeText={setPassword}
                                placeholderTextColor="#999"
                                secureTextEntry={!showPassword}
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

                    <TouchableOpacity style={styles.button} onPress={handleRegister}>
                        <Text style={styles.buttonText}>Sign Up</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity>
                    <Link href={"/login"}>
                        <Text style={styles.loginLink}>Already have an account? Login</Text>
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
    registerContainer: {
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
    loginLink: {
        color: "#CCC",
        textAlign: 'center',
        fontSize: 14,
        marginTop: 15,
        fontFamily: "regular",
    }
});
