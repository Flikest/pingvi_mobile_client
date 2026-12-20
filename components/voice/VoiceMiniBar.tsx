// components/voice/VoiceMiniBar.tsx
import { useVoiceStore } from "@/store/useVoiceStore";
import Feather from "@expo/vector-icons/Feather";
import {
  useLocalParticipant,
  useParticipants,
  useRoomContext,
} from "@livekit/react-native";
import { Participant, RoomEvent, Track } from "livekit-client";
import { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CallControls } from "./CallControls";

const BUBBLE_SIZE = 52;
const MARGIN = 12;

export function VoiceMiniBar(props: { chatId: string }) {
  const activeRoomId = useVoiceStore((s) => s.activeRoomId);
  const isFullscreenOpen = useVoiceStore((s) => s.isFullscreenOpen);
  const isRoomReady = useVoiceStore((s) => s.isRoomReady);

  // Не монтируем VoiceMiniBarContent, пока LiveKit Room не подключён:
  // внутри используются useParticipants()/useRoomContext(), которые требуют RoomContext.
  if (!activeRoomId || isFullscreenOpen || !isRoomReady) return null;

  return <VoiceMiniBarContent chatId={props.chatId} />;
}

function VoiceMiniBarContent(props: { chatId: string }) {
  const openFullscreen = useVoiceStore((s) => s.openFullscreen);

  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const participants = useParticipants();
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();

  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isLocalSpeaking, setIsLocalSpeaking] = useState(false);

  const barTranslateY = useSharedValue(0);
  const barStartY = useSharedValue(0);

  const bubbleX = useSharedValue(screenW - BUBBLE_SIZE - MARGIN);
  const bubbleY = useSharedValue(screenH - insets.bottom - 140);
  const bubbleStartX = useSharedValue(0);
  const bubbleStartY = useSharedValue(0);

  useEffect(() => {
    if (!localParticipant) return;

    const sync = () => {
      const micPub = localParticipant.getTrackPublication(
        Track.Source.Microphone
      );
      const camPub = localParticipant.getTrackPublication(Track.Source.Camera);
      setMicEnabled(!!micPub && !micPub.isMuted);
      setCamEnabled(!!camPub && !camPub.isMuted);
    };

    sync();
    localParticipant.on("trackMuted", sync);
    localParticipant.on("trackUnmuted", sync);
    localParticipant.on("localTrackPublished", sync);
    localParticipant.on("localTrackUnpublished", sync);

    return () => {
      localParticipant.off("trackMuted", sync);
      localParticipant.off("trackUnmuted", sync);
      localParticipant.off("localTrackPublished", sync);
      localParticipant.off("localTrackUnpublished", sync);
    };
  }, [localParticipant]);

  useEffect(() => {
    if (!room || !localParticipant) return;

    const handleSpeakersChanged = (speakers: Participant[]) => {
      setIsLocalSpeaking(speakers.some((p) => p.isLocal));
    };

    handleSpeakersChanged(room.activeSpeakers);
    room.on(RoomEvent.ActiveSpeakersChanged, handleSpeakersChanged);

    return () => {
      room.off(RoomEvent.ActiveSpeakersChanged, handleSpeakersChanged);
    };
  }, [room, localParticipant]);

  const barPanGesture = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onStart(() => {
      barStartY.value = barTranslateY.value;
    })
    .onUpdate((e) => {
      const minY = -(screenH - insets.top - insets.bottom - 110);
      const maxY = 0;
      const nextY = barStartY.value + e.translationY;
      barTranslateY.value = Math.min(Math.max(nextY, minY), maxY);
    });

  const barAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: barTranslateY.value }],
  }));

  const bubblePanGesture = Gesture.Pan()
    .activeOffsetX([-5, 5])
    .activeOffsetY([-5, 5])
    .onStart(() => {
      bubbleStartX.value = bubbleX.value;
      bubbleStartY.value = bubbleY.value;
    })
    .onUpdate((e) => {
      const maxX = screenW - BUBBLE_SIZE - MARGIN;
      const minY = insets.top + MARGIN;
      const maxY = screenH - insets.bottom - BUBBLE_SIZE - MARGIN;

      bubbleX.value = Math.min(
        Math.max(bubbleStartX.value + e.translationX, MARGIN),
        maxX
      );
      bubbleY.value = Math.min(
        Math.max(bubbleStartY.value + e.translationY, minY),
        maxY
      );
    })
    .onEnd(() => {
      const snapToLeft = bubbleX.value + BUBBLE_SIZE / 2 < screenW / 2;
      const targetX = snapToLeft ? MARGIN : screenW - BUBBLE_SIZE - MARGIN;
      bubbleX.value = withSpring(targetX, { damping: 18, stiffness: 180 });
    });

  const bubbleAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: bubbleX.value },
      { translateY: bubbleY.value },
    ],
  }));

  if (isCollapsed) {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <GestureDetector gesture={bubblePanGesture}>
          <Animated.View style={[styles.bubbleWrapper, bubbleAnimatedStyle]}>
            <Pressable
              style={[
                styles.bubble,
                isLocalSpeaking ? styles.borderSpeaking : styles.borderIdle,
              ]}
              onPress={() => setIsCollapsed(false)}
              android_ripple={{ color: "rgba(78,205,196,0.25)", borderless: true }}
            >
              <View
                style={[
                  styles.bubbleDot,
                  !isLocalSpeaking && styles.dotIdle,
                ]}
              />
              <Feather name="maximize-2" size={18} color="#ffffff" />
            </Pressable>
          </Animated.View>
        </GestureDetector>
      </View>
    );
  }

  return (
    <View
      style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}
      pointerEvents="box-none"
    >
      <GestureDetector gesture={barPanGesture}>
        <Animated.View style={[styles.barContainer, barAnimatedStyle]}>
          <Pressable
            style={[
              styles.bar,
              isLocalSpeaking ? styles.borderSpeaking : styles.borderIdle,
            ]}
            onPress={openFullscreen}
            android_ripple={{ color: "rgba(78,205,196,0.15)" }}
          >
            <View
              style={{
                position: "absolute",
                top: 5,
                left: 0,
                right: 0,
                alignItems: "center",
              }}
              pointerEvents="none"
            >
              <View
                style={{
                  width: 28,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: "rgba(255,255,255,0.18)",
                }}
              />
            </View>

            <View style={styles.left}>
              <View
                style={[
                  styles.voiceDot,
                  !isLocalSpeaking && styles.dotIdle,
                ]}
              />
              <View style={styles.usersBadge}>
                <Feather name="users" size={13} color="#9ca3af" />
                <Text style={styles.usersCount}>{participants.length}</Text>
              </View>
            </View>

            <CallControls
              variant="mini"
              onExpand={openFullscreen}
              onCollapse={() => setIsCollapsed(true)}
              chatId={props.chatId}
            />
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingHorizontal: 12,
  },
  barContainer: {
    alignSelf: "center",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: "#14181f",
    borderRadius: 20,
    paddingTop: 14,
    paddingBottom: 10,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  borderIdle: {
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  borderSpeaking: {
    borderColor: "#4ecdc4",
    shadowColor: "#4ecdc4",
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  dragHandle: {
    position: "absolute",
    top: 5,
    alignSelf: "center",
    left: "50%",
    marginLeft: -14,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  voiceDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#4ecdc4",
    shadowColor: "#4ecdc4",
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  dotIdle: {
    backgroundColor: "rgba(78, 205, 196, 0.3)",
    shadowOpacity: 0,
  },
  usersBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  usersCount: {
    color: "#d1d5db",
    fontSize: 12,
    fontFamily: "MyCustomFont",
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1f252f",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  iconBtnOff: {
    backgroundColor: "#ff4d4f",
    borderColor: "#ff4d4f",
  },
  hangup: {
    backgroundColor: "#ff4d4f",
    borderColor: "#ff4d4f",
  },
  bubbleWrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
  },
  bubble: {
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    backgroundColor: "#14181f",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 10,
  },
  bubbleDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4ecdc4",
  },
});
