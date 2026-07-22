import { Ionicons } from '@expo/vector-icons';
import { Audio, AVPlaybackStatus } from 'expo-av';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

// Интерфейс принимает МАССИВ ссылок
interface AudioMessageProps {
  uris: string[];
}

export default function AudioMessagePlayer({ uris }: AudioMessageProps) {
  if (!uris || uris.length === 0) return null;

  return (
    <View style={styles.groupContainer}>
      {uris.map((uri, index) => (
        <SingleAudioItem 
          key={`${uri}-${index}`} 
          uri={uri} 
          title={uris.length > 1 ? `Аудиозапись #${index + 1}` : "Аудиозапись"} 
        />
      ))}
    </View>
  );
}

// Внутренний изолированный элемент плеера
function SingleAudioItem({ uri, title }: { uri: string; title: string }) {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [containerWidth, setContainerWidth] = useState(1);

  const soundRef = useRef<Audio.Sound | null>(null);
  soundRef.current = sound;
  const isSeeking = useRef(false);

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

  const initAudio = async () => {
    if (soundRef.current) return soundRef.current;
    setIsLoading(true);
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const { sound: newSound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: false }, onPlaybackStatusUpdate);
      setSound(newSound);
      return newSound;
    } catch (err) {
      console.error(err);
      return null;
    } finally { setIsLoading(false); }
  };

  const handlePlayPause = async () => {
    const activeSound = await initAudio();
    if (!activeSound) return;
    if (isPlaying) { await activeSound.pauseAsync(); } else { await activeSound.playAsync(); }
  };

  const updateSeek = async (x: number) => {
    const clampedX = Math.max(0, Math.min(x, containerWidth));
    const percentage = clampedX / containerWidth;
    const activeSound = await initAudio();
    if (activeSound && duration > 0) {
      const newPos = Math.floor(percentage * duration);
      setPosition(newPos);
      await activeSound.setPositionAsync(newPos);
    }
  };

  const seekGesture = Gesture.Pan()
    .runOnJS(true)
    .onStart((e) => { isSeeking.current = true; updateSeek(e.x); })
    .onUpdate((e) => updateSeek(e.x))
    .onEnd(() => { isSeeking.current = false; });

  useEffect(() => { return () => { if (sound) sound.unloadAsync(); }; }, [sound]);

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <TouchableOpacity style={styles.playBtn} onPress={handlePlayPause}>
          {isLoading ? <ActivityIndicator color="#007AFF" size="small" /> : <Ionicons name={isPlaying ? "pause" : "play"} size={18} color="#007AFF" />}
        </TouchableOpacity>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <Text style={styles.time}>{formatTime(position)} / {formatTime(duration)}</Text>
        </View>
      </View>

      <GestureDetector gesture={seekGesture}>
        <View style={styles.sliderBg} onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
          <View style={[styles.sliderFill, { width: `${duration ? (position / duration) * 100 : 0}%` }]} />
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  groupContainer: {
    flexDirection: 'column', // Строго вертикально
    width: '100%',
    gap: 6, // Отступы между аудиофайлами в стопке
  },
  card: { backgroundColor: '#F1F5F9', borderRadius: 12, padding: 12, width: '100%' },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  playBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  info: { marginLeft: 12, flex: 1 },
  title: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  time: { fontSize: 11, color: '#64748B', marginTop: 2 },
  sliderBg: { height: 4, backgroundColor: 'rgba(0,122,255,0.1)', borderRadius: 2, width: '100%', paddingVertical: 4 },
  sliderFill: { height: '100%', backgroundColor: '#007AFF', borderRadius: 2 },
});
