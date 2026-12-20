import { useMediaStore } from '@/store/useMediaStore';
import { transcribeAudio } from '@/utils/whisper/whisper';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, LayoutAnimation, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
interface VoiceMessagePlayerProps {
  uri: string;
  messageId?: string;
  chatId?: string;
}

const BARS_COUNT = 32;
const WAVEFORM_WIDTH = 120;

export default function VoiceMessagePlayer({ uri, messageId = uri, chatId = 'default' }: VoiceMessagePlayerProps) {
  const { activeMedia, isPlaying, isLoading, position, duration, playMedia, seekTo } = useMediaStore();

  // Локальные состояния только для UI конкретного сообщения (длительность до старта и текст расшифровки)
  const [initialDuration, setInitialDuration] = useState<number>(0);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [showText, setShowText] = useState<boolean>(false);

  const isSeeking = useRef<boolean>(false);

  // Проверяем, играет ли сейчас именно это сообщение в глобальном плеере
  const isThisActive = activeMedia?.id === messageId && activeMedia?.uri === uri;

  const currentPos = isThisActive ? position : 0;
  const currentDur = isThisActive && duration > 0 ? duration : initialDuration;
  const isThisPlaying = isThisActive && isPlaying;
  const isThisLoading = isThisActive && isLoading;

  const waveformBars = useMemo(() => {
    const bars: number[] = [];
    let seed = uri.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    for (let i = 0; i < BARS_COUNT; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      bars.push(4 + (seed % 14));
    }
    return bars;
  }, [uri]);

  const handlePlayPause = () => {
    playMedia({
      id: messageId,
      uri,
      type: 'voice',
      title: 'voice message',
      chatId,
    });
  };

  const updateSeekPosition = (xCoordinate: number) => {
    if (!isThisActive || currentDur <= 0) return;
    const clampedX = Math.max(0, Math.min(xCoordinate, WAVEFORM_WIDTH));
    const newPosition = Math.floor((clampedX / WAVEFORM_WIDTH) * currentDur);
    seekTo(newPosition);
  };

  const seekGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart((event) => {
      isSeeking.current = true;
      updateSeekPosition(event.x);
    })
    .onUpdate((event) => {
      updateSeekPosition(event.x);
    })
    .onEnd(() => {
      isSeeking.current = false;
    });

  const handleTranscribe = async () => {
    if (transcription) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setShowText(!showText);
      return;
    }
  
    setIsTranscribing(true);
    try {
      // Вызов локальной транскрибации через Whisper
      const text = await transcribeAudio(
        uri,
        messageId,
        (percent) => {
          // Опционально: можно показывать прогресс скачивания модели
          console.log(`Загрузка модели: ${percent}%`);
        }
      );
    
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTranscription(text || 'Текст не распознан');
      setShowText(true);
    } catch (error) {
      console.error('Ошибка локальной транскрибации:', error);
      // Опционально: показать пользователю сообщение об ошибке
      // Alert.alert('Ошибка', 'Не удалось распознать речь локально.');
    } finally {
      setIsTranscribing(false);
    }
  };


  // Предзагрузка длительности до начала воспроизведения
  useEffect(() => {
    let cancelled = false;

    const loadDuration = async () => {
      try {
        const { sound: probeSound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false });
        const status = await probeSound.getStatusAsync();
        if (!cancelled && status.isLoaded && status.durationMillis) {
          setInitialDuration(status.durationMillis);
        }
        await probeSound.unloadAsync();
      } catch {
        // Длительность подтянется при старте воспроизведения
      }
    };

    loadDuration();

    return () => {
      cancelled = true;
    };
  }, [uri]);

  const formatTime = (millis: number): string => {
    if (!millis || millis <= 0) return '00:00';
    const totalSeconds = millis / 1000;
    return `${Math.floor(totalSeconds / 60)}:${Math.floor(totalSeconds % 60).toString().padStart(2, '0')}`;
  };

  const progressRatio = currentDur ? currentPos / currentDur : 0;

  return (
    <View style={[styles.bubble, showText && styles.bubbleExpanded]}>
      <View style={styles.mainRow}>
        <TouchableOpacity style={styles.playButton} onPress={handlePlayPause} activeOpacity={0.8}>
          {isThisLoading ? (
            <ActivityIndicator color="#007AFF" size="small" />
          ) : (
            <Ionicons
              name={isThisPlaying ? 'pause' : 'play'}
              size={16}
              color="#007AFF"
              style={!isThisPlaying && styles.playIconOffset}
            />
          )}
        </TouchableOpacity>

        <View style={styles.rightContent}>
          <GestureDetector gesture={seekGesture}>
            <View style={styles.waveformContainer}>
              {waveformBars.map((barHeight, index) => {
                const isPlayed = progressRatio > index / BARS_COUNT;
                return (
                  <View
                    key={index}
                    style={[
                      styles.bar,
                      { height: barHeight, backgroundColor: isPlayed ? '#007AFF' : 'rgba(0, 122, 255, 0.15)' },
                    ]}
                  />
                );
              })}
            </View>
          </GestureDetector>

          <View style={styles.metaRow}>
            <Text style={styles.timeText}>
              {isThisPlaying || currentPos > 0 ? formatTime(currentPos) : formatTime(currentDur)}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.transcribeButton}
          onPress={handleTranscribe}
          disabled={isTranscribing}
          activeOpacity={0.7}
        >
          {isTranscribing ? (
            <ActivityIndicator color="#007AFF" size="small" />
          ) : (
            <Ionicons name={showText ? 'chevron-up-circle-outline' : 'text'} size={20} color="#007AFF" />
          )}
        </TouchableOpacity>
      </View>

      {showText && transcription && (
        <View style={styles.transcriptionContainer}>
          <Text style={styles.transcriptionText}>{transcription}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    paddingVertical: 6,
    paddingHorizontal: 0,
    marginVertical: 0,
    width: 230,
    minHeight: 48,
    alignSelf: 'flex-start',
  },
  bubbleExpanded: {
    paddingBottom: 10,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
  },
  playButton: {
    width: 42,
    height: 42,
    borderRadius: 21, // В React Native лучше использовать число (половина ширины), а не "50%"
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIconOffset: {
    paddingLeft: 2,
  },
  rightContent: {
    flex: 1,
    marginLeft: 8,
    justifyContent: 'center',
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 20,
    width: '100%',
    backgroundColor: 'transparent',
  },
  bar: {
    flex: 1,
    marginHorizontal: 1,
    borderRadius: 1,
    pointerEvents: 'none',
  },
  transcribeButton: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
  },
  transcriptionContainer: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.04)',
    paddingTop: 6,
  },
  transcriptionText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
});
