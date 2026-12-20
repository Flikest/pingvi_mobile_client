import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

type CardSkeletonConfig = {
  id: string;
  isChannel?: boolean;
  nameWidth: string;
  msgWidth: string;
  hasTopicChip?: boolean;
};

const SKELETON_CARDS: CardSkeletonConfig[] = [
  { id: '1', isChannel: false, nameWidth: '48%', msgWidth: '76%' },
  { id: '2', isChannel: true, nameWidth: '58%', msgWidth: '82%', hasTopicChip: true },
  { id: '3', isChannel: false, nameWidth: '42%', msgWidth: '64%' },
  { id: '4', isChannel: true, nameWidth: '52%', msgWidth: '72%', hasTopicChip: true },
  { id: '5', isChannel: false, nameWidth: '62%', msgWidth: '80%' },
  { id: '6', isChannel: false, nameWidth: '38%', msgWidth: '58%' },
  { id: '7', isChannel: true, nameWidth: '55%', msgWidth: '75%', hasTopicChip: false },
];

export function CommunitiesListSkeleton() {
  const pulseAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.75,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 850,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  return (
    <View style={styles.list}>
      {SKELETON_CARDS.map((card) => (
        <View key={card.id} style={styles.cardContainer}>
          <View style={styles.cardContent}>
            <View style={styles.avatarContainer}>
              <Animated.View
                style={[
                  card.isChannel ? styles.avatarSquare : styles.avatarCircle,
                  { opacity: pulseAnim },
                ]}
              />
            </View>

            <View style={styles.infoContainer}>
              <View style={styles.headerRow}>
                <Animated.View
                  style={[
                    styles.nameLine,
                    { width: card.nameWidth as any, opacity: pulseAnim },
                  ]}
                />
                <Animated.View style={[styles.timeLine, { opacity: pulseAnim }]} />
              </View>

              {card.hasTopicChip && (
                <Animated.View style={[styles.topicChipLine, { opacity: pulseAnim }]} />
              )}

              <Animated.View
                style={[
                  styles.messageLine,
                  { width: card.msgWidth as any, opacity: pulseAnim },
                ]}
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    width: '100%',
  },
  cardContainer: {
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: '#14181f',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    minHeight: 72,
  },
  avatarContainer: {
    marginRight: 12,
    flexShrink: 0,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  avatarSquare: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  infoContainer: {
    flex: 1,
    minWidth: 0,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nameLine: {
    height: 14,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  timeLine: {
    width: 34,
    height: 10,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  topicChipLine: {
    width: 72,
    height: 12,
    borderRadius: 4,
    backgroundColor: 'rgba(91, 140, 255, 0.18)',
    marginBottom: 6,
  },
  messageLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
});
