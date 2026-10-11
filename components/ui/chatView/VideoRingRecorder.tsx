import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    BackHandler,
    Dimensions,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
// Telegram-подобный размер кружка: компактный круг над панелью ввода
const RING_SIZE = Math.min(SCREEN_WIDTH * 0.58, 240);
const RING_STROKE = 4;
const ARC_RADIUS = (RING_SIZE + 16) / 2;
const ARC_CIRCUMFERENCE = 2 * Math.PI * ARC_RADIUS;
const MAX_DURATION_SEC = 60;

interface VideoRingRecorderProps {
    visible: boolean;
    /** Позиция родительского контейнера в окне — оверлей позиционируется без Modal,
     *  чтобы при записи кружка не закрывалась клавиатура */
    hostOffset?: { x: number; y: number };
    /** Высота шапки чата: кружок центрируется ниже неё, чтобы не прятаться под header */
    headerHeight?: number;
    isHolding: boolean;
    /** Запись закреплена (жест вверх): продолжается без удержания, показываем ✓/✕ */
    isLocked?: boolean;
    /** Отменить текущую запись и выбросить результат (жест влево) */
    discard?: boolean;
    /** Жестовые значения из PanResponder кнопки записи (InputFormation) */
    drag?: {
        /** Кружок следует за пальцем влево (отмена) */
        translateX: Animated.Value;
        /** 0..1 сила жеста отмены (палец влево) */
        cancelProgress: Animated.Value;
        /** 0..1 сила жеста закрепления (палец вверх) */
        lockProgress: Animated.Value;
        /** Порог отмены пересечён */
        cancelActive: boolean;
    };
    onRecorded: (uri: string, duration: number) => void;
    onDismiss: () => void;
}

// Формат таймера как в Telegram: 0:59
const formatVideoTime = (seconds: number): string => {
    const total = Math.floor(seconds);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Мигающая красная точка записи (как в Telegram)
function PulsingDot() {
    const opacity = useRef(new Animated.Value(1)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, { toValue: 0.25, duration: 500, useNativeDriver: true }),
                Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [opacity]);
    return <Animated.View style={[styles.recordingDot, { opacity }]} />;
}

export default function VideoRingRecorder({
    visible,
    hostOffset = { x: 0, y: 0 },
    headerHeight = 0,
    isHolding,
    isLocked = false,
    discard = false,
    drag,
    onRecorded,
    onDismiss,
}: VideoRingRecorderProps) {
    const cameraRef = useRef<CameraView>(null);
    const recordPromiseRef = useRef<Promise<{ uri: string } | undefined> | null>(null);
    const durationRef = useRef(0);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const isRecordingRef = useRef(false);
    const exitingRef = useRef(false);

    const [cameraPermission, requestCameraPermission] = useCameraPermissions();
    const [micPermission, requestMicPermission] = useMicrophonePermissions();

    const { width: windowWidth, height: windowHeight } = useWindowDimensions();

    const insets = useSafeAreaInsets();

    // Кружок ВСЕГДА по центру видимой области экрана: между шапкой чата (сверху)
    // и панелью ввода (снизу). Панель ввода всегда над клавиатурой, поэтому нижняя
    // граница гарантированно выше клавиатуры — кружок никогда не прячется под неё
    const topBound = insets.top + headerHeight;
    const bottomBound = Math.max(topBound, hostOffset.y);

    const [facing] = useState<'front' | 'back'>('front');
    const [isCameraReady, setIsCameraReady] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [duration, setDuration] = useState(0);
    const [error, setError] = useState<string | null>(null);

    // Анимации: открытие/закрытие кружка и закреплённого режима
    const circleScale = useRef(new Animated.Value(0.35)).current;
    const circleY = useRef(new Animated.Value(26)).current;
    const overlayOpacity = useRef(new Animated.Value(0)).current;
    const lockScale = useRef(new Animated.Value(1)).current;
    const controlsAnim = useRef(new Animated.Value(0)).current;
    // Пружинное появление кнопок ✓/✕ при закреплении
    const lockedRowScale = useRef(new Animated.Value(0.6)).current;

    const hasPermissions =
        cameraPermission?.granted === true && micPermission?.granted === true;

    // Открытие: кружок «вырастает» с подлётом по центру экрана (как в Telegram)
    useEffect(() => {
        if (visible) {
            exitingRef.current = false;
            Animated.parallel([
                Animated.spring(circleScale, {
                    toValue: 1,
                    useNativeDriver: true,
                    bounciness: 10,
                    speed: 12,
                }),
                Animated.spring(circleY, {
                    toValue: 0,
                    useNativeDriver: true,
                    bounciness: 8,
                    speed: 14,
                }),
                Animated.timing(overlayOpacity, { toValue: 1, duration: 180, useNativeDriver: true }),
            ]).start();
        } else {
            circleScale.setValue(0.35);
            circleY.setValue(26);
            overlayOpacity.setValue(0);
            lockScale.setValue(1);
            controlsAnim.setValue(0);
        }
    }, [visible, circleScale, circleY, overlayOpacity, lockScale, controlsAnim]);

    // Закрепление: кружок слегка увеличивается, ✓/✕ проявляются с пружиной
    useEffect(() => {
        Animated.spring(lockScale, {
            toValue: isLocked ? 1.06 : 1,
            useNativeDriver: true,
            bounciness: 8,
            speed: 18,
        }).start();
        Animated.timing(controlsAnim, {
            toValue: isLocked ? 1 : 0,
            duration: 180,
            useNativeDriver: true,
        }).start();
        if (isLocked) {
            lockedRowScale.setValue(0.6);
            Animated.spring(lockedRowScale, {
                toValue: 1,
                useNativeDriver: true,
                bounciness: 7,
                speed: 20,
            }).start();
        } else {
            lockedRowScale.setValue(0.6);
        }
    }, [isLocked, lockScale, controlsAnim, lockedRowScale]);

    // Закрытие с анимацией (сжатие + fade), затем колбэк
    const closeAnimated = useCallback((onDone: () => void) => {
        if (exitingRef.current) {
            return;
        }
        exitingRef.current = true;
        Animated.parallel([
            Animated.timing(circleScale, { toValue: 0.4, duration: 170, useNativeDriver: true }),
            Animated.timing(circleY, { toValue: 20, duration: 170, useNativeDriver: true }),
            Animated.timing(overlayOpacity, { toValue: 0, duration: 170, useNativeDriver: true }),
        ]).start(({ finished }) => {
            if (finished) onDone();
        });
    }, [circleScale, circleY, overlayOpacity]);

    const resetState = useCallback(() => {
        setIsCameraReady(false);
        setIsRecording(false);
        isRecordingRef.current = false;
        setDuration(0);
        durationRef.current = 0;
        setError(null);
        recordPromiseRef.current = null;
        exitingRef.current = false;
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

    // Android: кнопка «назад» закрывает рекордер (аналог onRequestClose у Modal)
    useEffect(() => {
        if (!visible) return;
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            onDismiss();
            return true;
        });
        return () => sub.remove();
    }, [visible, onDismiss]);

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
                closeAnimated(() => onRecorded(video.uri as string, recordedDuration));
            } else {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                closeAnimated(onDismiss);
            }
        } catch (e) {
            console.error('Failed to stop video recording:', e);
            closeAnimated(onDismiss);
        }
    }, [closeAnimated, onDismiss, onRecorded, stopTimer]);

    stopRecordingInternalRef.current = stopRecordingInternal;

    // Отмена записи: останавливаем камеру, выбрасываем результат и закрываем с анимацией
    const cancelRecordingInternal = useCallback(() => {
        stopTimer();
        isRecordingRef.current = false;
        setIsRecording(false);
        recordPromiseRef.current = null;
        try {
            cameraRef.current?.stopRecording();
        } catch {
            // ignore
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        closeAnimated(onDismiss);
    }, [closeAnimated, onDismiss, stopTimer]);

    // Жест «влево» — отменить запись
    useEffect(() => {
        if (!visible || !discard) return;
        if (isRecordingRef.current || recordPromiseRef.current) {
            cancelRecordingInternal();
        } else {
            onDismiss();
        }
    }, [discard, visible, cancelRecordingInternal, onDismiss]);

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

    // Общий масштаб кружка: открытие (spring) × закрепление
    const combinedScale = useMemo(
        () => Animated.multiply(circleScale, lockScale),
        [circleScale, lockScale]
    );

    if (!visible) return null;

    const arcCenter = (RING_SIZE + 20) / 2;
    // Красная дуга = оставшееся время (как в Telegram, убывает при записи)
    const remainingLen = ARC_CIRCUMFERENCE * Math.max(0, MAX_DURATION_SEC - duration) / MAX_DURATION_SEC;

    const circleTransform: { transform: any[] } = drag
        ? { transform: [{ translateX: drag.translateX }, { translateY: circleY }, { scale: combinedScale }] }
        : { transform: [{ translateY: circleY }, { scale: combinedScale }] };

    return (
        // Обычный View вместо Modal: Modal закрывает клавиатуру при открытии,
        // а этот оверлей рендерится в дереве и не трогает фокус ввода
        <View
            style={[
                styles.overlayHost,
                {
                    top: -hostOffset.y,
                    left: -hostOffset.x,
                    width: windowWidth,
                    height: windowHeight,
                },
            ]}
        >
            <View style={styles.overlay}>
                <Animated.View
                    style={[
                        styles.stack,
                        {
                            opacity: overlayOpacity,
                            // Кружок всегда по центру видимой области: зажат между
                            // шапкой (topBound) и панелью ввода (bottomBound)
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: topBound,
                            bottom: Math.max(0, windowHeight - bottomBound),
                            justifyContent: 'center',
                        },
                    ]}
                >
                    <Animated.View style={[styles.circleStack, circleTransform]}>
                        <View style={styles.ringWrap}>
                            <Svg
                                width={RING_SIZE + 20}
                                height={RING_SIZE + 20}
                                style={styles.arcSvg}
                            >
                                <Circle
                                    cx={arcCenter}
                                    cy={arcCenter}
                                    r={ARC_RADIUS}
                                    stroke="rgba(255, 255, 255, 0.16)"
                                    strokeWidth={RING_STROKE}
                                    fill="none"
                                />
                                <Circle
                                    cx={arcCenter}
                                    cy={arcCenter}
                                    r={ARC_RADIUS}
                                    stroke="rgba(48, 214, 255, 0.75)"
                                    strokeWidth={RING_STROKE}
                                    fill="none"
                                    strokeLinecap="round"
                                    strokeDasharray={`${remainingLen} ${ARC_CIRCUMFERENCE}`}
                                    transform={`rotate(-90 ${arcCenter} ${arcCenter})`}
                                />
                            </Svg>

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

                            {/* Таймер записи внутри кружка (как в Telegram) */}
                            {isRecording && (
                                <View style={styles.timerInside}>
                                    <PulsingDot />
                                    <Text style={styles.timerText}>{formatVideoTime(duration)}</Text>
                                </View>
                            )}
                        </View>

                            {/* Подсказки жестов: видны сразу, пока кружок не закреплён */}
                            {!isLocked && (
                                <View style={styles.hintsRow}>
                                    <Text
                                        style={[
                                            styles.hintText,
                                            drag?.cancelActive && styles.hintTextActive,
                                        ]}
                                    >
                                        {drag?.cancelActive ? 'Отпустите для отмены' : '‹ Отмена'}
                                    </Text>
                                    <Text style={styles.hintText}>
                                        {isRecording ? 'Отпустите для отправки' : 'Готовим камеру…'}
                                    </Text>
                                    {drag ? (
                                        <Animated.View
                                            style={[
                                                styles.lockHintWrap,
                                                {
                                                    opacity: drag.lockProgress.interpolate({
                                                        inputRange: [0, 1],
                                                        outputRange: [0.45, 1],
                                                    }),
                                                    transform: [{
                                                        translateY: drag.lockProgress.interpolate({
                                                            inputRange: [0, 1],
                                                            outputRange: [6, 0],
                                                        }),
                                                    }],
                                                },
                                            ]}
                                        >
                                            <Ionicons name="arrow-up" size={11} color="rgba(255, 255, 255, 0.8)" />
                                            <Ionicons name="lock-closed-outline" size={12} color="rgba(255, 255, 255, 0.8)" />
                                        </Animated.View>
                                    ) : (
                                        <Text style={styles.hintText}>↑ Закрепить</Text>
                                    )}
                                </View>
                            )}

                            {/* Закреплённая запись: завершить или отменить */}
                            {isRecording && isLocked && (
                                <Animated.View
                                    style={[
                                        styles.lockedRow,
                                        {
                                            opacity: controlsAnim,
                                            transform: [{
                                                translateY: controlsAnim.interpolate({
                                                    inputRange: [0, 1],
                                                    outputRange: [12, 0],
                                                }),
                                            }, {
                                                scale: lockedRowScale,
                                            }],
                                        },
                                    ]}
                                >
                                    <TouchableOpacity
                                        style={[styles.lockedBtn, styles.lockedBtnCancel]}
                                        onPress={cancelRecordingInternal}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons name="trash" size={24} color="#FFFFFF" />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.lockedBtn, styles.lockedBtnSend]}
                                        onPress={() => stopRecordingInternalRef.current()}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons name="checkmark" size={26} color="#FFFFFF" />
                                    </TouchableOpacity>
                                </Animated.View>
                            )}
                    </Animated.View>
                </Animated.View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    // Хост-оверлей на весь экран: позиционируется от родительского контейнера (InputFormation)
    overlayHost: {
        position: 'absolute',
        // Кружок записи всегда поверх остальных компонентов: заголовок чата (zIndex 10),
        // попапы сообщений (zIndex 999) и нативные вью (VideoView и т.п. на Android)
        zIndex: 1000,
        elevation: 1000,
    },
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
    },
    stack: {
        alignItems: 'center',
    },
    circleStack: {
        alignItems: 'center',
    },
    ringWrap: {
        width: RING_SIZE + 20,
        height: RING_SIZE + 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    arcSvg: {
        ...StyleSheet.absoluteFillObject,
    },
    ringOuter: {
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: RING_SIZE / 2,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        overflow: 'hidden',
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
    timerInside: {
        position: 'absolute',
        top: 24,
        left: 0,
        right: 0,
        alignItems: 'center',
        gap: 6,
    },
    recordingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(48, 214, 255, 0.75)',
    },
    timerText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
        fontVariant: ['tabular-nums'],
    },
    hintsRow: {
        marginTop: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 18,
    },
    hintText: {
        color: 'rgba(255, 255, 255, 0.55)',
        fontSize: 12,
        fontFamily: 'MyCustomFont',
    },
    hintTextActive: {
        color: 'rgba(255, 59, 48, 0.9)',
        fontWeight: '600',
    },
    lockHintWrap: {
        alignItems: 'center',
        gap: 1,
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
    lockedRow: {
        marginTop: 20,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 28,
    },
    lockedBtn: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    lockedBtnCancel: {
        backgroundColor: 'rgba(255, 59, 48, 0.22)',
    },
    lockedBtnSend: {
        backgroundColor: '#4ecdc4',
    },
});
