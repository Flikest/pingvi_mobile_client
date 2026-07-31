import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface SettingsSectionProps {
    title: string;
    icon: string;
    children: React.ReactNode;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({ title, icon, children }) => (
    <View style={styles.section}>
        <View style={styles.sectionHeader}>
            <Ionicons name={icon as any} size={22} color="#5288c1" />
            <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <View style={styles.sectionContent}>
            {children}
        </View>
    </View>
);

const styles = StyleSheet.create({
    section: {
        marginTop: 16,
        backgroundColor: '#17212b',
        borderRadius: 14,
        marginHorizontal: 16,
        overflow: 'hidden',
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#24303f',
        gap: 10,
    },
    sectionTitle: {
        color: '#f5f5f5',
        fontSize: 16,
        fontWeight: '600',
    },
    sectionContent: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
});
