import { Audio } from 'expo-av';
import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withSpring
} from 'react-native-reanimated';

// Порог сдвига влево (в пикселях) для отмены записи
const CANCEL_THRESHOLD = -100; 

interface VoiceRecordButtonProps {
  onRecordingComplete: (uri: string) => void | Promise<void>;
}

export default function VoiceRecordButton({ onRecordingComplete }: VoiceRecordButtonProps) {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isCancelled, setIsCancelled] = useState<boolean>(false);
  
  const recordingRef = useRef<Audio.Recording | null>(null);

  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') return;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      recordingRef.current = recording;
      setIsRecording(true);
      setIsCancelled(false);
    } catch (err) {
      console.error('Не удалось начать запись:', err);
    }
  };

  // Функция завершения и отправки записи
  const stopAndSendRecording = async () => {
    setIsRecording(false);
    const recording = recordingRef.current;
    if (!recording) return;

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      recordingRef.current = null;

      if (uri) {
        onRecordingComplete(uri);
      }
    } catch (err) {
      console.error('Ошибка при остановке записи:', err);
    }
  };

  // Функция отмены записи (удаление без отправки)
  const cancelRecording = async () => {
    setIsRecording(false);
    setIsCancelled(false);
    const recording = recordingRef.current;
    if (!recording) return;

    try {
      await recording.stopAndUnloadAsync();
      recordingRef.current = null;
      console.log('Запись отменена пользователем');
    } catch (err) {
      console.error('Ошибка при отмене записи:', err);
    }
  };

  // Переключение состояний из потока анимации (Reanimated) в поток JS
  const setCancelledState = (value: boolean) => {
    setIsCancelled(value);
  };

  // Настройка жеста зажатия и перетаскивания (Pan Gesture)
  const panGesture = Gesture.Pan()
    .activateAfterLongPress(200) // Активация жеста только после зажатия на 200мс
    .onStart(() => {
      scale.value = withSpring(1.4); // Увеличиваем кнопку при записи
      runOnJS(startRecording)();
    })
    .onUpdate((event) => {
      // Кнопка двигается влево за пальцем
      if (event.translationX < 0) {
        translateX.value = event.translationX;
      }
      
      // Проверяем, пересек ли пользователь порог отмены
      if (event.translationX < CANCEL_THRESHOLD) {
        runOnJS(setCancelledState)(true);
      } else {
        runOnJS(setCancelledState)(false);
      }
    })
    .onEnd((event) => {
      scale.value = withSpring(1);
      translateX.value = withSpring(0);

      if (event.translationX < CANCEL_THRESHOLD) {
        // Если отпустили за порогом отмены — отменяем
        runOnJS(cancelRecording)();
      } else {
        // Если отпустили вовремя — сохраняем/отправляем
        runOnJS(stopAndSendRecording)();
      }
    });

  // Стили для анимированной кнопки микрофона
  const animatedButtonStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { scale: scale.value }
      ],
      backgroundColor: isCancelled ? '#FF3B30' : '#007AFF' // Краснеет при отмене
    };
  });

  return (
    <View style={styles.container}>
      {isRecording && (
        <Animated.View style={styles.hintContainer}>
          <Text style={[styles.hintText, isCancelled && styles.hintTextCancel]}>
            {isCancelled ? 'Отпустите для отмены' : '← Сдвиньте влево для отмены'}
          </Text>
        </Animated.View>
      )}

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.recordButton, animatedButtonStyle]}>
          <Text style={styles.iconText}>🎙️</Text>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: 10,
    width: '100%',
  },
  hintContainer: {
    marginRight: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  hintText: {
    color: '#666',
    fontSize: 14,
  },
  hintTextCancel: {
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  recordButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  iconText: {
    fontSize: 22,
    color: '#fff',
  },
});
