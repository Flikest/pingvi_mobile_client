import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import React, { useEffect, useState } from 'react';
import { AppState, AppStateStatus, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useMediaStore } from '../store/useMediaStore';

function VideoRingOverlay({ videoUri }: { videoUri: string }) {
  const {
    isPlaying,
    togglePlayPause,
    stopAndClose,
    setVideoPlayerInstance,
    updateProgress,
  } = useMediaStore();

  const player = useVideoPlayer(videoUri, (instance) => {
    instance.loop = false;
    instance.muted = false;
    instance.volume = 1;
    instance.play();
  });

  const timeUpdate = useEvent(player, 'timeUpdate', null);
  const currentTime = timeUpdate?.currentTime ?? player.currentTime;
  
  useEffect(() => {
    if (player.duration > 0) {
      updateProgress(currentTime * 1000, player.duration * 1000, player.playing);
    }
  }, [currentTime, player, updateProgress]);


  useEffect(() => {
    if (player.duration > 0) {
      updateProgress(currentTime * 1000, player.duration * 1000, player.playing);
    }
  }, [currentTime, player, updateProgress]);

  return (
    <View style={styles.floatingVideoContainer}>
      <TouchableOpacity activeOpacity={0.9} onPress={togglePlayPause} style={styles.floatingVideoWrapper}>
        <VideoView style={styles.video} player={player} nativeControls={false} contentFit="cover" />
        {!isPlaying && (
          <View style={styles.overlayCenter}>
            <Ionicons name="play" size={24} color="#FFF" />
          </View>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.closeVideoBtn} onPress={stopAndClose}>
        <Ionicons name="close" size={14} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

export function GlobalMediaOverlay() {
  const {
    activeMedia,
    isPlaying,
    isChatFocused,
    position,
    duration,
    togglePlayPause,
    stopAndClose,
  } = useMediaStore();

  const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      setIsAppActive(nextState === 'active');
    });
    return () => sub.remove();
  }, []);

  if (!activeMedia || isChatFocused) return null;

  if (activeMedia.type === 'videoRing') {
    if (!activeMedia.uri || !isAppActive) return null;
    return <VideoRingOverlay videoUri={activeMedia.uri} />;
  }

  const progressPercent = duration > 0 ? (position / duration) * 100 : 0;

  return (
    <View style={styles.audioBar}>
      <TouchableOpacity onPress={togglePlayPause} style={styles.barPlayBtn}>
        <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color="#007AFF" />
      </TouchableOpacity>

      <View style={styles.barInfo}>
        <Text style={styles.barTitle} numberOfLines={1}>
          {activeMedia.title || 'Аудиосообщение'}
        </Text>
        <View style={styles.barProgressBg}>
          <View style={[styles.barProgressFill, { width: `${progressPercent}%` }]} />
        </View>
      </View>

      <TouchableOpacity onPress={stopAndClose} style={styles.barCloseBtn}>
        <Ionicons name="close" size={20} color="#64748B" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  audioBar: {
    position: 'absolute',
    top: 50,
    left: 12,
    right: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1000,
  },
  barPlayBtn: { padding: 4 },
  barInfo: { flex: 1, marginHorizontal: 10 },
  barTitle: { fontSize: 13, fontWeight: '600', color: '#1E293B', marginBottom: 4 },
  barProgressBg: { height: 3, backgroundColor: '#E2E8F0', borderRadius: 2 },
  barProgressFill: { height: '100%', backgroundColor: '#007AFF', borderRadius: 2 },
  barCloseBtn: { padding: 4 },

  floatingVideoContainer: {
    position: 'absolute',
    bottom: 90,
    right: 16,
    width: 110,
    height: 110,
    zIndex: 1000,
  },
  floatingVideoWrapper: {
    width: '100%',
    height: '100%',
    borderRadius: 55,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#007AFF',
    backgroundColor: '#000',
  },
  video: { width: '100%', height: '100%' },
  overlayCenter: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeVideoBtn: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
