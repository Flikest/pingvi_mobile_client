import { Ionicons } from '@expo/vector-icons';
import { useEvent } from 'expo';
import { VideoView, useVideoPlayer } from 'expo-video';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  LayoutChangeEvent,
  Modal,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View
} from 'react-native';
import VideoThumbPlayer from './VideoThumbPlayer';

export type GalleryMediaKind = 'photo' | 'video';

export interface GalleryItem {
  uri: string;
  kind: GalleryMediaKind;
}

interface ImageMessageProps {
  uris?: string[];
  /**
   * Типы элементов параллельно uris (общий пул фото и видео).
   * У старых сообщений отсутствует — тогда все элементы считаются фото.
   */
  media?: GalleryMediaKind[];
}

export default function ImageMessageGallery({ uris, media }: ImageMessageProps) {
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [viewerVisible, setViewerVisible] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [singleImageRatio, setSingleImageRatio] = useState<number>(9 / 16);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const [isScrolling, setIsScrolling] = useState<boolean>(false);

  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const mainScrollRef = useRef<ScrollView>(null);
  const zoomScrollRef = useRef<ScrollView>(null);
  const panY = useRef(new Animated.Value(0)).current;
  const lastOffsetY = useRef(0);
  const currentZoomScale = useRef(1);

  // Нормализация элементов: у старых сообщений media нет — считаем всё фото
  const items: GalleryItem[] = useMemo(() => {
    const list = Array.isArray(uris) ? uris : [];
    return list.map((uri, index) => ({
      uri,
      kind: media?.[index] === 'video' ? 'video' : 'photo',
    }));
  }, [uris, media]);

  const count = items.length;
  const GAP = 2;
  const MAX_DRAG = 200;

  useEffect(() => {
    if (count === 1 && items[0]) {
      // Для видео фиксированное соотношение 16:9 — Image.getSize для видео не работает
      if (items[0].kind === 'video') {
        setSingleImageRatio(9 / 16);
        return;
      }
      Image.getSize(
        items[0].uri,
        (width, height) => {
          const ratio = height / width;
          setSingleImageRatio(Math.min(Math.max(ratio, 0.6), 1.3));
        },
        () => setSingleImageRatio(9 / 16)
      );
    }
  }, [items, count]);
  
  if (!items || items.length === 0) return null;

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0 && width !== containerWidth) {
      setContainerWidth(width);
    }
  };

  const getItemStyle = (index: number) => {
    if (!containerWidth) return { width: 0, height: 0 };

    if (count === 1) {
      return { width: containerWidth, height: containerWidth * singleImageRatio };
    }

    if (count === 2) {
      const itemWidth = (containerWidth - GAP) / 2;
      return { width: itemWidth, height: itemWidth };
    }

    if (count === 3) {
      if (index === 0) {
        return { width: containerWidth, height: containerWidth * 0.55 };
      } else {
        const itemWidth = (containerWidth - GAP) / 2;
        return { width: itemWidth, height: containerWidth * 0.45 };
      }
    }

    if (count === 4) {
      const itemWidth = (containerWidth - GAP) / 2;
      return { width: itemWidth, height: itemWidth };
    }

    const columns = 3;
    const itemWidth = (containerWidth - (GAP * (columns - 1))) / columns;
    const isLastRow = index >= count - (count % columns || columns);
    const itemsInLastRow = count % columns || columns;
    
    if (isLastRow && itemsInLastRow < columns) {
      const lastRowItemWidth = (containerWidth - (GAP * (itemsInLastRow - 1))) / itemsInLastRow;
      return { width: lastRowItemWidth, height: lastRowItemWidth };
    }

    return { width: itemWidth, height: itemWidth };
  };

  const openViewer = (index: number) => {
    setActiveIndex(index);
    panY.setValue(0);
    setIsZoomed(false);
    currentZoomScale.current = 1;
    setViewerVisible(true);
  };

  const closeViewer = () => {
    Animated.timing(panY, {
      toValue: SCREEN_HEIGHT,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setViewerVisible(false);
      panY.setValue(0);
      setIsZoomed(false);
      currentZoomScale.current = 1;
    });
  };

  const handleScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / SCREEN_WIDTH);
    if (index !== activeIndex && index >= 0 && index < items.length) {
      setActiveIndex(index);
    }
  };

  const handleZoomScrollBegin = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    lastOffsetY.current = offsetY;
  };

  const handleZoomScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    // Проверяем, что это скролл, а не зум
    if (event.nativeEvent.contentSize) {
      const isZooming = Math.abs(offsetY - lastOffsetY.current) > 10;
      setIsZoomed(isZooming);
    }
    lastOffsetY.current = offsetY;
  };

  
  const handleZoomScaleChange = (scale: number) => {
    currentZoomScale.current = scale;
    setIsZoomed(scale > 1.05);
  };

  const CLOSE_SWIPE_THRESHOLD = 90;

  const panResponder = PanResponder.create({
    // НЕ перехватываем касание в начале — горизонтальный пейджинг должен работать
    // нативно (иначе на Android ScrollView не получает жест и фото не листаются).
    onStartShouldSetPanResponder: () => false,
    // Захватываем ТОЛЬКО явно вертикальные жесты: |dy| > 20 и |dy| заметно больше |dx|.
    // Случайный вертикальный дрейф при горизонтальном свайпе вьюер не закрывает.
    onMoveShouldSetPanResponder: (_, gestureState) => {
      if (isZoomed || isScrolling) return false;
      const { dx, dy } = gestureState;
      return Math.abs(dy) > 20 && Math.abs(dy) > Math.abs(dx) * 2;
    },
    onPanResponderGrant: () => {
      panY.setValue(0);
    },
    onPanResponderMove: (_, gestureState) => {
      const dy = gestureState.dy;
      
      const clampedDy = Math.min(Math.max(dy, -MAX_DRAG), MAX_DRAG);
      
      const resistance = dy < 0 ? 0.5 : 1;
      panY.setValue(clampedDy * resistance);
    },
    onPanResponderRelease: (_, gestureState) => {
      const { dx, dy } = gestureState;
      // Закрываем только если жест явно вертикальный и достаточно длинный
      const isVerticalDominant = Math.abs(dy) > Math.abs(dx) * 2;
      if (isVerticalDominant && Math.abs(dy) > CLOSE_SWIPE_THRESHOLD) {
        closeViewer();
      } else {
        Animated.spring(panY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 300,
          friction: 30,
          restSpeedThreshold: 0.1,
          restDisplacementThreshold: 0.1,
        }).start();
      }
    },
    onPanResponderTerminate: () => {
      Animated.spring(panY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 300,
        friction: 30,
      }).start();
    },
  });

  const handleTouchStart = (e: any) => {
    e.stopPropagation();
  };

  const handleZoomScrollBeginDrag = (e: any) => {
    setIsScrolling(true);
    handleZoomScrollBegin(e);
  };

  const handleZoomScrollEndDrag = () => {
    setIsScrolling(false);
  };

  return (
    <View style={styles.tgContainer} onLayout={handleLayout}>
      {containerWidth > 0 && items.map((item, index) => {
        const layout = getItemStyle(index);
        const isVideo = item.kind === 'video';
        const isSingleImage = count === 1;
        const resizeModeStyle = isSingleImage ? 'contain' : 'cover';

        if (isVideo) {
          // VideoView может перехватывать касания, поэтому открывающий тап —
          // на отдельном оверлее поверх плеера (как в VideoMessagePlayer)
          return (
            <View key={`${item.uri}-${index}`} style={[styles.gridItem, layout]}>
              <VideoThumbPlayer uri={item.uri} />
              <View style={styles.videoBadgeOverlay} pointerEvents="none">
                <View style={styles.videoBadgeCircle}>
                  <Ionicons name="play" size={16} color="#FFFFFF" style={{ marginLeft: 2 }} />
                </View>
              </View>
              <TouchableOpacity
                style={StyleSheet.absoluteFillObject}
                activeOpacity={0.9}
                onPress={() => openViewer(index)}
              />
            </View>
          );
        }

        return (
          <TouchableOpacity 
            key={`${item.uri}-${index}`} 
            style={[styles.gridItem, layout]}
            activeOpacity={0.9}
            onPress={() => openViewer(index)}
          >
            <Image 
              source={{ uri: item.uri }} 
              style={styles.image} 
              resizeMode={resizeModeStyle}
            />
          </TouchableOpacity>
        );
      })}

      <Modal
        visible={viewerVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeViewer}
        supportedOrientations={['portrait', 'landscape']}
      >
        <Animated.View 
          style={[
            styles.modalOverlay,
            {
              transform: [{ translateY: panY }],
              opacity: panY.interpolate({
                inputRange: [-MAX_DRAG, 0, MAX_DRAG],
                outputRange: [0.8, 1, 0.5],
                extrapolate: 'clamp',
              }),
            }
          ]}
          {...panResponder.panHandlers}
          onTouchStart={handleTouchStart}
        >
          {count > 1 && (
          <View style={styles.topSection} pointerEvents="none">
            <View style={styles.progressContainer}>
              {items.map((_, index) => (
                <View 
                  key={`dot-${index}`}
                  style={[
                    styles.progressDot,
                    index === activeIndex && styles.progressDotActive,
                  ]}
                />
              ))}
            </View>
          </View>
          )}

          <View style={styles.contentContainer}>
            <ScrollView
              ref={mainScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              contentOffset={{ x: activeIndex * SCREEN_WIDTH, y: 0 }}
              style={styles.viewerScroll}
              scrollEnabled={!isZoomed}
            >
              {items.map((item, index) => (
                <View 
                  key={`view-${index}`} 
                  style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT, justifyContent: 'center' }}
                >
                  {item.kind === 'video' ? (
                    <>
                      {/* Тап по пустым полям вокруг видео закрывает вьюер */}
                      <TouchableOpacity
                        style={StyleSheet.absoluteFillObject}
                        activeOpacity={1}
                        onPress={closeViewer}
                      />
                      <ViewerVideoPage
                        uri={item.uri}
                        isActive={viewerVisible && activeIndex === index}
                        width={SCREEN_WIDTH}
                        height={SCREEN_HEIGHT}
                      />
                    </>
                  ) : (
                  <ScrollView
                    ref={zoomScrollRef}
                    maximumZoomScale={3}
                    minimumZoomScale={1}
                    showsHorizontalScrollIndicator={false}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.zoomScrollContent}
                    scrollEnabled={true}
                    bounces={false}
                    onScrollBeginDrag={handleZoomScrollBeginDrag}
                    onScroll={handleZoomScroll}
                    onScrollEndDrag={handleZoomScrollEndDrag}
                    scrollEventThrottle={16}
                    onTouchStart={handleTouchStart}
                    onLayout={() => {
                      if (zoomScrollRef.current) {
                        const node = zoomScrollRef.current.getScrollableNode();
                        if (node) {
                          const scale = node.scrollView?.getScrollableNode?.()?.scale || 1;
                          if (scale !== currentZoomScale.current) {
                            currentZoomScale.current = scale;
                            setIsZoomed(scale > 1.05);
                          }
                        }
                      }
                    }}
                  >
                    <Image
                      source={{ uri: item.uri }}
                      style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7 }}
                      resizeMode="contain"
                    />
                  </ScrollView>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>

          <TouchableOpacity 
            style={styles.closeButton}
            onPress={closeViewer}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <View style={styles.closeButtonCircle}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          {count > 1 && (
          <View style={styles.bottomSection} pointerEvents="none">
            <Text style={styles.counterText}>
              {activeIndex + 1} / {items.length}
            </Text>
          </View>
          )}
        </Animated.View>
      </Modal>
    </View>
  );
}

/** Полноэкранная страница видео во вьюере: нативные контролы, autoplay на активной странице. */
function ViewerVideoPage({
  uri,
  isActive,
  width,
  height,
}: {
  uri: string;
  isActive: boolean;
  width: number;
  height: number;
}) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
    instance.pause();
  });

  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const isVideoLoading = status === 'loading' || status === 'idle';

  useEffect(() => {
    if (isActive) {
      player.play();
    } else {
      player.pause();
      // Если видео доиграло до конца — перематываем на начало
      if (player.duration > 0 && player.currentTime >= player.duration - 0.1) {
        player.currentTime = 0;
      }
    }
  }, [isActive, player]);

  return (
    <View style={{ width, height, justifyContent: 'center', alignItems: 'center' }}>
      <VideoView
        style={{ width, height: height * 0.7 }}
        player={player}
        nativeControls
        contentFit="contain"
        allowsFullscreen
      />
      {isVideoLoading && (
        <View style={viewerStyles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#FFFFFF" />
        </View>
      )}
    </View>
  );
}

const viewerStyles = StyleSheet.create({
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

const styles = StyleSheet.create({
  tgContainer: {
    width: '100%', 
    flexDirection: 'row',
    flexWrap: 'wrap', 
    justifyContent: 'flex-start',
    backgroundColor: 'transparent',
    gap: 2,
  },
  gridItem: {
    overflow: 'hidden',
    backgroundColor: '#1c1c1e',
    borderRadius: 3,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  videoBadgeOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  videoBadgeCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#000000',
  },
  contentContainer: {
    flex: 1,
  },
  topSection: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    zIndex: 100,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  progressDotActive: {
    backgroundColor: '#FFFFFF',
    width: 20,
  },
  viewerScroll: {
    flex: 1,
  },
  zoomScrollContent: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 101,
    // Android: поднимаем кнопку над нативным VideoView (иначе платформенный
    // вью рисуется поверх оверлеев и кнопку невозможно нажать)
    elevation: 12,
  },
  closeButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomSection: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  counterText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '500',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
});
