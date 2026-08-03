import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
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

interface ImageMessageProps {
  uris: string[];
}

export default function ImageMessageGallery({ uris }: ImageMessageProps) {
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [viewerVisible, setViewerVisible] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [singleImageRatio, setSingleImageRatio] = useState<number>(9 / 16);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const [isScrolling, setIsScrolling] = useState<boolean>(false); // Добавлено

  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const mainScrollRef = useRef<ScrollView>(null);
  const zoomScrollRef = useRef<ScrollView>(null);
  const panY = useRef(new Animated.Value(0)).current;
  const lastOffsetY = useRef(0);
  const currentZoomScale = useRef(1);

  const count = uris.length;
  const GAP = 2;
  const SWIPE_THRESHOLD = 80;
  const MAX_DRAG = 200;

  useEffect(() => {
    if (count === 1 && uris[0]) {
      Image.getSize(
        uris[0],
        (width, height) => {
          const ratio = height / width;
          setSingleImageRatio(Math.min(Math.max(ratio, 0.6), 1.3));
        },
        () => setSingleImageRatio(9 / 16)
      );
    }
  }, [uris, count]);
  
  if (!uris || uris.length === 0) return null;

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
    if (index !== activeIndex && index >= 0 && index < uris.length) {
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

  // Обработчик изменения масштаба для внутреннего ScrollView
  const handleZoomScaleChange = (scale: number) => {
    currentZoomScale.current = scale;
    setIsZoomed(scale > 1.05); // Считаем зулом, если масштаб больше 1.05
  };

  // PanResponder для свайпа вниз/вверх
  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: (_, gestureState) => {
      // Не реагируем если зум активен или идет скролл
      if (isZoomed || isScrolling) return false;
      return true;
    },
    onMoveShouldSetPanResponder: (_, gestureState) => {
      // Не реагируем если зум активен или идет скролл
      if (isZoomed || isScrolling) return false;
      
      // Проверяем, что свайп вертикальный и достаточно амплитудный
      const isVertical = Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 1.5;
      const isEnoughMovement = Math.abs(gestureState.dy) > 10;
      
      return isVertical && isEnoughMovement;
    },
    onPanResponderGrant: () => {
      panY.setValue(0);
    },
    onPanResponderMove: (_, gestureState) => {
      const dy = gestureState.dy;
      
      // Ограничиваем максимальное смещение
      const clampedDy = Math.min(Math.max(dy, -MAX_DRAG), MAX_DRAG);
      
      // Сопротивление при движении вверх
      const resistance = dy < 0 ? 0.5 : 1;
      panY.setValue(clampedDy * resistance);
    },
    onPanResponderRelease: (_, gestureState) => {
      const dy = gestureState.dy;
      
      if (dy > SWIPE_THRESHOLD || dy < -SWIPE_THRESHOLD) {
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

  // Обработчик начала скролла в зуме
  const handleZoomScrollBeginDrag = (e: any) => {
    setIsScrolling(true);
    handleZoomScrollBegin(e);
  };

  // Обработчик конца скролла в зуме
  const handleZoomScrollEndDrag = () => {
    setIsScrolling(false);
  };

  return (
    <View style={styles.tgContainer} onLayout={handleLayout}>
      {containerWidth > 0 && uris.map((uri, index) => {
        const layout = getItemStyle(index);
        const isSingleImage = count === 1;
        const resizeModeStyle = isSingleImage ? 'contain' : 'cover';

        return (
          <TouchableOpacity 
            key={`${uri}-${index}`} 
            style={[styles.gridItem, layout]}
            activeOpacity={0.9}
            onPress={() => openViewer(index)}
          >
            <Image 
              source={{ uri }} 
              style={styles.image} 
              resizeMode={resizeModeStyle}
            />
          </TouchableOpacity>
        );
      })}

      <Modal
        visible={viewerVisible}
        transparent={true}
        animationType="none"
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
          <View style={styles.topSection} pointerEvents="none">
            <View style={styles.progressContainer}>
              {uris.map((_, index) => (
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
              {uris.map((uri, index) => (
                <View 
                  key={`view-${index}`} 
                  style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT, justifyContent: 'center' }}
                >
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
                    // Отслеживаем изменение масштаба
                    onLayout={() => {
                      // Проверяем текущий масштаб при изменении layout
                      if (zoomScrollRef.current) {
                        // @ts-ignore - getScrollableNode is not typed
                        const node = zoomScrollRef.current.getScrollableNode();
                        if (node) {
                          // @ts-ignore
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
                      source={{ uri }}
                      style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7 }}
                      resizeMode="contain"
                    />
                  </ScrollView>
                </View>
              ))}
            </ScrollView>
          </View>

          <TouchableOpacity 
            style={styles.closeButton}
            onPress={closeViewer}
            activeOpacity={0.7}
          >
            <View style={styles.closeButtonCircle}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.bottomSection} pointerEvents="none">
            <Text style={styles.counterText}>
              {activeIndex + 1} / {uris.length}
            </Text>
          </View>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tgContainer: {
    width: '100%', 
    flexDirection: 'row',
    flexWrap: 'wrap', 
    justifyContent: 'flex-start',
    backgroundColor: 'transparent',
  },
  gridItem: {
    overflow: 'hidden',
    backgroundColor: '#1c1c1e',
    marginBottom: 2,
  },
  image: {
    width: '100%',
    height: '100%',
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
