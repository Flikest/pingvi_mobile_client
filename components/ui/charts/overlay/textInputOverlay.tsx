import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

const styles = StyleSheet.create({
    overlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(10, 12, 16, 0.85)",
    },
    card: {
        width: 280,
        backgroundColor: "#0B0E14",
        borderColor: "rgba(41, 98, 255, 0.45)",
        borderWidth: 1,
        borderRadius: 12,
        padding: 16,
        gap: 12,
    },
    title: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "600",
    },
    input: {
        minHeight: 44,
        backgroundColor: "#161B26",
        borderRadius: 8,
        color: "#FFFFFF",
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 14,
    },
    buttonsRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 8,
    },
    cancelButton: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        backgroundColor: "#1A2130",
    },
    cancelText: {
        color: "#9AA3B2",
        fontSize: 13,
    },
    confirmButton: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        backgroundColor: "#2962FF",
    },
    confirmText: {
        color: "#FFFFFF",
        fontSize: 13,
        fontWeight: "600",
    },
});

export function TextInputOverlay(props: {
    onConfirm: (text: string) => void;
    onCancel: () => void;
}) {
    const [text, setText] = useState("");

    return (
        <View style={styles.overlay}>
            <View style={styles.card}>
                <Text style={styles.title}>Добавить текст на график</Text>

                <TextInput
                    style={styles.input}
                    value={text}
                    onChangeText={setText}
                    onSubmitEditing={() => props.onConfirm(text)}
                    placeholder="Введите текст..."
                    placeholderTextColor="#5A6472"
                    maxLength={120}
                    autoFocus
                />

                <View style={styles.buttonsRow}>
                    <Pressable
                        style={styles.cancelButton}
                        onPress={props.onCancel}
                    >
                        <Text style={styles.cancelText}>Отмена</Text>
                    </Pressable>
                    <Pressable
                        style={styles.confirmButton}
                        onPress={() => props.onConfirm(text)}
                    >
                        <Text style={styles.confirmText}>Добавить</Text>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}