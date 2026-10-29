import { Session } from '@/dto/sso';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

dayjs.locale('ru');

export type SessionWithStatus = Session & {
    status: import('@/dto/messages').Statuses | null;
    isCurrentUser: boolean;
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0c10',
        paddingBottom: 16,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop:2,
        paddingBottom: 0,
    },
    sectionHeader: {
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        fontWeight: '500',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    sessionCard: {
        backgroundColor: '#14181f',
        borderRadius: 20,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
        padding: 16,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    },
    flagContainer: {
        width: 40,
        height: 30,
        borderRadius: 6,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
    },
    countryImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    deviceInfo: {
        flex: 1,
    },
    deviceName: {
        fontSize: 16,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        letterSpacing: 0.3,
        marginBottom: 4,
    },
    ipAddress: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },

    detailsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    detailItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    detailContent: {
        flex: 1,
    },
    detailLabel: {
        fontSize: 10,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    detailValue: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '500',
    },
    localeValue: {
        color: '#4ecdc4',
    },
    timeValue: {
        color: '#4ecdc4',
        fontSize: 16,
        fontWeight: '700',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
    },
    emptyStateText: {
        color: '#8b8f9c',
        fontSize: 14,
        fontFamily: 'MyCustomFont',
    },
});

function formatDateHeader(date: string | null): string {
    if (!date) return '—';
    return dayjs(date).locale('ru').format('DD MMM HH:mm');
}



export function UserSessions({ session, currentUserID }: {
    session: SessionWithStatus[];
    currentUserID: string;
}) {
    if (session.length === 0) {
        return (
            <View style={styles.container}>
                <ScrollView
                    style={{ marginTop: 0 }}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={[styles.sectionHeader, { marginTop: 24 }]}>
                        <Text style={styles.sectionTitle}>SESSIONS</Text>
                    </View>
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateText}>No sessions</Text>
                    </View>
                </ScrollView>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView
                style={{ marginTop: 0 }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={[styles.sectionHeader, { marginTop: 24 }]}>
                    <Text style={styles.sectionTitle}>SESSIONS</Text>
                </View>

                {session.map((s) => (
                    <View key={s.id} style={styles.sessionCard}>
                        <View style={styles.cardHeader}>
                            <View style={styles.flagContainer}>
                                <Image
                                    style={styles.countryImage}
                                    source={{ uri: s.locale_img_url  }}
                                />
                            </View>

                            <View style={styles.deviceInfo}>
                                <Text style={styles.deviceName} numberOfLines={1}>
                                    {s.user_device || 'Unknown device'}
                                </Text>
                                <Text style={styles.ipAddress}>
                                    {s.locale || 'IP not defined'}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.detailsRow}>
                                <View style={styles.detailItem}>
                                    <View style={styles.detailContent}>
                                        <Text style={styles.detailLabel}>Locale</Text>
                                        <Text style={[styles.detailValue, styles.localeValue]} numberOfLines={1}>
                                            {s.locale || '—'}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.detailItem}>
                                    <View style={styles.detailContent}>
                                        <Text style={styles.detailLabel}>Время</Text>
                                        <Text style={[styles.detailValue, styles.timeValue]}>
                                            {formatDateHeader(s.created_at)}
                                        </Text>
                                    </View>
                                </View>
                            </View>


                        </View>
                    )
                )}
            </ScrollView>
        </View>
    );
}
