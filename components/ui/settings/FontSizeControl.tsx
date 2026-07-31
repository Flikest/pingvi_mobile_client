import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface FontSizeControlProps {
    fontSize: number;
    onFontSizeChange: (size: number) => void;
}

export const FontSizeControl: React.FC<FontSizeControlProps> = ({
    fontSize,
    onFontSizeChange,
}) => (
    <View style={styles.sizeControl}>
        <Text style={styles.sizeLabel}>Text size: {fontSize}px</Text>
        <View style={styles.sizeSliderContainer}>
            <TouchableOpacity
                onPress={() => {
                    if (fontSize > 10) {
                        onFontSizeChange(fontSize - 1);
                    }
                }}
                style={styles.sizeButton}
            >
                <Ionicons name="remove" size={20} color="#f5f5f5" />
            </TouchableOpacity>
            <View style={styles.sizeRange}>
                {Array.from({ length: 11 }, (_, i) => i + 10).map((size) => (
                    <TouchableOpacity
                        key={size}
                        onPress={() => onFontSizeChange(size)}
                        style={[
                            styles.sizeDot,
                            fontSize === size && styles.sizeDotActive,
                        ]}
                    >
                        {fontSize === size && <View style={styles.sizeDotInner} />}
                    </TouchableOpacity>
                ))}
            </View>
            <TouchableOpacity
                onPress={() => {
                    if (fontSize < 20) {
                        onFontSizeChange(fontSize + 1);
                    }
                }}
                style={styles.sizeButton}
            >
                <Ionicons name="add" size={20} color="#f5f5f5" />
            </TouchableOpacity>
        </View>
        <View style={styles.sizePreviewContainer}>
            <Text style={[styles.sizePreviewText, { fontSize }]}>
                Sample text
            </Text>
        </View>
    </View>
);

const styles = StyleSheet.create({
    sizeControl: {
        paddingVertical: 8,
    },
    sizeLabel: {
        color: '#f5f5f5',
        fontSize: 15,
        marginBottom: 12,
    },
    sizeSliderContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    sizeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#24303f',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sizeRange: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    sizeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#3a4a5a',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sizeDotActive: {
        backgroundColor: '#5288c1',
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    sizeDotInner: {
        width: 4,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#FFFFFF',
    },
    sizePreviewContainer: {
        marginTop: 12,
        padding: 12,
        backgroundColor: '#24303f',
        borderRadius: 8,
        alignItems: 'center',
    },
    sizePreviewText: {
        color: '#f5f5f5',
    },
});
