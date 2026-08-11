import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const CANCEL_THRESHOLD = -80;

interface VideoRingButtonProps {
    onRecordingComplete: (uri: string) => void | Promise<void>;
    onCancel?: () => void;
    size?: number;
}

export default function VideoRingButton({ 
    onRecordingComplete, 
    onCancel,
    size = 40 
}: VideoRingButtonProps) {
    const [cameraPermission, requestCameraPermission] = useCameraPermissions();
    const [micPermission, requestMicPermission] = useMicrophonePermissions();
    const [isRecording, setIsRecording] = useState<boolean>(false);
    const [isCancelled, setIsCancelled] = useState<boolean>(false);

    const cameraRef = useRef<any>(null);

    const translateX = useSharedValue(0);
    const scale = useSharedValue(1);

    const startVideoRecording = async () => {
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

                const video = await cameraRef.current.recordAsync({
                    maxDuration: 60,
                    quality: '720p',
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
            cameraRef.current.stopRecording();
        }
        if (onCancel) {
            onCancel();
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
                if (isRecording) {
                    stopAndSendVideo();
                }
            }
        });

    const animatedButtonStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateX: translateX.value }, { scale: scale.value }],
        };
    });

    const buttonSize = size;
    const radius = buttonSize / 2;

    return (
        <View style={[styles.container, { width: buttonSize, height: buttonSize }]}>
            {isRecording && (
                <View style={styles.cameraPreviewContainer}>
                    <CameraView
                        ref={cameraRef}
                        style={[styles.camera, { width: 120, height: 120, borderRadius: 60 }]}
                        facing="front"
                        mode="video"
                    />
                    <Text style={[styles.hintText, isCancelled && styles.hintTextCancel]}>
                        {isCancelled ? 'Отпустите для отмены' : '← Свайп для отмены'}
                    </Text>
                </View>
            )}

            <GestureDetector gesture={panGesture}>
                <Animated.View style={[
                    styles.recordButton, 
                    animatedButtonStyle, 
                    isCancelled && styles.buttonCancel,
                    { 
                        width: buttonSize, 
                        height: buttonSize, 
                        borderRadius: radius 
                    }
                ]}>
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
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    buttonCancel: {
        backgroundColor: '#FF3B30',
    },
    iconText: {
        fontSize: 16,
    },
    cameraPreviewContainer: {
        position: 'absolute',
        bottom: 60,
        right: 10,
        alignItems: 'center',
        zIndex: 999,
    },
    camera: {
        overflow: 'hidden',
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
