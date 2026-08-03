import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ColorPickerState } from '../../../dto/settings';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ColorPickerProps {
    colorPicker: ColorPickerState;
    currentColor: string;
    onSelect: (color: string) => void;
    onClose: () => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({
    colorPicker,
    currentColor,
    onSelect,
    onClose,
}) => {
    if (!colorPicker.type) return null;

    return (
        <View style={styles.colorPickerContainer}>
            <View style={styles.colorGrid}>
                <View style={styles.colorPickerHeader}>
                    <Text style={styles.colorPickerTitle}>Select a color</Text>
                    <TouchableOpacity onPress={onClose} style={styles.colorPickerClose}>
                        <Ionicons name="close" size={24} color="#707579" />
                    </TouchableOpacity>
                </View>
                <View style={styles.colorOptionsGrid}>
                    {colorPicker.palette.map((color) => (
                        <TouchableOpacity
                            key={color}
                            onPress={() => {
                                onSelect(color)
                            }}
                            style={[
                                styles.colorOption,
                                { backgroundColor: color },
                                currentColor === color && styles.colorOptionActive,
                            ]}
                        >
                            {currentColor === color && (
                                <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    colorPickerContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    colorGrid: {
        backgroundColor: '#17212b',
        borderRadius: 16,
        maxWidth: SCREEN_WIDTH * 0.85,
        overflow: 'hidden',
    },
    colorPickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#24303f',
    },
    colorPickerTitle: {
        color: '#f5f5f5',
        fontSize: 17,
        fontWeight: '600',
    },
    colorPickerClose: {
        padding: 4,
    },
    colorOptionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        padding: 16,
        gap: 12,
    },
    colorOption: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    colorOptionActive: {
        borderColor: '#FFFFFF',
        transform: [{ scale: 1.1 }],
    },
});
