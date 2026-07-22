import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const CANCEL_THRESHOLD = -80;

interface VideoRingButtonProps {
  onRecordingComplete: (uri: string) => void | Promise<void>;
}

export default function VideoRingButton({ onRecordingComplete }: VideoRingButtonProps) {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isCancelled, setIsCancelled] = useState<boolean>(false);

  const cameraRef = useRef<any>(null); // Тип CameraView из expo-camera

  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  const startVideoRecording = async () => {
    // Проверяем и запрашиваем разрешения
    if (!cameraPermission?.granted) {
      const camStatus = await requestCameraPermission();
      if (!camStatus.granted) return;
    }
    if (!micPermission?.granted) {
      const micStatus = await requestMicPermission();
      if (!micStatus.granted) return;
    }

    if (cameraRef.current) {
      try {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsRecording(true);
        setIsCancelled(false);

        // Начинаем запись видео. Кружочки в ТГ обычно пишутся в более низком разрешении для быстрой отправки
        const video = await cameraRef.current.recordAsync({
          maxDuration: 60, // Ограничение в 1 минуту
          quality: '2160p', // Или '1080p'/'720p', expo подберет 1:1 если применить стили
        });

        if (video?.uri) {
          onRecordingComplete(video.uri);
        }
      } catch (err) {
        console.error('Ошибка записи видео-кружка:', err);
        setIsRecording(false);
      }
    }
  };

  const stopAndSendVideo = async () => {
    setIsRecording(false);
    if (cameraRef.current) {
      cameraRef.current.stopRecording();
    }
  };

  const cancelVideoRecording = async () => {
    setIsRecording(false);
    setIsCancelled(false);
    if (cameraRef.current) {
      // Останавливаем, но игнорируем результат в стейте (можно обработать внутри recordAsync флагом)
      cameraRef.current.stopRecording();
    }
  };

  const panGesture = Gesture.Pan()
    .activateAfterLongPress(200)
    .runOnJS(true)
    .onStart(() => {
      scale.value = withSpring(1.2);
      startVideoRecording();
    })
    .onUpdate((event) => {
      if (event.translationX < 0) {
        translateX.value = event.translationX;
      }
      setIsCancelled(event.translationX < CANCEL_THRESHOLD);
    })
    .onEnd((event) => {
      scale.value = withSpring(1);
      translateX.value = withSpring(0);

      if (event.translationX < CANCEL_THRESHOLD) {
        cancelVideoRecording();
      } else {
        stopAndSendVideo();
      }
    });

  const animatedButtonStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: translateX.value }, { scale: scale.value }],
    };
  });

  return (
    <View style={styles.container}>
      {isRecording && (
        <View style={styles.cameraPreviewContainer}>
          {/* Фронтальная камера, встроенная в идеальный круг */}
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="front"
            mode="video"
          />
          <Text style={[styles.hintText, isCancelled && styles.hintTextCancel]}>
            {isCancelled ? 'Отпустите для отмены' : '← Свайп для отмены'}
          </Text>
        </View>
      )}

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.recordButton, animatedButtonStyle, isCancelled && styles.buttonCancel]}>
          <Text style={styles.iconText}>🎬</Text>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonCancel: {
    backgroundColor: '#FF3B30',
  },
  iconText: {
    fontSize: 14,
  },
  cameraPreviewContainer: {
    position: 'absolute',
    bottom: 60, // Показываем превью кружка чуть выше вашей панели ввода
    right: 10,
    alignItems: 'center',
    zIndex: 999,
  },
  camera: {
    width: 150,
    height: 150,
    borderRadius: 75,
    overflow: 'hidden', // Обрезаем квадратное превью камеры в круг
    borderWidth: 3,
    borderColor: '#007AFF',
  },
  hintText: {
    marginTop: 8,
    fontSize: 12,
    color: '#64748B',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  hintTextCancel: {
    color: '#FF3B30',
    fontWeight: 'bold',
  },
});
