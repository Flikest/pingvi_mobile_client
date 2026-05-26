import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export function ProposalToCreateWallet(){
    return (
        <View style={styles.container}>
            <View style={styles.card}>
                <Text style={styles.tagline}>FINANCIAL FREEDOM AWAITS</Text>
                
                <Text style={styles.title}>
                    Take Control of{'\n'}
                    <Text style={styles.titleAccent}>Your Financial Future</Text>
                </Text>
                
                <Text style={styles.description}>
                    No banks. No borders. No limits. Just pure financial sovereignty.
                </Text>

                <View style={styles.buttonsContainer}>
                    <Link href={"/create-wallet"} asChild>
                        <Pressable style={({ pressed }) => [
                            styles.createButton,
                            pressed && styles.buttonPressed
                        ]}>
                            <Text style={styles.createButtonText}>CREATE WALLET</Text>
                        </Pressable>
                    </Link>

                    <Link href={"/restore-wallet"} asChild>
                        <Pressable style={({ pressed }) => [
                            styles.restoreButton,
                            pressed && styles.buttonPressed
                        ]}>
                            <Text style={styles.restoreButtonText}>RESTORE WALLET</Text>
                        </Pressable>
                    </Link>
                </View>
                
                <Text style={styles.footer}>
                    Your keys. Your coins. Your freedom.
                </Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        paddingVertical: 30,
        alignItems: 'center',
    },
    card: {
        backgroundColor: '#1a1c20',
        borderRadius: 28,
        padding: 32,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#4ecdc4',
        shadowColor: '#4ecdc4',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
        width: '100%',
    },
    tagline: {
        fontFamily: 'myCustomFont',
        fontSize: 12,
        color: '#4ecdc4',
        letterSpacing: 3,
        marginBottom: 20,
        fontWeight: '600',
        textAlign: 'center',
    },
    title: {
        fontFamily: 'myCustomFont',
        fontSize: 28,
        color: '#ffffff',
        textAlign: 'center',
        marginBottom: 16,
        lineHeight: 38,
        fontWeight: '700',
    },
    titleAccent: {
        color: '#4ecdc4',
    },
    description: {
        fontFamily: 'myCustomFont',
        fontSize: 16,
        color: '#aaaaaa',
        textAlign: 'center',
        marginBottom: 32,
        lineHeight: 24,
    },
    buttonsContainer: {
        width: '100%',
        gap: 14,
        marginBottom: 24,
        alignItems: 'center',
    },
    createButton: {
        backgroundColor: '#ff6b35',
        paddingVertical: 18,
        paddingHorizontal: 32,
        borderRadius: 60,
        alignItems: 'center',
        width: '100%',
        shadowColor: '#ff6b35',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.5,
        shadowRadius: 12,
        elevation: 10,
        borderWidth: 1,
        borderColor: '#ff9f7c',
    },
    restoreButton: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        paddingVertical: 14,
        paddingHorizontal: 32,
        borderRadius: 60,
        alignItems: 'center',
        width: '80%',
        borderWidth: 2,
        borderColor: '#4ecdc4',
        shadowColor: '#4ecdc4',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 3,
    },
    createButtonText: {
        fontFamily: 'myCustomFont',
        fontSize: 18,
        color: '#ffffff',
        fontWeight: 'bold',
        letterSpacing: 1.5,
    },
    restoreButtonText: {
        fontFamily: 'myCustomFont',
        fontSize: 16,
        color: '#4ecdc4',
        fontWeight: '600',
        letterSpacing: 1,
    },
    footer: {
        fontFamily: 'myCustomFont',
        fontSize: 12,
        color: '#666666',
        textAlign: 'center',
        letterSpacing: 1,
    },
    buttonPressed: {
        opacity: 0.85,
        transform: [{ scale: 0.96 }],
        shadowOpacity: 0.2,
        elevation: 5,
    },
});
