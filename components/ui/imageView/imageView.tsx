import React, { useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    FlatList,
    Image,
    Modal,
    PanResponder,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ImageViewProps {
  urls: string[];
  initialIndex?: number;
  visible: boolean;
  onClose: () => void;
}

export function ImageView({ urls, initialIndex = 0, visible, onClose }: ImageViewProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const flatListRef = useRef<FlatList>(null);
  
  // Анимация для свайпа вниз
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  
  // Проверяем, сколько изображений
  const hasMultipleImages = urls.length > 1;

  // PanResponder для обработки свайпов вниз
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Активируем только при вертикальном свайпе вниз
        return Math.abs(gestureState.dy) > 20 && gestureState.dy > 0;
      },
      onPanResponderMove: (_, gestureState) => {
        // Двигаем изображение вниз и уменьшаем прозрачность
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
          opacity.setValue(1 - gestureState.dy / SCREEN_HEIGHT);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        // Если свайпнули больше чем на 100px или скорость > 0.5, закрываем
        if (gestureState.dy > 100 || gestureState.vy > 0.5) {
          // Анимация закрытия
          Animated.parallel([
            Animated.timing(translateY, {
              toValue: SCREEN_HEIGHT,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start(() => {
            // Сбрасываем значения и закрываем
            translateY.setValue(0);
            opacity.setValue(1);
            onClose();
          });
        } else {
          // Возвращаем на место
          Animated.parallel([
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              tension: 300,
              friction: 10,
            }),
            Animated.spring(opacity, {
              toValue: 1,
              useNativeDriver: true,
              tension: 300,
              friction: 10,
            }),
          ]).start();
        }
      },
    })
  ).current;

  // Обработчик смены индекса при скролле FlatList
  const onScrollEnd = (event: any) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCurrentIndex(index);
  };

  // Переключение на предыдущее изображение
  const goToPrevious = () => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      flatListRef.current?.scrollToIndex({ index: newIndex, animated: true });
    }
  };

  // Переключение на следующее изображение
  const goToNext = () => {
    if (currentIndex < urls.length - 1) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      flatListRef.current?.scrollToIndex({ index: newIndex, animated: true });
    }
  };

  // Рендер одного изображения
  const renderImage = ({ item, index }: { item: string; index: number }) => {
    return (
      <Animated.View
        style={[
          styles.imageContainer,
          {
            width: SCREEN_WIDTH,
            height: SCREEN_HEIGHT,
            transform: [{ translateY: currentIndex === index ? translateY : 0 }],
          },
        ]}
        {...(currentIndex === index ? panResponder.panHandlers : {})}
      >
        <Image
          source={{ uri: item }}
          style={styles.image}
          resizeMode="contain"
        />
      </Animated.View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.container, { opacity }]}>
        {/* Кнопка закрытия (крестик) */}
        <TouchableOpacity style={styles.closeButton} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>

        {/* Индикатор текущего изображения */}
        {hasMultipleImages && (
          <View style={styles.counterContainer}>
            <Text style={styles.counterText}>
              {currentIndex + 1} / {urls.length}
            </Text>
          </View>
        )}

        {/* FlatList для горизонтального скролла */}
        <FlatList
          ref={flatListRef}
          data={urls}
          renderItem={renderImage}
          keyExtractor={(_, index) => `image_${index}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
        />

        {/* Стрелка назад (влево) */}
        {hasMultipleImages && currentIndex > 0 && (
          <TouchableOpacity style={[styles.arrowButton, styles.arrowLeft]} onPress={goToPrevious} activeOpacity={0.7}>
            <Text style={styles.arrowText}>‹</Text>
          </TouchableOpacity>
        )}

        {/* Стрелка вперед (вправо) */}
        {hasMultipleImages && currentIndex < urls.length - 1 && (
          <TouchableOpacity style={[styles.arrowButton, styles.arrowRight]} onPress={goToNext} activeOpacity={0.7}>
            <Text style={styles.arrowText}>›</Text>
          </TouchableOpacity>
        )}

        {/* Индикаторы точек (dots) для нескольких изображений */}
        {hasMultipleImages && (
          <View style={styles.dotsContainer}>
            {urls.map((_, index) => (
              <View
                key={`dot_${index}`}
                style={[
                  styles.dot,
                  currentIndex === index && styles.dotActive,
                ]}
              />
            ))}
          </View>
        )}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  
  image: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    backgroundColor: 'transparent',
  },
  
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1000,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  
  closeButtonText: {
    fontSize: 28,
    color: '#ffffff',
    fontWeight: '400',
    lineHeight: 32,
  },
  
  counterContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    zIndex: 1000,
    alignItems: 'center',
  },
  
  counterText: {
    fontSize: 16,
    color: '#ffffff',
    fontFamily: 'MyCustomFont',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    overflow: 'hidden',
  },
  
  arrowButton: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -30 }],
    width: 50,
    height: 80,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  
  arrowLeft: {
    left: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  
  arrowRight: {
    right: 0,
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
  },
  
  arrowText: {
    fontSize: 48,
    color: '#ffffff',
    fontWeight: '300',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  
  dotsContainer: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    marginHorizontal: 4,
  },
  
  dotActive: {
    width: 20,
    backgroundColor: '#ffffff',
  },
});
