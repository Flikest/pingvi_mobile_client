import { UserProfile } from '@/dto/dto';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

dayjs.locale('en');

function formateDate(dateKey: string) {
  const date = dayjs(dateKey);
  const today = dayjs();
  const yesterday = dayjs().subtract(1, 'day');

  if (date.isSame(today, 'day')) return 'TODAY';
  if (date.isSame(yesterday, 'day')) return 'YESTERDAY';
  return date.format('D.MM.YYYY').toUpperCase();
}

export function UserInfo(props: {
  user: UserProfile;
  onEdit: () => void;
  onGoToChat?: () => void;
}) {
  const { user, onEdit, onGoToChat } = props;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatarRing}>
            <View style={styles.avatarInner}>
              <Image
                style={styles.avatarImage}
                source={{ uri: user.avatar?.[0] ?? '' }}
              />
            </View>
          </View>
          <View style={styles.onlineDot} />
          <TouchableOpacity
            style={styles.heroAction}
            onPress={onGoToChat ?? onEdit}
            activeOpacity={0.8}
          >
            <Feather
              name={onGoToChat ? 'message-circle' : 'settings'}
              size={18}
              color="#ffffff"
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.name}>{user.name}</Text>
        {user.description ? <Text style={styles.desc}>{user.description}</Text> : null}
      </View>

      {/* Статистика */}
      <View style={styles.statRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formateDate(user.created_at)}</Text>
          <Text style={styles.statLabel}>Member since</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{user.is_private ? 'Private' : 'Public'}</Text>
          <Text style={styles.statLabel}>Profile</Text>
        </View>
      </View>

      {/* Personal information */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Feather name="user" size={18} color="#c2a521" />
          <Text style={styles.cardTitle}>Personal information</Text>
        </View>
        <InfoRow icon="mail" label="Email" value={user.email} />
        <InfoRow icon="calendar" label="Registration date" value={formateDate(user.created_at)} />
      </View>

      {/* Safety */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Feather name="shield" size={18} color="#4ecdc4" />
          <Text style={styles.cardTitle}>Safety</Text>
        </View>
        <View style={styles.securityRow}>
          <View style={styles.badgeIconTeal}>
            <FontAwesome5 name="shield-alt" size={18} color="#4ecdc4" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.securityTitle}>Two-factor authentication</Text>
            <Text style={styles.securityDesc}>Adds an extra layer of security</Text>
          </View>
          <View style={[styles.pill, user.two_factor_enabled && styles.pillOn]}>
            <Text style={[styles.pillText, user.two_factor_enabled && styles.pillTextOn]}>
              {user.two_factor_enabled ? 'ON' : 'OFF'}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: any; label: string; value?: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Feather name={icon} size={18} color="#c2a521" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue} numberOfLines={1}>
          {value ?? '—'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
  },

  // Hero
  hero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarWrap: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarRing: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 2,
    borderColor: 'rgba(194,165,33,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#14181f',
  },
  avatarInner: {
    width: 112,
    height: 112,
    borderRadius: 56,
    overflow: 'hidden',
    backgroundColor: '#1b2029',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#4ecdc4',
    borderWidth: 3,
    borderColor: '#0a0c10',
  },
  heroAction: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#232936',
    borderWidth: 1,
    borderColor: 'rgba(194,165,33,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 28,
    color: '#ffffff',
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    color: '#8b8f9c',
    marginTop: 6,
    textAlign: 'center',
    paddingHorizontal: 24,
  },

  // Stats
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#14181f',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 4,
  },
  statValue: {
    fontSize: 18,
    color: '#ffffff',
    fontWeight: '700',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: '#8b8f9c',
    letterSpacing: 0.8,
    marginTop: 4,
    textTransform: 'uppercase',
  },

  // Card
  card: {
    backgroundColor: '#14181f',
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  cardTitle: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  // Info rows
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(194,165,33,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(194,165,33,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoLabel: {
    fontSize: 11,
    color: '#8b8f9c',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '500',
    marginTop: 2,
  },

  // Security
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  badgeIconTeal: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(78,205,196,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(78,205,196,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  securityTitle: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '600',
  },
  securityDesc: {
    fontSize: 12,
    color: '#8b8f9c',
    marginTop: 2,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(229,72,77,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(229,72,77,0.3)',
  },
  pillOn: {
    backgroundColor: 'rgba(78,205,196,0.12)',
    borderColor: 'rgba(78,205,196,0.3)',
  },
  pillText: {
    fontSize: 11,
    color: '#e5484d',
    fontWeight: '700',
    letterSpacing: 1,
  },
  pillTextOn: {
    color: '#4ecdc4',
  },
});
