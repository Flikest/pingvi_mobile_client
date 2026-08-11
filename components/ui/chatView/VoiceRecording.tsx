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

const CANCEL_THRESHOLD = -100;

interface VoiceRecordButtonProps {
    onRecordingComplete: (uri: string) => void | Promise<void>;
    onCancel?: () => void;
    size?: number;
}

export default function VoiceRecordButton({ 
    onRecordingComplete, 
    onCancel,
    size = 40 
}: VoiceRecordButtonProps) {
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

    const cancelRecording = async () => {
        setIsRecording(false);
        setIsCancelled(false);
        const recording = recordingRef.current;
        if (!recording) return;

        try {
            await recording.stopAndUnloadAsync();
            recordingRef.current = null;
            if (onCancel) {
                onCancel();
            }
            console.log('Запись отменена пользователем');
        } catch (err) {
            console.error('Ошибка при отмене записи:', err);
        }
    };

    const setCancelledState = (value: boolean) => {
        setIsCancelled(value);
    };

    const panGesture = Gesture.Pan()
        .activateAfterLongPress(200)
        .onStart(() => {
            scale.value = withSpring(1.4);
            runOnJS(startRecording)();
        })
        .onUpdate((event) => {
            if (event.translationX < 0) {
                translateX.value = event.translationX;
            }
            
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
                runOnJS(cancelRecording)();
            } else {
                if (isRecording) {
                    runOnJS(stopAndSendRecording)();
                }
            }
        });

    const animatedButtonStyle = useAnimatedStyle(() => {
        return {
            transform: [
                { translateX: translateX.value },
                { scale: scale.value }
            ],
            backgroundColor: isCancelled ? '#FF3B30' : '#007AFF'
        };
    });

    const buttonSize = size;
    const radius = buttonSize / 2;

    return (
        <View style={[styles.container, { width: buttonSize, height: buttonSize }]}>
            {isRecording && (
                <Animated.View style={styles.hintContainer}>
                    <Text style={[styles.hintText, isCancelled && styles.hintTextCancel]}>
                        {isCancelled ? 'Отпустите для отмены' : '← Сдвиньте влево для отмены'}
                    </Text>
                </Animated.View>
            )}

            <GestureDetector gesture={panGesture}>
                <Animated.View style={[
                    styles.recordButton, 
                    animatedButtonStyle,
                    { 
                        width: buttonSize, 
                        height: buttonSize, 
                        borderRadius: radius 
                    }
                ]}>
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
        justifyContent: 'center',
    },
    hintContainer: {
        position: 'absolute',
        right: 55,
        backgroundColor: 'rgba(0,0,0,0.05)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 15,
        zIndex: 1000,
    },
    hintText: {
        color: '#666',
        fontSize: 12,
    },
    hintTextCancel: {
        color: '#FF3B30',
        fontWeight: 'bold',
    },
    recordButton: {
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    iconText: {
        fontSize: 18,
        color: '#fff',
    },
});
