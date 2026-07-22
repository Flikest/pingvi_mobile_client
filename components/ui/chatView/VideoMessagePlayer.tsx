import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, LayoutChangeEvent, StyleSheet, TouchableOpacity, View } from 'react-native';

interface VideoMessageProps {
  uris: string[];
}

export default function VideoMessagePlayer({ uris }: VideoMessageProps) {
  const [containerWidth, setContainerWidth] = useState<number>(0);
  
  if (!uris || uris.length === 0) return null;

  const count = uris.length;
  const GAP = 2; 

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0 && width !== containerWidth) {
      setContainerWidth(width);
    }
  };

  const getLayoutStyles = (index: number) => {
    const currentWidth = containerWidth > 0 ? containerWidth : 260;

    if (count === 1) {
      return { width: currentWidth, height: currentWidth * (9 / 16) }; 
    }
    if (count === 2) {
      return { width: (currentWidth - GAP) / 2, height: currentWidth * 0.45 };
    }
    if (count === 3) {
      return index === 0 
        ? { width: currentWidth, height: currentWidth * 0.5 } 
        : { width: (currentWidth - GAP) / 2, height: currentWidth * 0.35 };
    }
    if (count === 4) {
      return { width: (currentWidth - GAP) / 2, height: currentWidth * 0.38 };
    }

    const remainder = count % 3;
    if (remainder === 1 && index < 4) {
      return { width: (currentWidth - GAP) / 2, height: currentWidth * 0.38 };
    }
    if (index < remainder) {
      return { width: (currentWidth - GAP) / 2, height: currentWidth * 0.4 };
    }
    return { width: (currentWidth - GAP * 2) / 3, height: currentWidth * 0.28 };
  };

  return (
    <View style={styles.сontainer} onLayout={handleLayout}>
      {uris.map((uri, index) => {
        const layout = getLayoutStyles(index);
        return (
          <View key={`${uri}-${index}`} style={[layout, styles.gridItem]}>
            <SingleVideoItem uri={uri} />
          </View>
        );
      })}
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
            <Ionicons name="play" size={16} color="#FFF" style={{ marginLeft: 2 }} />
          </View>
        )}
      </TouchableOpacity>

      {!isVideoLoading && (
        <TouchableOpacity 
          style={styles.fullscreenButton} 
          onPress={handleFullscreen}
          activeOpacity={0.7}
        >
          <Ionicons name="expand" size={12} color="#FFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  сontainer: {
    paddingTop: 5,
    paddingBottom: 5,
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap', 
    justifyContent: 'flex-start',
    columnGap: 2,                 
    rowGap: 2,                    
    overflow: 'hidden', 
  },
  gridItem: {
    overflow: 'hidden',
    borderRadius: 12,
  },
  videoCard: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1c1c1e',
    position: 'relative',
  },
  clickableOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
    zIndex: 2,
  },
  playIconContainer: { 
    width: 34, 
    height: 34, 
    borderRadius: 20, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  fullscreenButton: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 6,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
});
