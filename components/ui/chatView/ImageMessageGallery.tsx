import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Image, LayoutChangeEvent, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';

interface ImageMessageProps {
  uris: string[];
}

export default function ImageMessageGallery({ uris }: ImageMessageProps) {
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [viewerVisible, setViewerVisible] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [singleImageRatio, setSingleImageRatio] = useState<number>(9 / 16);

  const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = useWindowDimensions();
  const mainScrollRef = useRef<ScrollView>(null);
  
  if (!uris || uris.length === 0) return null;

  const count = uris.length;
  const GAP = 2;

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

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0 && width !== containerWidth) {
      setContainerWidth(width);
    }
  };


  const getLayoutStyles = (index: number) => {
    if (!containerWidth) return { width: 0, height: 0 };


    if (count === 1) {
      return { width: containerWidth, height: containerWidth * singleImageRatio }; 
    }

    if (count === 2) {
      return { width: (containerWidth - GAP) / 2, height: containerWidth * 0.65 };
    }

    if (count === 3) {
      return index === 0 
        ? { width: containerWidth, height: containerWidth * 0.55 } 
        : { width: (containerWidth - GAP) / 2, height: containerWidth * 0.45 };
    }

    if (count === 4) {
      return { width: (containerWidth - GAP) / 2, height: containerWidth * 0.48 };
    }

    const remainder = count % 3;
    
    if (remainder === 1 && index < 4) {
      return { width: (containerWidth - GAP) / 2, height: containerWidth * 0.48 };
    }

    if (index < remainder) {
      return { width: (containerWidth - GAP) / 2, height: containerWidth * 0.5 };
    }

    return { width: (containerWidth - GAP * 2) / 3, height: containerWidth * 0.33 };
  };

  const openViewer = (index: number) => {
    setActiveIndex(index);
    setViewerVisible(true);
  };

  const handleScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / SCREEN_WIDTH);
    if (index !== activeIndex && index >= 0 && index < uris.length) {
      setActiveIndex(index);
    }
  };

  return (
    <View style={styles.tgContainer} onLayout={handleLayout}>
      {containerWidth > 0 && uris.map((uri, index) => {
        const layout = getLayoutStyles(index);
        const resizeModeStyle = count === 1 ? 'contain' : 'cover';

        return (
          <TouchableOpacity 
            key={`${uri}-${index}`} 
            style={[layout, styles.gridItem]}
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
        animationType="fade"
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.header}>
            <Text style={styles.counterText}>{activeIndex + 1} из {uris.length}</Text>
            <TouchableOpacity style={styles.closeButton} onPress={() => setViewerVisible(false)}>
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={mainScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            contentOffset={{ x: activeIndex * SCREEN_WIDTH, y: 0 }}
            style={styles.viewerScroll}
          >
            {uris.map((uri, index) => (
              <View key={`view-${index}`} style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT, justifyContent: 'center' }}>
                <ScrollView
                  maximumZoomScale={3}
                  minimumZoomScale={1}
                  showsHorizontalScrollIndicator={false}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.zoomScrollContent}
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
    columnGap: 2,
    rowGap: 2,
    borderRadius: 14, 
    overflow: 'hidden', 
    backgroundColor: 'transparent',
  },
  gridItem: {
    overflow: 'hidden',
    backgroundColor: '#1c1c1e',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#000000e8',
  },
  header: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    height: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 100,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  viewerScroll: {
    flex: 1,
  },
  zoomScrollContent: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  }
});
