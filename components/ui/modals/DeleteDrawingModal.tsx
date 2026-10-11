import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Drawing } from "@/dto/drawings";

/**
 * DeleteDrawingModal — подтверждение удаления нарисованного на графике элемента.
 * Открывается по тапу на элемент, когда инструмент рисования не выбран.
 */

// Человекочитаемые названия типов рисунков (см. dto/drawings.ts)
const DRAWING_LABELS: Record<string, string> = {
    "trend line": "линию тренда",
    brush: "рисунок кистью",
    XABCD: "паттерн XABCD",
    "fibonacci levels": "уровни Фибоначчи",
    "position length": "длинную позицию",
    text: "текстовую подпись",
    smile: "смайлик",
};

interface DeleteDrawingModalProps {
    drawing: Drawing | null;
    visible: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export function DeleteDrawingModal({ drawing, visible, onConfirm, onClose }: DeleteDrawingModalProps) {
    const label = drawing ? (DRAWING_LABELS[drawing.type] ?? "элемент") : "элемент";

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            {/* Фон: тап вне карточки — отмена */}
            <Pressable style={styles.backdrop} onPress={onClose}>
                {/* Карточка: перехватывает тапы, чтобы не закрывать модалку */}
                <Pressable style={styles.card} onPress={() => {}}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="trash-outline" size={26} color="#F23645" />
                    </View>

                    <Text style={styles.title}>Удалить элемент</Text>
                    <Text style={styles.message}>{`Вы хотите удалить ${label}?`}</Text>

                    <View style={styles.buttonsRow}>
                        <Pressable
                            style={({ pressed }) => [styles.button, styles.cancelButton, pressed && styles.buttonPressed]}
                            onPress={onClose}
                        >
                            <Text style={[styles.buttonText, styles.cancelButtonText]}>Отмена</Text>
                        </Pressable>

                        <Pressable
                            style={({ pressed }) => [styles.button, styles.deleteButton, pressed && styles.buttonPressed]}
                            onPress={onConfirm}
                        >
                            <Text style={[styles.buttonText, styles.deleteButtonText]}>Удалить</Text>
                        </Pressable>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)",
        justifyContent: "center",
        alignItems: "center",
    },

    card: {
        width: "85%",
        maxWidth: 320,
        backgroundColor: "#2c2c2e",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
        padding: 24,
        paddingTop: 28,
        paddingBottom: 20,
        alignItems: "center",
        gap: 14,
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
    },

    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: "rgba(242, 54, 69, 0.15)",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 2,
    },

    title: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        fontWeight: "500",
        color: "#ffffff",
        textAlign: "center",
        letterSpacing: 0.2,
    },

    message: {
        fontFamily: "MyCustomFont",
        fontSize: 13,
        fontWeight: "400",
        color: "rgba(255,255,255,0.7)",
        textAlign: "center",
        lineHeight: 19,
    },

    buttonsRow: {
        flexDirection: "row",
        gap: 12,
        marginTop: 8,
        width: "100%",
    },

    button: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    buttonPressed: {
        opacity: 0.7,
    },

    cancelButton: {
        backgroundColor: "transparent",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
    },

    deleteButton: {
        backgroundColor: "#F23645",
    },

    buttonText: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        fontWeight: "600",
        letterSpacing: 0.3,
    },

    cancelButtonText: {
        color: "#ffffff",
    },

    deleteButtonText: {
        color: "#ffffff",
    },
});
