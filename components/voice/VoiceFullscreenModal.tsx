import { useVoiceStore } from "@/store/useVoiceStore";
import { Modal, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CallControls } from "./CallControls";
import { RoomGrid } from "./RoomGrid";

export function VoiceFullscreenModal(props: {chatId: string}) {
  const isOpen = useVoiceStore((s) => s.isFullscreenOpen);
  const close = useVoiceStore((s) => s.closeFullscreen);
  const insets = useSafeAreaInsets();

  if (!isOpen) return null;

  return (
    <Modal
      visible={isOpen}
      animationType="slide"
      onRequestClose={close}
      presentationStyle="fullScreen"
    >
      <View style={styles.container}>
        <RoomGrid onCloseFullscreen={close} />

        <View
          style={[
            styles.controlsWrapper,
            { paddingBottom: Math.max(insets.bottom, 20) },
          ]}
          pointerEvents="box-none"
        >
          <CallControls variant="fullscreen" chatId={props.chatId} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0c10",
  },
  controlsWrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
  },
});
