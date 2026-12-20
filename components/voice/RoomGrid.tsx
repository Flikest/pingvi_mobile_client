import { Feather } from "@expo/vector-icons";
import {
  isTrackReference,
  TrackReferenceOrPlaceholder,
  useParticipants,
  useRoomContext,
  useTracks,
  VideoTrack,
} from "@livekit/react-native";
import { Participant, RoomEvent, Track } from "livekit-client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

// ─── Active speakers hook ────────────────────────────────────────────────────

function useActiveSpeakerIds(): Set<string> {
  const room = useRoomContext();
  const [ids, setIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!room) return;

    const update = () => {
      setIds(new Set(room.activeSpeakers.map((p: Participant) => p.identity)));
    };

    update();
    room.on(RoomEvent.ActiveSpeakersChanged, update);
    return () => {
      room.off(RoomEvent.ActiveSpeakersChanged, update);
    };
  }, [room]);

  return ids;
}

// ─── Layout helpers ──────────────────────────────────────────────────────────

function computeFixedGrid(
  count: number,
  width: number,
  height: number
): { cols: number; rows: number; tileW: number; tileH: number; gap: number } {
  const gap = 8;
  if (count <= 0) return { cols: 1, rows: 1, tileW: width, tileH: height, gap };
  if (count === 1) return { cols: 1, rows: 1, tileW: width, tileH: height, gap };

  let best = {
    cols: 1,
    rows: count,
    tileW: 0,
    tileH: 0,
    score: -Infinity,
  };
  const maxCols = Math.min(count, 4);

  for (let cols = 1; cols <= maxCols; cols++) {
    const rows = Math.ceil(count / cols);
    const tileW = (width - gap * (cols - 1)) / cols;
    const tileH = (height - gap * (rows - 1)) / rows;

    const aspect = tileW / tileH;
    const targetAspect = count <= 2 ? 16 / 9 : 1;
    const aspectPenalty = Math.abs(Math.log(aspect / targetAspect));
    const areaScore = tileW * tileH;

    const score = areaScore - aspectPenalty * areaScore * 2;
    if (score > best.score) best = { cols, rows, tileW, tileH, score };
  }
  return { cols: best.cols, rows: best.rows, tileW: best.tileW, tileH: best.tileH, gap };
}

function computeScrollableGrid(
  count: number,
  width: number
): { cols: number; tileW: number; tileH: number; gap: number } {
  const gap = 8;
  if (count <= 1) {
    const tileW = width;
    return { cols: 1, tileW, tileH: (tileW * 9) / 16, gap };
  }

  const maxCols = count <= 2 ? 2 : count <= 4 ? 2 : count <= 9 ? 3 : 4;
  const cols = Math.min(count, maxCols);
  const tileW = (width - gap * (cols - 1)) / cols;
  const tileH = (tileW * 9) / 16;
  return { cols, tileW, tileH, gap };
}

// ─── Tile ────────────────────────────────────────────────────────────────────

function ParticipantTile({
  trackRef,
  width,
  height,
  label,
  isSpeaking,
  isMuted,
}: {
  trackRef: TrackReferenceOrPlaceholder;
  width: number;
  height: number;
  label: string;
  isSpeaking: boolean;
  isMuted: boolean;
}) {
  const hasVideo = isTrackReference(trackRef) && !!trackRef.publication.videoTrack;

  return (
    <View
      style={[
        styles.tile,
        { width, height },
        isSpeaking && styles.tileSpeaking,
      ]}
    >
      {hasVideo ? (
        <VideoTrack trackRef={trackRef} style={styles.video} objectFit="cover" />
      ) : (
        <View style={styles.avatarFallback}>
          <View
            style={[
              styles.avatarCircle,
              isSpeaking && styles.avatarCircleSpeaking,
            ]}
          >
            <Text style={styles.avatarLetter}>
              {label.charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.nameOverlay}>
        <Feather
          name={isMuted ? "mic-off" : "mic"}
          size={11}
          color={
            isMuted
              ? "#ff6b6b"
              : isSpeaking
              ? "#4ecdc4"
              : "rgba(255,255,255,0.85)"
          }
        />
        <Text style={styles.nameText} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

// ─── RoomGrid ────────────────────────────────────────────────────────────────

export function RoomGrid({ onCloseFullscreen }: { onCloseFullscreen?: () => void }) {
  const { width, height } = useWindowDimensions();
  const [focused, setFocused] =
    useState<TrackReferenceOrPlaceholder | null>(null);

  const tracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }],
    { onlySubscribed: false }
  );
  const participants = useParticipants();
  const activeSpeakerIds = useActiveSpeakerIds();

  const visibleTracks = useMemo(
    () => tracks.slice(0, Math.max(participants.length, 1) + 1),
    [tracks, participants.length]
  );

  const useScroll = visibleTracks.length > 4;

  const fixedGrid = useMemo(
    () => computeFixedGrid(visibleTracks.length, width - 16, height - 180),
    [visibleTracks.length, width, height]
  );

  const scrollGrid = useMemo(
    () => computeScrollableGrid(visibleTracks.length, width - 16),
    [visibleTracks.length, width]
  );

  const isParticipantMuted = (ref: TrackReferenceOrPlaceholder) => {
    const pub = ref.participant.getTrackPublication(Track.Source.Microphone);
    if (!pub) return true;
    return pub.isMuted;
  };

  const renderTile = (ref: TrackReferenceOrPlaceholder) => {
    const identity = ref.participant.identity;
    const isLocal = ref.participant.isLocal;
    const label = isLocal
      ? "me"
      : ref.participant.name || identity || "User";
    const key = `${identity}_${ref.source}`;
    const isSpeaking = activeSpeakerIds.has(identity);
    const isMuted = isParticipantMuted(ref);

    const tileW = useScroll ? scrollGrid.tileW : fixedGrid.tileW;
    const tileH = useScroll ? scrollGrid.tileH : fixedGrid.tileH;

    return (
      <Pressable key={key} onPress={() => setFocused(ref)}>
        <ParticipantTile
          trackRef={ref}
          width={tileW}
          height={tileH}
          label={label}
          isSpeaking={isSpeaking}
          isMuted={isMuted}
        />
      </Pressable>
    );
  };

  const focusedLabel = focused
    ? focused.participant.isLocal
      ? "me"
      : focused.participant.name || focused.participant.identity || "User"
    : "";

  const focusedIsSpeaking =
    !!focused && activeSpeakerIds.has(focused.participant.identity);

  const focusedIsMuted = focused ? isParticipantMuted(focused) : false;

  return (
    <>
      {onCloseFullscreen && (
        <Pressable
          style={styles.minimizeBtn}
          onPress={onCloseFullscreen}
          hitSlop={10}
        >
          <Feather name="chevron-down" size={22} color="#ffffff" />
        </Pressable>
      )}

      {useScroll ? (
        <ScrollView
          style={styles.gridScroll}
          contentContainerStyle={[styles.gridScrollContent, { flexGrow: 1 }]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[styles.grid, { gap: scrollGrid.gap, width: width - 16 }]}
          >
            {visibleTracks.map(renderTile)}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.gridContainer}>
          <View
            style={[styles.grid, { gap: fixedGrid.gap, width: width - 16 }]}
          >
            {visibleTracks.map(renderTile)}
          </View>
        </View>
      )}

      <Modal
        visible={!!focused}
        animationType="fade"
        onRequestClose={() => setFocused(null)}
        transparent={false}
      >
        <Pressable
          style={styles.fullscreenContainer}
          onPress={() => setFocused(null)}
        >
          {focused && (
            <>
              <ParticipantTile
                trackRef={focused}
                width={width}
                height={height}
                label={focusedLabel}
                isSpeaking={focusedIsSpeaking}
                isMuted={focusedIsMuted}
              />
              <View style={styles.fullscreenCloseHint}>
                <Feather name="x" size={18} color="#ffffff" />
                <Text style={styles.fullscreenCloseText}>Tap to close</Text>
              </View>
            </>
          )}
        </Pressable>
      </Modal>
    </>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  room: {
    flex: 1,
    backgroundColor: "#0a0c10",
  },
  gridContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 8,
    backgroundColor: "#0a0c10",
  },
  gridScroll: {
    flex: 1,
    backgroundColor: "#0a0c10",
  },
  gridScrollContent: {
    padding: 8,
    paddingBottom: 100,
    alignItems: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignContent: "center",
  },
  tile: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#14181f",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.05)",
    position: "relative",
  },
  tileSpeaking: {
    borderColor: "#4ecdc4",
    borderWidth: 2,
    shadowColor: "#4ecdc4",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  video: {
    width: "100%",
    height: "100%",
  },
  avatarFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#14181f",
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#4ecdc4",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCircleSpeaking: {
    borderWidth: 2,
    borderColor: "#4ecdc4",
  },
  avatarLetter: {
    color: "#0a0c10",
    fontSize: 26,
    fontWeight: "700",
  },
  nameOverlay: {
    position: "absolute",
    left: 6,
    bottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "rgba(10,12,16,0.65)",
    maxWidth: "90%",
  },
  nameText: {
    color: "#ffffff",
    fontSize: 11,
    fontFamily: "MyCustomFont",
    maxWidth: 140,
  },
  minimizeBtn: {
    position: "absolute",
    top: 48,
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(20,24,31,0.8)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  fullscreenContainer: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  fullscreenCloseHint: {
    position: "absolute",
    top: 48,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(10,12,16,0.65)",
  },
  fullscreenCloseText: {
    color: "#ffffff",
    fontSize: 12,
    fontFamily: "MyCustomFont",
  },
});
