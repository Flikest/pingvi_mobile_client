import { useMessengerWebSocket } from "@/context/WebSocketMessengerContext";
import { useVoiceStore } from "@/store/useVoiceStore";
import Feather from "@expo/vector-icons/Feather";
import { useLocalParticipant, useRoomContext } from "@livekit/react-native";
import { Track } from "livekit-client";
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

interface CallControlsProps {
  variant?: "mini" | "fullscreen";
  chatId: string
  onCollapse?: () => void;
}

interface CallControlsProps {
  variant?: "mini" | "fullscreen";
  chatId: string;
  onCollapse?: () => void;
  onExpand?: () => void;
}


export function CallControls({
  variant = "mini",
  chatId,
  onCollapse,
  onExpand,
}: CallControlsProps) {
  const leave = useVoiceStore((s) => s.leave);
  const closeFullscreen = useVoiceStore((s) => s.closeFullscreen);
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();

   const { isReady, sendData } = useMessengerWebSocket();

  const sendAction = (action: string, chatId: string) => {
    if (!isReady) return;
    sendData({
      operation: action,
      message: {
        id: "",
        channel_id: undefined,
        chat_id: chatId,
        sender_id: "",
        message: "",
        is_my: false,
        is_system: false,
        reply_to_id: "",
        created_at: "",
        updated_at: undefined
      },
      reaction: {
        id: "",
        chat_id: "",
        user_id: "",
        message_id: "",
        reaction: "",
        sended_at: ""
      },
      status: "",
      statuses: []
    })
  }

  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [leaving, setLeaving] = useState(false);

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

  const toggleMic = async () => {
    if (!localParticipant) return;
    const next = !micEnabled;
    setMicEnabled(next);
    try {
      await localParticipant.setMicrophoneEnabled(next);
    } catch {
      setMicEnabled(!next);
    }
  };

  const toggleCam = async () => {
    if (!localParticipant) return;
    const next = !camEnabled;
    setCamEnabled(next);
    try {
      await localParticipant.setCameraEnabled(next);
    } catch {
      setCamEnabled(!next);
    }
  };

  const handleLeave = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await room?.disconnect();
    } catch {}
    closeFullscreen();
    leave();
  };

  const isFullscreen = variant === "fullscreen";
  const btnStyle = isFullscreen ? styles.btnLarge : styles.btnSmall;
  const iconSize = isFullscreen ? 22 : 17;

  return (
    <View style={[styles.row, isFullscreen && styles.rowFullscreen]}>
      <Pressable
        style={[btnStyle, !micEnabled && styles.btnOff]}
        onPress={() => {
            if (micEnabled) {
                sendAction("mute", chatId)
            }else {
                sendAction("unmute", chatId)
            }
                
            toggleMic()
        }}
        hitSlop={6}
      >
        <Feather
          name={micEnabled ? "mic" : "mic-off"}
          size={iconSize}
          color="#ffffff"
        />
      </Pressable>

      <Pressable
        style={[btnStyle, !camEnabled && styles.btnOff]}
        onPress={toggleCam}
        hitSlop={6}
      >
        <Feather
          name={camEnabled ? "video" : "video-off"}
          size={iconSize}
          color="#ffffff"
        />
      </Pressable>

      <Pressable
        style={[btnStyle, styles.hangup, leaving && { opacity: 0.5 }]}
        onPress={() => {
            sendAction("leave_room", chatId)
            handleLeave()
        }
            
        }
        hitSlop={6}
        disabled={leaving}
      >
        <Feather name="phone-off" size={iconSize} color="#ffffff" />
      </Pressable>

      {onExpand && (
        <Pressable style={btnStyle} onPress={onExpand} hitSlop={6}>
          <Feather name="maximize-2" size={iconSize} color="#ffffff" />
        </Pressable>
      )}

      {onCollapse && (
        <Pressable style={btnStyle} onPress={onCollapse} hitSlop={6}>
          <Feather name="minimize-2" size={iconSize} color="#ffffff" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowFullscreen: {
    gap: 18,
    backgroundColor: "rgba(20, 24, 31, 0.92)",
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  btnSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1f252f",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  btnLarge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#1f252f",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  btnOff: {
    backgroundColor: "#ff4d4f",
    borderColor: "#ff4d4f",
  },
  hangup: {
    backgroundColor: "#ff4d4f",
    borderColor: "#ff4d4f",
  },
});
