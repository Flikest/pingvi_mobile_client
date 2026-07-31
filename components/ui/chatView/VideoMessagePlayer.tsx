import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import React, { useRef } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

interface VideoMessageProps {
  uris: string[];
}

export default function VideoMessagePlayer({ uris }: VideoMessageProps) {
  if (!uris || uris.length === 0) return null;

  const count = uris.length;
  const GAP = 4;

  // Рендерим элементы в зависимости от количества
  const renderItems = () => {
    const items = [];

    if (count === 1) {
      // 1 видео - на всю ширину
      items.push(
        <View key="0" style={[styles.gridItem, { width: '100%', aspectRatio: 16 / 9 }]}>
          <SingleVideoItem uri={uris[0]} />
        </View>
      );
    } else if (count === 2) {
      // 2 видео - два в ряд
      items.push(
        <View key="row" style={{ flexDirection: 'row', gap: GAP, width: '100%' }}>
          <View style={[styles.gridItem, { flex: 1, aspectRatio: 1 }]}>
            <SingleVideoItem uri={uris[0]} />
          </View>
          <View style={[styles.gridItem, { flex: 1, aspectRatio: 1 }]}>
            <SingleVideoItem uri={uris[1]} />
          </View>
        </View>
      );
    } else if (count === 3) {
      // 3 видео - 1 большое сверху, 2 маленьких снизу
      items.push(
        <View key="top" style={{ width: '100%', marginBottom: GAP }}>
          <View style={[styles.gridItem, { width: '100%', aspectRatio: 16 / 7 }]}>
            <SingleVideoItem uri={uris[0]} />
          </View>
        </View>
      );
      items.push(
        <View key="bottom" style={{ flexDirection: 'row', gap: GAP, width: '100%' }}>
          <View style={[styles.gridItem, { flex: 1, aspectRatio: 1 }]}>
            <SingleVideoItem uri={uris[1]} />
          </View>
          <View style={[styles.gridItem, { flex: 1, aspectRatio: 1 }]}>
            <SingleVideoItem uri={uris[2]} />
          </View>
        </View>
      );
    } else if (count === 4) {
      // 4 видео - сетка 2х2
      for (let i = 0; i < 2; i++) {
        const rowItems = [];
        for (let j = 0; j < 2; j++) {
          const index = i * 2 + j;
          rowItems.push(
            <View key={`${index}`} style={[styles.gridItem, { flex: 1, aspectRatio: 1 }]}>
              <SingleVideoItem uri={uris[index]} />
            </View>
          );
        }
        items.push(
          <View key={`row-${i}`} style={{ flexDirection: 'row', gap: GAP, width: '100%', marginBottom: i === 0 ? GAP : 0 }}>
            {rowItems}
          </View>
        );
      }
    } else {
      // 5+ видео - 3 колонки
      const COLUMNS = 3;
      const rows = Math.ceil(count / COLUMNS);
      
      for (let i = 0; i < rows; i++) {
        const rowItems = [];
        const startIndex = i * COLUMNS;
        const endIndex = Math.min(startIndex + COLUMNS, count);
        const itemsInRow = endIndex - startIndex;
        
        for (let j = 0; j < itemsInRow; j++) {
          const index = startIndex + j;
          rowItems.push(
            <View key={`${index}`} style={[styles.gridItem, { flex: 1, aspectRatio: 1 }]}>
              <SingleVideoItem uri={uris[index]} />
            </View>
          );
        }
        
        items.push(
          <View 
            key={`row-${i}`} 
            style={{ 
              flexDirection: 'row', 
              gap: GAP, 
              width: '100%', 
              marginBottom: i < rows - 1 ? GAP : 0 
            }}
          >
            {rowItems}
          </View>
        );
      }
    }

    return items;
  };

  return (
    <View style={styles.container}>
      {renderItems()}
    </View>
  );
}

function SingleVideoItem({ uri }: { uri: string }) {
  const videoViewRef = useRef<any>(null);

  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.volume = 1; 
    instance.pause(); 
  });

  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const isVideoLoading = status === 'loading' || status === 'idle';

  const handlePlayPause = () => {
    if (isVideoLoading) return;
    if (isPlaying) { 
      player.pause(); 
    } else { 
      player.play(); 
    }
  };

  const handleFullscreen = () => {
    if (videoViewRef.current) {
      videoViewRef.current.enterFullscreen();
    }
  };

  return (
    <View style={styles.videoCard}>
      <VideoView 
        ref={videoViewRef}
        style={StyleSheet.absoluteFillObject} 
        player={player} 
        nativeControls={false} 
        allowsFullscreen={true} 
      />
      
      <TouchableOpacity 
        style={styles.clickableOverlay} 
        onPress={handlePlayPause} 
        activeOpacity={0.9}
      >
        {isVideoLoading && (
          <ActivityIndicator color="#FFF" size="small" />
        )}

        {!isPlaying && !isVideoLoading && (
          <View style={styles.playIconContainer}>
            <Ionicons name="play" size={20} color="#FFF" style={{ marginLeft: 2 }} />
          </View>
        )}
      </TouchableOpacity>

      {!isVideoLoading && (
        <TouchableOpacity 
          style={styles.fullscreenButton} 
          onPress={handleFullscreen}
          activeOpacity={0.7}
        >
          <Ionicons name="expand" size={14} color="#FFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 1,
    gap: 1,
  },
  gridItem: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#1c1c1e',
  },
  videoCard: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  clickableOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
    zIndex: 2,
  },
  playIconContainer: { 
    width: 44, 
    height: 44, 
    borderRadius: 22, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  fullscreenButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
});
