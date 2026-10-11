import { Ionicons } from '@expo/vector-icons';
import { Audio, AVPlaybackStatus } from 'expo-av';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, LayoutAnimation, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface VoiceMessagePlayerProps {
  uri: string;
  messageId?: string;
}

const BARS_COUNT = 32;
const WAVEFORM_WIDTH = 120; 

export default function VoiceMessagePlayer({ uri, messageId }: VoiceMessagePlayerProps) {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [position, setPosition] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const [transcription, setTranscription] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [showText, setShowText] = useState<boolean>(false);

  const soundRef = useRef<Audio.Sound | null>(null);
  soundRef.current = sound;
  const isSeeking = useRef<boolean>(false);

  const waveformBars = useMemo(() => {
    const bars: number[] = [];
    let seed = uri.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    for (let i = 0; i < BARS_COUNT; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      bars.push(4 + (seed % 14));
    }
    return bars;
  }, [uri]);

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    if (!isSeeking.current) setPosition(status.positionMillis);
    setDuration(status.durationMillis || 0);
    setIsPlaying(status.isPlaying);

    if (status.didJustFinish) {
      setIsPlaying(false);
      setPosition(0);
      soundRef.current?.setPositionAsync(0);
    }
  };

  const initAudio = async (): Promise<Audio.Sound | null> => {
    if (soundRef.current) return soundRef.current;
    setIsLoading(true);
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const { sound: newSound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false }, onPlaybackStatusUpdate);
      setSound(newSound);
      return newSound;
    } catch (error) {
      console.error("Не удалось загрузить аудио", error);
      return null;
    } finally { setIsLoading(false); }
  };

  const handlePlayPause = async (): Promise<void> => {
    const currentSound = await initAudio();
    if (!currentSound) return;
    if (isPlaying) { await currentSound.pauseAsync(); } else { await currentSound.playAsync(); }
  };

  const updateSeekPosition = async (xCoordinate: number) => {
    let touchX = xCoordinate;
    if (touchX < 0) touchX = 0;
    if (touchX > WAVEFORM_WIDTH) touchX = WAVEFORM_WIDTH;
    const percentage = touchX / WAVEFORM_WIDTH;
    const currentSound = await initAudio();
    if (currentSound && duration > 0) {
      const newPosition = Math.floor(percentage * duration);
      setPosition(newPosition);
      await currentSound.setPositionAsync(newPosition);
    }
  };

  const seekGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart((event) => { isSeeking.current = true; updateSeekPosition(event.x); })
    .onUpdate((event) => { updateSeekPosition(event.x); })
    .onEnd(() => { isSeeking.current = false; });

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
        body: JSON.stringify({ 
          audioUrl: uri,
          messageId: messageId 
        }),
      });
      const data = await response.json();
      
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setTranscription(data.text || "Текст не распознан");
      setShowText(true);
    } catch (error) {
      console.error('Ошибка транскрибации:', error);
    } finally {
      setIsTranscribing(false);
    }
  };

  useEffect(() => {
    return () => { if (sound) sound.unloadAsync(); };
  }, [sound]);

  // Предзагрузка длительности: до первого воспроизведения sound не создаётся и
  // durationMillis неизвестен (показывалось 00:00). Создаём временный звук без
  // воспроизведения, считываем durationMillis из статуса и сразу выгружаем его.
  useEffect(() => {
    let cancelled = false;

    const loadDuration = async () => {
      try {
        const { sound: probeSound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false });
        const status = await probeSound.getStatusAsync();
        if (!cancelled && status.isLoaded && status.durationMillis) {
          setDuration(status.durationMillis);
        }
        await probeSound.unloadAsync();
      } catch {
        // Не критично: длительность подтянется из статуса при первом воспроизведении
      }
    };

    loadDuration();

    return () => { cancelled = true; };
  }, [uri]);

  const formatTime = (millis: number): string => {
    if (!millis || millis <= 0) return "00:00";
    const totalSeconds = millis / 1000;
    return `${Math.floor(totalSeconds / 60)}:${Math.floor(totalSeconds % 60).toString().padStart(2, '0')}`;
  };

  const progressRatio = duration ? position / duration : 0;

  return (
    <View style={[styles.bubble, showText && styles.bubbleExpanded]}>
      <View style={styles.mainRow}>
        <TouchableOpacity style={styles.playButton} onPress={handlePlayPause} activeOpacity={0.8}>
          {isLoading ? (
            <ActivityIndicator color="#007AFF" size="small" />
          ) : (
            <Ionicons name={isPlaying ? "pause" : "play"} size={16} color="#007AFF" style={!isPlaying && styles.playIconOffset} />
          )}
        </TouchableOpacity>

        <View style={styles.rightContent}>
          <GestureDetector gesture={seekGesture}>
            <View style={styles.waveformContainer}>
              {waveformBars.map((barHeight, index) => {
                const isPlayed = progressRatio > (index / BARS_COUNT);
                return (
                  <View 
                    key={index} 
                    style={[styles.bar, { height: barHeight, backgroundColor: isPlayed ? '#007AFF' : 'rgba(0, 122, 255, 0.15)' }]} 
                  />
                );
              })}
            </View>
          </GestureDetector>

          <View style={styles.metaRow}>
            <Text style={styles.timeText}>
              {isPlaying || position > 0 ? formatTime(position) : formatTime(duration)}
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
            <Ionicons 
              name={showText ? "chevron-up-circle-outline" : "text"} 
              size={20} 
              color="#007AFF" 
            />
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
    borderRadius: "50%",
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
