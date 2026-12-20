import { createJoinToken } from "@/api/sfu";
import { liveKitWsUrl } from "@/constants/baseurls";
import { useVoiceStore } from "@/store/useVoiceStore";
import { AudioSession, LiveKitRoom } from "@livekit/react-native";
import { DisconnectReason } from "livekit-client";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

const TOKEN_TIMEOUT_MS = 15_000;

export function VoiceRoomProvider({ children }: { children: React.ReactNode }) {
  const activeRoomId = useVoiceStore((s) => s.activeRoomId);
  const leave = useVoiceStore((s) => s.leave);
  const setRoomReady = useVoiceStore((s) => s.setRoomReady);

  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (!activeRoomId) return;
    AudioSession.startAudioSession().catch((e) =>
      console.warn("[VoiceRoomProvider] startAudioSession error", e)
    );
    return () => {
      AudioSession.stopAudioSession().catch(() => {});
    };
  }, [activeRoomId]);

  useEffect(() => {
    setRoomReady(false);
  }, [activeRoomId, setRoomReady]);

  useEffect(() => {
    console.log("[VoiceRoomProvider] activeRoomId:", activeRoomId);
    if (!activeRoomId) {
      setToken(null);
      setError(null);
      return;
    }

    const myReq = ++reqIdRef.current;
    setToken(null);
    setError(null);

    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled && reqIdRef.current === myReq) {
        console.warn("[VoiceRoomProvider] token timeout");
        setError("token timeout");
      }
    }, TOKEN_TIMEOUT_MS);

    (async () => {
      try {
        console.log("[VoiceRoomProvider] requesting token...");
        const t = await createJoinToken({
          topic_id: activeRoomId,
          name: "",
        });
        if (cancelled) return;
        clearTimeout(timeout);
        console.log("[VoiceRoomProvider] token received:", !!t);
        if (reqIdRef.current === myReq) setToken(t);
      } catch (e: any) {
        if (cancelled) return;
        clearTimeout(timeout);
        console.warn("[VoiceRoomProvider] token error:", e);
        if (reqIdRef.current === myReq) {
          setError(e?.message ?? "token error");
        }
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [activeRoomId]);

  useEffect(() => {
    if (!error) return;
    console.warn("[VoiceRoomProvider] leaving due to token error:", error);
    setRoomReady(false);
    leave();
    setError(null);
  }, [error, leave, setRoomReady]);

  const showConnecting = !!activeRoomId && !token && !error;

  return (
    <LiveKitRoom
      key="voice-room"
      serverUrl={liveKitWsUrl}
      token={token ?? ""}
      connect={!!token}
      options={{ adaptiveStream: { pixelDensity: "screen" } }}
      audio={true}
      video={false}
      onConnected={() => {
        console.log("[VoiceRoomProvider] onConnected ✅");
        setRoomReady(true);
      }}
      onDisconnected={(reason?: DisconnectReason) => {
        console.log("[VoiceRoomProvider] onDisconnected:", reason);
        setRoomReady(false);
        if (useVoiceStore.getState().activeRoomId === activeRoomId) {
          void leave();
        }
      }}
      onError={(e) => {
        console.warn("[VoiceRoomProvider] LiveKitRoom onError", e);
        setRoomReady(false);
      }}
    >
      {children}

      {showConnecting && (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator color="#4ecdc4" size="large" />
          <Text style={styles.text}>Joining voice…</Text>
        </View>
      )}
    </LiveKitRoom>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(10, 12, 16, 0.85)",
    gap: 12,
    zIndex: 9999,
  },
  text: {
    color: "#6b7280",
    fontFamily: "MyCustomFont",
    fontSize: 14,
  },
});
