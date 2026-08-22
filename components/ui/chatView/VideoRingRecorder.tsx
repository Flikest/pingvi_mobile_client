import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    Linking,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const RING_SIZE = Math.min(SCREEN_WIDTH * 0.72, 280);
const MIN_DURATION_SEC = 0.3;
const MAX_DURATION_SEC = 60;

interface VideoRingRecorderProps {
    visible: boolean;
    isHolding: boolean;
    onRecorded: (uri: string, duration: number) => void;
    onDismiss: () => void;
}

export default function VideoRingRecorder({
    visible,
    isHolding,
    onRecorded,
    onDismiss,
}: VideoRingRecorderProps) {
    const cameraRef = useRef<CameraView>(null);
    const recordPromiseRef = useRef<Promise<{ uri: string } | undefined> | null>(null);
    const durationRef = useRef(0);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const isRecordingRef = useRef(false);

    const [cameraPermission, requestCameraPermission] = useCameraPermissions();
    const [micPermission, requestMicPermission] = useMicrophonePermissions();

    const [facing, setFacing] = useState<'front' | 'back'>('front');
    const [isCameraReady, setIsCameraReady] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [duration, setDuration] = useState(0);
    const [error, setError] = useState<string | null>(null);

    const hasPermissions =
        cameraPermission?.granted === true && micPermission?.granted === true;

    const resetState = useCallback(() => {
        setIsCameraReady(false);
        setIsRecording(false);
        isRecordingRef.current = false;
        setDuration(0);
        durationRef.current = 0;
        setError(null);
        recordPromiseRef.current = null;
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    useEffect(() => {
        if (!visible) {
            resetState();
        }
    }, [visible, resetState]);

    const startTimer = useCallback(() => {
        setDuration(0);
        durationRef.current = 0;
        if (timerRef.current) clearInterval(timerRef.current);
        
        timerRef.current = setInterval(() => {
            durationRef.current += 0.1;
            const next = durationRef.current;
            setDuration(next);
            
            if (next >= MAX_DURATION_SEC) {
                stopRecordingInternalRef.current();
            }
        }, 100);
    }, []);

    const stopTimer = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const startRecordingInternal = useCallback(async () => {
        if (!cameraRef.current || isRecordingRef.current || !isCameraReady) {
            return;
        }

        try {
            setError(null);
            setIsRecording(true);
            isRecordingRef.current = true;
            startTimer();
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

            recordPromiseRef.current = cameraRef.current.recordAsync({
                maxDuration: MAX_DURATION_SEC,
            });
        } catch (e) {
            console.error('Failed to start video recording:', e);
            setError('Не удалось начать запись');
            setIsRecording(false);
            isRecordingRef.current = false;
            stopTimer();
        }
    }, [isCameraReady, startTimer, stopTimer]);

    const stopRecordingInternalRef = useRef<() => Promise<void>>(async () => {});

    const stopRecordingInternal = useCallback(async () => {
        const recordedDuration = durationRef.current;
        
        if (!isRecordingRef.current && !recordPromiseRef.current) {
            return;
        }

        stopTimer();
        setIsRecording(false);
        isRecordingRef.current = false;

        try {
            cameraRef.current?.stopRecording();
            const video = await recordPromiseRef.current;
            recordPromiseRef.current = null;

            if (video?.uri) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                onRecorded(video.uri, recordedDuration);
            } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                onDismiss();
            }
        } catch (e) {
            console.error('Failed to stop video recording:', e);
            setError('Ошибка при сохранении видео');
            onDismiss();
        }
    }, [onDismiss, onRecorded, stopTimer]);

    stopRecordingInternalRef.current = stopRecordingInternal;

    useEffect(() => {
        if (!visible || !hasPermissions) return;

        if (isHolding && isCameraReady && !isRecordingRef.current) {
            startRecordingInternal();
        }

        if (!isHolding && isRecordingRef.current) {
            stopRecordingInternal();
        }
    }, [
        visible,
        hasPermissions,
        isHolding,
        isCameraReady,
        startRecordingInternal,
        stopRecordingInternal,
    ]);

    useEffect(() => {
        if (!visible || isHolding || isRecordingRef.current) return;
        if (!isCameraReady && durationRef.current === 0) {
            onDismiss();
        }
    }, [visible, isHolding, isCameraReady, onDismiss]);

    useEffect(() => {
        return () => {
            stopTimer();
            if (isRecordingRef.current) {
                try {
                    cameraRef.current?.stopRecording();
                } catch {
                    // ignore
                }
            }
        };
    }, [stopTimer]);

    const requestPermissions = async () => {
        const cam = await requestCameraPermission();
        const mic = await requestMicPermission();
        if (!cam.granted || !mic.granted) {
            setError('Нужен доступ к камере и микрофону');
        }
    };

    useEffect(() => {
        if (visible && (!cameraPermission || !micPermission)) {
            requestPermissions();
        } else if (visible && !hasPermissions) {
            requestPermissions();
        }
    }, [visible]);

    const formatTime = (seconds: number) => {
        const s = Math.floor(seconds);
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return m > 0 ? `${m}:${rem.toString().padStart(2, '0')}` : `0:${rem.toString().padStart(2, '0')}`;
    };

    const toggleFacing = () => {
        if (isRecordingRef.current) return;
        setFacing((prev) => (prev === 'front' ? 'back' : 'front'));
    };

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onDismiss}
        >
            {/* Убрал затемнение фона - теперь прозрачный фон */}
            <View style={styles.overlay}>
                <View style={styles.content}>
                    <View style={styles.header}>
                        <Text style={styles.hintText}>
                            {isRecording ? 'Отпустите, чтобы отправить' : 'Удерживайте для записи'}
                        </Text>
                        {isRecording && (
                            <View style={styles.timerBadge}>
                                <View style={styles.recordingDot} />
                                <Text style={styles.timerText}>{formatTime(duration)}</Text>
                            </View>
                        )}
                    </View>

                    {/* Убрал анимацию пульсации */}
                    <View style={styles.ringOuter}>
                        {hasPermissions ? (
                            <View style={styles.ringInner}>
                                <CameraView
                                    ref={cameraRef}
                                    style={styles.camera}
                                    facing={facing}
                                    mode="video"
                                    onCameraReady={() => {
                                        setIsCameraReady(true);
                                    }}
                                    onMountError={(e) => {
                                        console.error('Camera mount error:', e);
                                        setError('Камера недоступна');
                                    }}
                                />
                                {!isCameraReady && (
                                    <View style={styles.loadingOverlay}>
                                        <ActivityIndicator color="#FFFFFF" size="large" />
                                    </View>
                                )}
                            </View>
                        ) : (
                            <View style={[styles.ringInner, styles.permissionBox]}>
                                <Ionicons name="videocam-off" size={40} color="rgba(255,255,255,0.5)" />
                                <Text style={styles.permissionText}>
                                    {error ?? 'Разрешите доступ к камере и микрофону'}
                                </Text>
                                <TouchableOpacity style={styles.permissionButton} onPress={requestPermissions}>
                                    <Text style={styles.permissionButtonText}>Разрешить</Text>
                                </TouchableOpacity>
                                {error && (
                                    <TouchableOpacity onPress={() => Linking.openSettings()}>
                                        <Text style={styles.settingsLink}>Открыть настройки</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                    </View>

                    <View style={styles.bottomRow}>
                        <TouchableOpacity style={styles.flipBtn} onPress={toggleFacing} disabled={isRecording}>
                            <Ionicons name="camera-reverse-outline" size={26} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent', // Прозрачный фон
    },
    content: {
        alignItems: 'center',
        zIndex: 1,
    },
    header: {
        alignItems: 'center',
        marginBottom: 20,
        minHeight: 48,
    },
    hintText: {
        color: 'rgba(255, 255, 255, 0.55)',
        fontSize: 14,
        fontFamily: 'MyCustomFont',
    },
    timerBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 10,
        backgroundColor: 'rgba(255, 59, 48, 0.15)',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
    },
    recordingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF3B30',
    },
    timerText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
        fontVariant: ['tabular-nums'],
    },
    ringOuter: {
        width: RING_SIZE + 8,
        height: RING_SIZE + 8,
        borderRadius: (RING_SIZE + 8) / 2,
        borderWidth: 3,
        borderColor: 'rgba(255, 255, 255, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
    },
    ringInner: {
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: RING_SIZE / 2,
        overflow: 'hidden',
        backgroundColor: '#000',
    },
    camera: {
        width: '100%',
        height: '100%',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    permissionBox: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        gap: 12,
    },
    permissionText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
        textAlign: 'center',
        fontFamily: 'MyCustomFont',
    },
    permissionButton: {
        backgroundColor: '#4ecdc4',
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 16,
        marginTop: 4,
    },
    permissionButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
    },
    settingsLink: {
        color: '#4ecdc4',
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        marginTop: 4,
    },
    bottomRow: {
        marginTop: 28,
        flexDirection: 'row',
        justifyContent: 'center',
    },
    flipBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
