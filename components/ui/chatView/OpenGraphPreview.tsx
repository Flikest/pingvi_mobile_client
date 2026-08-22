// OpenGraphPreview.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Dimensions,
    Image,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OpenGraphData {
  title: string;
  description: string;
  image: string;
  url: string;
  siteName: string;
  favicon?: string;
  imageWidth?: number;
  imageHeight?: number;
}

interface OpenGraphPreviewProps {
  url: string;
  isMyMessage: boolean;
  myMessageColor: string;
  otherMessageColor: string;
  textSize: number;
}

// Константы для кеширования
const CACHE_PREFIX = 'og_cache_v6_';
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 дней

// Функции для работы с кешем
const getCachedOGData = async (url: string): Promise<OpenGraphData | null> => {
  try {
    const cached = await AsyncStorage.getItem(`${CACHE_PREFIX}${url}`);
    if (cached) {
      const data = JSON.parse(cached);
      if (Date.now() - data.timestamp < CACHE_DURATION) {
        return data.data;
      }
      await AsyncStorage.removeItem(`${CACHE_PREFIX}${url}`);
    }
    return null;
  } catch {
    return null;
  }
};

const setCachedOGData = async (url: string, data: OpenGraphData): Promise<void> => {
  try {
    await AsyncStorage.setItem(
      `${CACHE_PREFIX}${url}`,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch {
    // Игнорируем ошибки кеширования
  }
};

// Проверка, является ли URL медиа-файлом
const isMediaUrl = (url: string): { isMedia: boolean; type?: 'image' | 'video' | 'audio' } => {
  const imageExtensions = /\.(jpg|jpeg|png|gif|webp|bmp|tiff?|avif|heic|heif)(\?.*)?$/i;
  const videoExtensions = /\.(mp4|mov|avi|wmv|flv|mkv|webm)(\?.*)?$/i;
  const audioExtensions = /\.(mp3|wav|ogg|aac|flac|m4a)(\?.*)?$/i;
  
  if (imageExtensions.test(url)) return { isMedia: true, type: 'image' };
  if (videoExtensions.test(url)) return { isMedia: true, type: 'video' };
  if (audioExtensions.test(url)) return { isMedia: true, type: 'audio' };
  
  return { isMedia: false };
};

// Получение домена из URL
const getDomain = (url: string): string => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '');
  } catch {
    return url;
  }
};

// Получение имени файла из URL
const getFileName = (url: string): string => {
  try {
    const parts = url.split('/');
    const fileName = parts[parts.length - 1];
    return fileName.split('?')[0] || url;
  } catch {
    return url;
  }
};

// Улучшение URL изображения для лучшего качества
const enhanceImageUrl = (url: string): string => {
  if (!url) return url;
  
  // Если это Twitter/X, используем больший размер
  if (url.includes('twimg.com') || url.includes('twitter.com')) {
    return url.replace(/(\?format=\w+&name=\w+)$/, '?format=jpg&name=large');
  }
  
  // Если это YouTube, получаем максимальное качество
  if (url.includes('ytimg.com')) {
    return url.replace(/hqdefault\.jpg$/, 'maxresdefault.jpg');
  }
  
  // Если это Instagram, получаем оригинальное качество
  if (url.includes('cdninstagram.com')) {
    return url.replace(/\/[a-zA-Z0-9_]+_\w+_\w+\.jpg/, (match) => {
      return match.replace(/_[a-z]+\d+\.jpg$/, '_n.jpg');
    });
  }
  
  // Убираем параметры сжатия из URL
  if (url.includes('?')) {
    const urlParts = url.split('?');
    const baseUrl = urlParts[0];
    const params = new URLSearchParams(urlParts[1]);
    
    // Удаляем параметры, которые уменьшают качество
    const qualityParams = ['q', 'quality', 'w', 'width', 'h', 'height', 'resize', 'thumb', 'thumbnail'];
    let shouldRemove = false;
    
    for (const param of qualityParams) {
      if (params.has(param)) {
        params.delete(param);
        shouldRemove = true;
      }
    }
    
    if (shouldRemove) {
      const newParams = params.toString();
      return newParams ? `${baseUrl}?${newParams}` : baseUrl;
    }
  }
  
  return url;
};

// Функция для получения Open Graph данных
const fetchOpenGraphData = async (url: string): Promise<OpenGraphData | null> => {
  // Проверяем кеш
  const cached = await getCachedOGData(url);
  if (cached) return cached;

  try {
    const cleanUrl = url.trim();
    
    // Проверяем, является ли URL медиа-файлом
    const mediaCheck = isMediaUrl(cleanUrl);
    if (mediaCheck.isMedia) {
      const data: OpenGraphData = {
        title: getFileName(cleanUrl),
        description: '',
        image: mediaCheck.type === 'image' ? cleanUrl : '',
        url: cleanUrl,
        siteName: getDomain(cleanUrl),
      };
      await setCachedOGData(cleanUrl, data);
      return data;
    }

    // Пробуем microlink.io
    const response = await fetch(`https://api.microlink.io?url=${encodeURIComponent(cleanUrl)}`, {
      headers: { 'Accept': 'application/json' },
    });
    
    if (response.ok) {
      const result = await response.json();
      if (result.status === 'success' && result.data) {
        let imageUrl = result.data.image?.url || result.data.logo?.url || '';
        // Улучшаем качество изображения
        imageUrl = enhanceImageUrl(imageUrl);
        
        const data: OpenGraphData = {
          title: result.data.title || result.data.siteName || cleanUrl,
          description: result.data.description || result.data.excerpt || '',
          image: imageUrl,
          url: result.data.url || cleanUrl,
          siteName: result.data.publisher || result.data.siteName || getDomain(cleanUrl),
          favicon: result.data.logo?.url || '',
          imageWidth: result.data.image?.width,
          imageHeight: result.data.image?.height,
        };
        await setCachedOGData(cleanUrl, data);
        return data;
      }
    }

    // Пробуем linkpreview.net
    const response2 = await fetch(`https://api.linkpreview.net?key=free&q=${encodeURIComponent(cleanUrl)}`);
    const result2 = await response2.json();
    
    if (result2.title) {
      let imageUrl = result2.image || '';
      imageUrl = enhanceImageUrl(imageUrl);
      
      const data: OpenGraphData = {
        title: result2.title || cleanUrl,
        description: result2.description || '',
        image: imageUrl,
        url: cleanUrl,
        siteName: result2.siteName || getDomain(cleanUrl),
      };
      await setCachedOGData(cleanUrl, data);
      return data;
    }

    // Если ничего не сработало, возвращаем базовую информацию
    const data: OpenGraphData = {
      title: cleanUrl.split('/').pop() || cleanUrl,
      description: '',
      image: '',
      url: cleanUrl,
      siteName: getDomain(cleanUrl),
    };
    await setCachedOGData(cleanUrl, data);
    return data;
    
  } catch (error) {
    console.error('Error fetching Open Graph data:', error);
    return null;
  }
};

export const OpenGraphPreview = ({ 
  url, 
  isMyMessage, 
  myMessageColor, 
  otherMessageColor,
  textSize 
}: OpenGraphPreviewProps) => {
  const [ogData, setOgData] = useState<OpenGraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setImageError(false);
        
        const data = await fetchOpenGraphData(url);
        
        if (isMounted && data) {
          setOgData(data);
        }
      } catch (err) {
        console.error('Error in OpenGraphPreview:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [url]);

  const handlePress = () => {
    const linkToOpen = ogData?.url || url;
    Linking.openURL(linkToOpen).catch(err => {
      console.error('Error opening URL:', err);
    });
  };

  const textColor = isMyMessage ? myMessageColor : otherMessageColor;
  const backgroundColor = isMyMessage ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)';
  const borderColor = isMyMessage ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';

  // Загрузка
  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor }]}>
        <ActivityIndicator size="small" color="#4ecdc4" />
      </View>
    );
  }

  // Если нет данных
  if (!ogData) {
    return (
      <TouchableOpacity onPress={handlePress} style={styles.linkContainer}>
        <Text style={[styles.linkText, { color: '#4ecdc4', fontSize: textSize }]} numberOfLines={1}>
          {url}
        </Text>
      </TouchableOpacity>
    );
  }

  // Проверяем, является ли ссылка медиа-файлом
  const mediaCheck = isMediaUrl(url);
  
  // Для изображений - показываем большую картинку и ссылку снизу
  if (mediaCheck.isMedia && mediaCheck.type === 'image') {
    return (
      <TouchableOpacity 
        style={[styles.imageContainer, { borderColor }]} 
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <Image 
          source={{ uri: url }} 
          style={styles.fullImage}
          resizeMode="contain"
          onError={() => setImageError(true)}
        />
        <View style={[styles.imageFooter, { backgroundColor: isMyMessage ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)' }]}>
          <Text 
            style={[
              styles.imageUrl, 
              { 
                color: '#4ecdc4', 
                fontSize: Math.max(11, textSize - 1) 
              }
            ]} 
            numberOfLines={1}
          >
            {ogData.url}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  // Для видео и аудио - компактный вид
  if (mediaCheck.isMedia && (mediaCheck.type === 'video' || mediaCheck.type === 'audio')) {
    return (
      <TouchableOpacity 
        style={[styles.mediaFileContainer, { backgroundColor, borderColor }]} 
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <View style={styles.mediaIconContainer}>
          <Text style={styles.mediaIcon}>
            {mediaCheck.type === 'video' ? '▶' : '♪'}
          </Text>
        </View>
        <View style={styles.mediaInfo}>
          <Text style={[styles.mediaFileName, { color: textColor, fontSize: textSize }]} numberOfLines={1}>
            {ogData.title}
          </Text>
          <Text style={[styles.mediaUrl, { color: '#4ecdc4', fontSize: Math.max(10, textSize - 2) }]} numberOfLines={1}>
            {ogData.url}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  // Стандартный Open Graph превью
  const showImage = ogData.image && !imageError;
  
  // Используем улучшенный URL изображения
  const imageUri = showImage ? enhanceImageUrl(ogData.image) : '';

  return (
    <TouchableOpacity 
      style={[
        styles.container, 
        { 
          backgroundColor,
          borderColor,
        }
      ]} 
      onPress={handlePress}
      activeOpacity={0.7}
    >
      {showImage && (
        <Image 
          source={{ uri: imageUri }} 
          style={styles.image}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      )}
      
      <View style={styles.content}>
        <View style={styles.header}>
          {ogData.favicon && !imageError && (
            <Image 
              source={{ uri: ogData.favicon }} 
              style={styles.favicon}
              onError={() => {}}
            />
          )}
          {ogData.siteName && (
            <Text 
              style={[
                styles.siteName, 
                { 
                  color: textColor, 
                  opacity: 0.6, 
                  fontSize: Math.max(10, textSize - 2) 
                }
              ]} 
              numberOfLines={1}
            >
              {ogData.siteName}
            </Text>
          )}
        </View>
        
        {ogData.title && (
          <Text 
            style={[
              styles.title, 
              { 
                color: textColor, 
                fontSize: Math.max(13, textSize + 1) 
              }
            ]} 
            numberOfLines={2}
          >
            {ogData.title}
          </Text>
        )}
        
        {ogData.description && (
          <Text 
            style={[
              styles.description, 
              { 
                color: textColor, 
                opacity: 0.5, 
                fontSize: Math.max(11, textSize - 1) 
              }
            ]} 
            numberOfLines={2}
          >
            {ogData.description}
          </Text>
        )}
        
        <Text 
          style={[
            styles.url, 
            { 
              color: '#4ecdc4', 
              fontSize: Math.max(10, textSize - 2) 
            }
          ]} 
          numberOfLines={1}
        >
          {ogData.url}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 6,
    borderWidth: 1,
    maxWidth: SCREEN_WIDTH * 0.9,
  },
  loadingContainer: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: 12,
    marginVertical: 4,
  },
  image: {
    width: '100%',
    height: 220,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  content: {
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  favicon: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  siteName: {
    fontFamily: 'MyCustomFont',
    fontWeight: '500',
    letterSpacing: 0.3,
    flex: 1,
  },
  title: {
    fontFamily: 'MyCustomFont',
    fontWeight: '600',
    marginBottom: 4,
    lineHeight: 22,
  },
  description: {
    fontFamily: 'MyCustomFont',
    marginBottom: 6,
    lineHeight: 18,
  },
  url: {
    fontFamily: 'MyCustomFont',
    textDecorationLine: 'underline',
  },
  linkContainer: {
    paddingVertical: 2,
  },
  linkText: {
    fontFamily: 'MyCustomFont',
    textDecorationLine: 'underline',
  },
  // Стили для изображений
  imageContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 6,
    borderWidth: 1,
    maxWidth: SCREEN_WIDTH * 0.9,
  },
  fullImage: {
    width: '100%',
    height: 300,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  imageFooter: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  imageUrl: {
    fontFamily: 'MyCustomFont',
    textDecorationLine: 'underline',
  },
  // Стили для медиа-файлов
  mediaFileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginVertical: 6,
    borderWidth: 1,
    gap: 12,
    maxWidth: SCREEN_WIDTH * 0.9,
  },
  mediaIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(78, 205, 196, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaIcon: {
    fontSize: 18,
    color: '#4ecdc4',
  },
  mediaInfo: {
    flex: 1,
  },
  mediaFileName: {
    fontFamily: 'MyCustomFont',
    fontWeight: '500',
  },
  mediaUrl: {
    fontFamily: 'MyCustomFont',
    textDecorationLine: 'underline',
    marginTop: 2,
  },
});

export default OpenGraphPreview;
