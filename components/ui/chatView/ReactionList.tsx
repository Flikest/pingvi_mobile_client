import LottieView from "lottie-react-native";
import React, { useEffect, useRef } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ReactionOnMessage } from "../../../dto/messenger";

const CURRENT_USER_ID = "YOUR_CURRENT_USER_ID";

interface ReactionListProps {
  reactions: ReactionOnMessage[] | undefined; 
  onReactionPress?: (emojiOrUrl: string) => void;
}

interface GroupedReaction {
  key: string;
  count: number;
  isMyReaction: boolean;
}

const isLottieUrl = (str: string): boolean => {
  if (!str) return false;
  return str.startsWith('http://') || str.startsWith('https://');
};

export function ReactionList({ reactions, onReactionPress }: ReactionListProps) {
  if (!reactions || reactions.length === 0) return null;

  const grouped = reactions.reduce<Record<string, GroupedReaction>>((acc, curr) => {
    const reactionKey = curr.Reaction;
    const isMe = curr.UserID === CURRENT_USER_ID;

    if (!acc[reactionKey]) {
      acc[reactionKey] = { key: reactionKey, count: 0, isMyReaction: false };
    }
    acc[reactionKey].count += 1;
    if (isMe) acc[reactionKey].isMyReaction = true;

    return acc;
  }, {});

  const sortedReactions = Object.values(grouped);

  return (
    <View style={styles.container}>
      {sortedReactions.map((item) => (
        <ReactionBadge 
          key={item.key} 
          item={item} 
          onReactionPress={onReactionPress} 
        />
      ))}
    </View>
  );
}

function ReactionBadge({ item, onReactionPress }: { item: GroupedReaction; onReactionPress?: (val: string) => void }) {
  const lottieRef = useRef<LottieView>(null);
  const isAnimated = isLottieUrl(item.key);

  const handlePress = () => {
    if (isAnimated && lottieRef.current) {
        lottieRef.current.reset();
        lottieRef.current.play();
    }
    onReactionPress?.(item.key);
  };

  useEffect(() => {
    if (isAnimated && lottieRef.current) {
      lottieRef.current.play();
    }
  }, [isAnimated]);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      style={[
        styles.badge,
        item.isMyReaction ? styles.myBadge : styles.otherBadge,
      ]}
    >
      {isAnimated ? (
        <View style={styles.lottieWrapper}>
          <LottieView
            ref={lottieRef}
            source={{ uri: item.key }}
            autoPlay={false}
            loop={false}
            style={styles.lottieAnimation}
          />
        </View>
      ) : (
        <Text style={styles.emojiText}>{item.key}</Text>
      )}

      <Text style={[styles.countText, item.isMyReaction ? styles.myCountText : styles.otherCountText]}>
        {item.count}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    height: 26,
  },
  myBadge: {
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    borderColor: 'rgba(0, 122, 255, 0.3)',
  },
  otherBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'transparent',
  },
  emojiText: {
    fontSize: 14,
    marginRight: 4,
  },
  lottieWrapper: {
    width: 22, 
    height: 22,
    marginRight: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottieAnimation: {
    width: '100%',
    height: '100%',
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
  },
  myCountText: {
    color: '#007AFF',
  },
  otherCountText: {
    color: '#A0AAB3',
  },
});
