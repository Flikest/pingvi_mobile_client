import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity } from 'react-native';

interface ResetButtonProps {
    onReset: () => void;
}

export const ResetButton: React.FC<ResetButtonProps> = ({ onReset }) => {
    const handleReset = () => {
        Alert.alert(
            'Reset settings',
            'Are you sure you want to reset all settings?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reset',
                    style: 'destructive',
                    onPress: onReset,
                },
            ]
        );
    };

    return (
        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <Ionicons name="refresh-outline" size={20} color="#ff453a" />
            <Text style={styles.resetButtonText}>Reset settings</Text>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    resetButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 24,
        marginHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: '#17212b',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#24303f',
    },
    resetButtonText: {
        color: '#ff453a',
        fontSize: 15,
        fontWeight: '500',
    },
});
