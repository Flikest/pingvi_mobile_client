import dayjs from "dayjs";
import 'dayjs/locale/ru';
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { Sessions, UserSession } from "../../../dto/dto";

dayjs.locale("ru");

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0a0c10",
        paddingBottom: 16,
    },

    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 24,
    },

    sectionHeader: {
        marginBottom: 12,
    },

    sectionTitle: {
        fontSize: 14,
        fontFamily: "MyCustomFont",
        color: "#8b8f9c",
        fontWeight: "500",
        letterSpacing: 0.5,
        textTransform: "uppercase",
    },

    sessionCard: {
        backgroundColor: "#14181f",
        borderRadius: 20,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.05)",
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
        padding: 16,
    },

    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 12,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(255, 255, 255, 0.08)",
    },

    flagContainer: {
        width: 40,
        height: 30,
        borderRadius: 6,
        backgroundColor: "rgba(255, 255, 255, 0.03)",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.08)",
        overflow: "hidden",
    },

    countryImage: {
        width: "100%",
        height: "100%",
        resizeMode: "cover",
    },

    deviceInfo: {
        flex: 1,
    },

    deviceName: {
        fontSize: 16,
        fontFamily: "MyCustomFont",
        color: "#ffffff",
        fontWeight: "600",
        letterSpacing: 0.3,
        marginBottom: 4,
    },

    ipAddress: {
        fontSize: 13,
        fontFamily: "MyCustomFont",
        color: "#8b8f9c",
    },

    currentDeviceBadge: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 4,
    },

    badgeDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: "#4ecdc4",
        marginRight: 4,
    },

    badgeText: {
        fontSize: 11,
        fontFamily: "MyCustomFont",
        color: "#4ecdc4",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },

    // Нижняя часть с деталями
    detailsRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    detailItem: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
    },

    detailIcon: {
        fontSize: 14,
        color: "#8b8f9c",
        marginRight: 6,
        width: 20,
        textAlign: "center",
    },

    detailContent: {
        flex: 1,
    },

    detailLabel: {
        fontSize: 10,
        fontFamily: "MyCustomFont",
        color: "#8b8f9c",
        textTransform: "uppercase",
        letterSpacing: 0.5,
        marginBottom: 2,
    },

    detailValue: {
        fontSize: 14,
        fontFamily: "MyCustomFont",
        color: "#ffffff",
        fontWeight: "500",
    },

    timeValue: {
        color: "#4ecdc4",
    },

    cityValue: {
        color: "#c2a521",
    },

    emptyState: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 40,
        backgroundColor: "#14181f",
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.05)",
    },

    emptyStateText: {
        fontSize: 14,
        fontFamily: "MyCustomFont",
        color: "#8b8f9c",
        textAlign: "center",
    },
});


function formatDateHeader(dateKey: string) {
    const date = dayjs(dateKey);
    const today = dayjs();
    
    if (date.isSame(today, 'day')) {
      return `${date.hour}:${date.minute}`;
    } else {
      return date.format('D/MM/YYYY').toUpperCase();
    }
  };

export function UserSessions(props: { session: Sessions }) {
    return (
        <View style={styles.container}>
            <Text style={{
                color: "#ffffff",
                fontFamily: "MyCustomFont",
                textAlign: "center",
                fontSize: 20
            }}>SESSIONS</Text>
            <ScrollView 
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>CURRENT DEVICE</Text>
                </View>
                <UserSessionCard 
                    session={props.session.this_device} 
                    isCurrentDevice={true}
                />

                {/* Активные сессии */}
                <View style={[styles.sectionHeader, { marginTop: 24 }]}>
                    <Text style={styles.sectionTitle}>ACTIVE SESSIONS</Text>
                </View>
                
                {props.session.active && props.session.active.length > 0 ? (
                    props.session.active.map((session: UserSession, index: number) => (
                        <UserSessionCard key={index} session={session} />
                    ))
                ) : (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateText}>
                            There are no active sessions on other devices.
                        </Text>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

function UserSessionCard(props: { session: UserSession; isCurrentDevice?: boolean }) {
    const { session, isCurrentDevice } = props;

    return (
        <View style={styles.sessionCard}>
            <View style={styles.cardHeader}>
            <View style={styles.flagContainer}>
                <Image 
                    style={styles.countryImage} 
                    source={{ uri: session.country_img_url }}
                />
            </View>

                <View style={styles.deviceInfo}>
                    <Text style={styles.deviceName} numberOfLines={1}>
                        {session.device || 'Unknown device'}
                    </Text>
                    <Text style={styles.ipAddress}>
                        {session.ip || 'IP not defined'}
                    </Text>
                    
                    {isCurrentDevice && (
                        <View style={styles.currentDeviceBadge}>
                            <View style={styles.badgeDot} />
                            <Text style={styles.badgeText}>This device</Text>
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                    <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>City</Text>
                        <Text style={[styles.detailValue, styles.cityValue]} numberOfLines={1}>
                            {session.city || '—'}
                        </Text>
                    </View>
                </View>

                <View style={styles.detailItem}>
                    <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>Country</Text>
                        <Text style={styles.detailValue} numberOfLines={1}>
                            {session.country || '—'}
                        </Text>
                    </View>
                </View>

                <View style={styles.detailItem}>
                    <View style={styles.detailContent}>
                        <Text style={styles.detailLabel}>time</Text>
                        <Text style={[styles.detailValue, styles.timeValue]}>
                            {formatDateHeader(props.session.time)}
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    );
}
