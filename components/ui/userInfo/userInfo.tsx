import { UserProfile } from '@/dto/dto';
import dayjs from 'dayjs';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

dayjs.locale("ru");

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0c10',
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
  },

  profileHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },

  avatarContainer: {
    marginBottom: 16,
    position: 'relative',
  },

  avatarWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#14181f',
    borderWidth: 2,
    borderColor: 'rgba(194, 165, 33, 0.3)',
    overflow: 'hidden',
  },

  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },

  onlineIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#4ecdc4',
    borderWidth: 3,
    borderColor: '#0a0c10',
  },

  userName: {
    fontSize: 28,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
    textAlign: 'center',
  },

  userId: {
    fontSize: 14,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    marginBottom: 16,
    textAlign: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'center',
  },

  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#14181f',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },

  statItem: {
    alignItems: 'center',
    flex: 1,
  },

  statDivider: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },

  statValue: {
    fontSize: 20,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '700',
    marginBottom: 4,
  },

  statLabel: {
    fontSize: 12,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  infoSection: {
    backgroundColor: '#14181f',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },

  sectionIcon: {
    fontSize: 18,
    fontFamily: 'MyCustomFont',
    color: '#c2a521',
    marginRight: 10,
    fontWeight: '600',
  },

  sectionTitle: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },

  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },

  infoIconText: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#c2a521',
    fontWeight: '500',
  },

  infoContent: {
    flex: 1,
  },

  infoLabel: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },

  infoValue: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '500',
  },

  securityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  securityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  securityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(78, 205, 196, 0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.15)',
  },

  securityIconText: {
    fontSize: 18,
    textAlign: "center",
    fontFamily: 'MyCustomFont',
    color: '#4ecdc4',
    fontWeight: '500',
  },

  securityInfo: {
    flex: 1,
  },

  securityTitle: {
    fontSize: 15,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '500',
    marginBottom: 2,
  },

  securityDescription: {
    fontSize: 12,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
  },

  securityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(78, 205, 196, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.15)',
  },

  securityBadgeText: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    color: '#4ecdc4',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  editButton: {
    backgroundColor: 'transparent',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 2,
    borderColor: 'rgba(194, 165, 33, 0.3)',
  },

  editButtonText: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#c2a521',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});

function formateDate(dateKey: string) {
    const date = dayjs(dateKey);
    const today = dayjs();
    const yesterday = dayjs().subtract(1, 'day');
        
    if (date.isSame(today, 'day')) {
      return 'TODAY';
    } else if (date.isSame(yesterday, 'day')) {
      return 'YESTERDAY';
    } else {
      return date.format('D/MM/YYYY').toUpperCase();
    }
}

export function UserInfo(props: { user: UserProfile }) {
  return (
    <View style={styles.container}>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatarWrapper}>
              <Image 
                style={styles.avatarImage} 
                source={{ uri: props.user.avatar }}
              />
            </View>
            <View style={styles.onlineIndicator} />
          </View>

          <Text style={styles.userName}>{props.user.name}</Text>
          <Text style={styles.userId}>ID: {props.user.id}</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Transactions</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Assets</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formateDate(props.user.user_since)}</Text>
            <Text style={styles.statLabel}>user since</Text>
          </View>
        </View>

        <View style={styles.infoSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionIcon}>📧</Text>
            <Text style={styles.sectionTitle}>Personal information</Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Text style={styles.infoIconText}>@</Text>
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {props.user.email}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Text style={styles.infoIconText}>ID</Text>
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>User ID</Text>
              <Text style={styles.infoValue}>{props.user.id}</Text>
            </View>
          </View>
        </View>

        <View style={styles.infoSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionIcon}>🔒</Text>
            <Text style={styles.sectionTitle}>Safety</Text>
          </View>

          <View style={styles.securityItem}>
            <View style={styles.securityLeft}>
              <View style={styles.securityIcon}>
                <Text style={styles.securityIconText}>2FA</Text>
              </View>
              <View style={styles.securityInfo}>
                <Text style={styles.securityTitle}>Two-factor authentication</Text>
              </View>
            </View>
            <View style={styles.securityBadge}>
              <Text style={styles.securityBadgeText}>Off</Text>
            </View>
          </View>

          <View style={styles.securityItem}>
            <View style={styles.securityLeft}>
              <View style={styles.securityIcon}>
                <Text style={styles.securityIconText}>⏰</Text>
              </View>
              <View style={styles.securityInfo}>
                <Text style={styles.securityTitle}>Last entry</Text>
                <Text style={styles.securityDescription}>Just now</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.editButton}>
          <Text style={styles.editButtonText}>Edit profile</Text>
        </View>
      </ScrollView>
    </View>
  );
}
