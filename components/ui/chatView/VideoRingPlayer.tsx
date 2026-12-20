import { useMediaStore } from '@/store/useMediaStore';
import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, LayoutAnimation, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const RING_SIZE = 180;

interface VideoRingPlayerProps {
  uri: string;
  messageId?: string;
  chatId?: string;
}

export default function VideoRingPlayer({ uri, messageId = uri, chatId = 'default' }: VideoRingPlayerProps) {
  const {
    activeMedia,
    isPlaying: globalIsPlaying,
    position,
    duration: globalDuration,
    videoPlayerInstance,
    playMedia,
    togglePlayPause,
  } = useMediaStore();

  // Проверяем, играет ли сейчас именно этот кружочек в глобальном плеере (со звуком)
  const isThisActive =
    activeMedia?.type === 'videoRing' && activeMedia?.id === messageId && activeMedia?.uri === uri;

  // 1. Локальный плеер — ВСЕГДА беззвучный, нужен только для авто-превью в чате
  const previewPlayer = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.muted = true;
    instance.play();
  });

  const { status } = useEvent(previewPlayer, 'statusChange', { status: previewPlayer.status });
  const isVideoLoading = status === 'loading' || status === 'idle';

  // Если этот кружочек стал активным в глобальном плеере — ставим локальное превью на паузу,
  // чтобы не тратить ресурсы телефона на декодирование двух видео одновременно.
  useEffect(() => {
    if (isThisActive) {
      previewPlayer.pause();
    } else {
      previewPlayer.muted = true;
      previewPlayer.play();
    }
  }, [isThisActive, previewPlayer]);

  const [transcription, setTranscription] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [showText, setShowText] = useState<boolean>(false);
  const [isFullView, setIsFullView] = useState<boolean>(false);

  // Прогресс-рамка: если кружочек активен — берем время из глобального стора, иначе 0
  const progressPercent = isThisActive && globalDuration > 0 ? (position / globalDuration) * 100 : 0;

  // Выбираем, какой плеер показывать в VideoView: глобальный (со звуком) или превью (без звука)
  const activePlayerToRender = isThisActive && videoPlayerInstance ? videoPlayerInstance : previewPlayer;

  const tapGesture = Gesture.Tap()
    .runOnJS(true)
    .onEnd(() => {
      if (isVideoLoading && !isThisActive) return;

      if (!isThisActive) {
        // Первый тап — запускаем кружочек в глобальном плеере со звуком
        playMedia({
          id: messageId,
          uri,
          type: 'videoRing',
          title: 'Видеосообщение',
          chatId,
        });
      } else {
        // Повторный тап — пауза / продолжить
        togglePlayPause();
      }
    });

  const longPressGesture = Gesture.LongPress()
    .minDuration(400)
    .runOnJS(true)
    .onEnd(() => {
      if (isVideoLoading && !isThisActive) return;

      if (!isThisActive) {
        playMedia({
          id: messageId,
          uri,
          type: 'videoRing',
          title: 'Видеосообщение',
          chatId,
        });
      }

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsFullView(true);
    });

  const combinedGestures = Gesture.Exclusive(longPressGesture, tapGesture);

  const handleTranscribe = async () => {
    if (transcription) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setShowText(!showText);
      return;
    }
    setIsTranscribing(true);
    try {
      const response = await fetch('YOUR_SERVER_TRANSCRIBE_URL', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl: uri }),
      });
      const data = await response.json();
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTranscription(data.text || 'Речь не распознана');
      setShowText(true);
    } catch (error) {
      console.error('Ошибка транскрибации видео:', error);
    } finally {
      setIsTranscribing(false);
    }
  };

  const borderProgressStyle = {
    borderTopColor: progressPercent > 0 ? '#007AFF' : 'rgba(255,255,255,0.2)',
    borderRightColor: progressPercent > 25 ? '#007AFF' : 'rgba(255,255,255,0.2)',
    borderBottomColor: progressPercent > 50 ? '#007AFF' : 'rgba(255,255,255,0.2)',
    borderLeftColor: progressPercent > 75 ? '#007AFF' : 'rgba(255,255,255,0.2)',
  };

  return (
    <View style={[styles.container, showText && styles.containerExpanded]}>
      <View style={styles.mediaRow}>
        <GestureDetector gesture={combinedGestures}>
          <View style={[styles.ringContainer, borderProgressStyle]}>
            <View style={styles.videoWrapper}>
              <VideoView
                style={styles.video}
                player={activePlayerToRender}
                nativeControls={false}
                contentFit="cover"
              />

              {isVideoLoading && !isThisActive && (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator color="#007AFF" size="small" />
                </View>
              )}

              {/* Иконка паузы показывается, если кружочек активен, но поставлен на паузу */}
              {isThisActive && !globalIsPlaying && (
                <View style={styles.pauseOverlay}>
                  <Ionicons name="play" size={28} color="#FFFFFF" style={{ marginLeft: 2 }} />
                </View>
              )}

              {/* Иконка перечеркнутого динамика показывается, пока кружочек играет в режиме беззвучного превью */}
              {!isThisActive && !isVideoLoading && (
                <View style={styles.mutedBadge}>
                  <Ionicons name="volume-mute" size={16} color="#FFFFFF" />
                </View>
              )}
            </View>
          </View>
        </GestureDetector>

        <TouchableOpacity style={styles.transcribeButton} onPress={handleTranscribe} disabled={isTranscribing}>
          {isTranscribing ? (
            <ActivityIndicator color="#007AFF" size="small" />
          ) : (
            <Ionicons name={showText ? 'chevron-up-circle-outline' : 'text'} size={22} color="#007AFF" />
          )}
        </TouchableOpacity>
      </View>

      {showText && transcription && (
        <View style={styles.transcriptionContainer}>
          <Text style={styles.transcriptionText}>{transcription}</Text>
        </View>
      )}

      <Modal
        visible={isFullView}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsFullView(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={styles.closeButton} onPress={() => setIsFullView(false)}>
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={[styles.bigRingContainer, borderProgressStyle]}>
            <View style={styles.bigVideoWrapper}>
              <VideoView
                style={styles.video}
                player={activePlayerToRender}
                nativeControls={false}
                allowsFullscreen={false}
                contentFit="cover"
              />
            </View>
          </View>

          <TouchableOpacity style={styles.modalTapZone} activeOpacity={1} onPress={() => setIsFullView(false)}>
            <Text style={styles.modalHintText}>Нажмите в любое место, чтобы закрыть</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    alignSelf: 'center',
  },
  containerExpanded: {
    width: '100%',
  },
  mediaRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  ringContainer: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 3,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  videoWrapper: {
    width: '100%',
    height: '100%',
    borderRadius: (RING_SIZE - 6) / 2,
    overflow: 'hidden',
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mutedBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    padding: 4,
  },
  transcribeButton: {
    paddingBottom: 6,
  },
  transcriptionContainer: {
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: 10,
    borderRadius: 12,
    maxWidth: RING_SIZE,
  },
  transcriptionText: {
    color: '#FFF',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
  },
  bigRingContainer: {
    width: SCREEN_WIDTH * 0.8,
    height: SCREEN_WIDTH * 0.8,
    borderRadius: (SCREEN_WIDTH * 0.8) / 2,
    borderWidth: 4,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bigVideoWrapper: {
    width: '100%',
    height: '100%',
    borderRadius: (SCREEN_WIDTH * 0.8 - 8) / 2,
    overflow: 'hidden',
  },
  modalTapZone: {
    position: 'absolute',
    bottom: 50,
    width: '100%',
    alignItems: 'center',
  },
  modalHintText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
  },
});
