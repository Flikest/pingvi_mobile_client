import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ColorRowProps {
    label: string;
    color: string;
    description?: string;
    onPress: () => void;
}

export const ColorRow: React.FC<ColorRowProps> = ({ label, color, description, onPress }) => (
    <TouchableOpacity style={styles.colorRow} onPress={onPress} activeOpacity={0.7}>
        <View>
            <Text style={styles.colorRowLabel}>{label}</Text>
            {description && (
                <Text style={styles.colorRowDescription}>{description}</Text>
            )}
        </View>
        <View style={[styles.colorPreview, { backgroundColor: color }]} />
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    colorRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
    },
    colorRowLabel: {
        color: '#f5f5f5',
        fontSize: 15,
    },
    colorRowDescription: {
        color: '#707579',
        fontSize: 12,
        marginTop: 2,
    },
    colorPreview: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 2,
        borderColor: '#24303f',
    },
});
