// InputFormation.tsx

import { FontAwesome, FontAwesome5, Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ScrollView as RNScrollView } from 'react-native';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Easing,
    Image,
    Keyboard,
    LayoutAnimation,
    PanResponder,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { ImageLibraryOptions, launchImageLibrary } from 'react-native-image-picker';
import { useDraftsStore } from '../../../store/useDraftsStore';
import EmojiPicker from '../modals/EmojiPicker';
import VoiceMessagePlayer from './PlaySound';
import VideoRingPlayer from './VideoRingPlayer';
import VideoRingRecorder from './VideoRingRecorder';
import VideoThumbPlayer from './VideoThumbPlayer';
import { uploadToFileStorage, issueTemporaryURL } from '@/api/fileStorage';

export type MediaKind = 'photo' | 'video';

export type Block = {
    // string — для текстовых/медиа блоков, string[] — для image-блока (общая галерея фото и видео)
    message: any;
    type: string;
    uri?: string;
    // Только для image-блока: параллельный message массив типов элементов.
    // У старых сообщений отсутствует — тогда все элементы считаются фото.
    media?: MediaKind[];
};

export type ReplyMessage = {
    id: string;
    sender_id: string;
    message: string;
    is_my: boolean;
    sender_name?: string;
};

export type EditMessageData = {
    id: string;
    blocks: Block[];
} | null;

/** Пустое поле ввода — один пустой текстовый блок */
const EMPTY_INPUT_BLOCKS: Block[] = [{ message: '', type: 'text' }];

/** Черновик пуст, если в нём нет ни текста, ни медиа */
const isEmptyDraft = (blocks: Block[]): boolean =>
    blocks.every((block) => {
        if (block.type === 'text') {
            return String(block.message ?? '').trim() === '';
        }
        // Медиа-блок с пустой галереей тоже считается пустым
        if (Array.isArray(block.message)) {
            return block.message.length === 0;
        }
        return false;
    });

/** Сохраняет черновик по ключю чата (пустой — удаляет его) */
const persistDraft = (key: string, blocks: Block[]) => {
    if (isEmptyDraft(blocks)) {
        useDraftsStore.getState().clearDraft(key);
    } else {
        useDraftsStore.getState().setDraft(key, blocks);
    }
};

/** Черновик чата в виде копии блоков для подстановки в инпут (или пустое поле) */
const draftToBlocks = (key?: string): Block[] => {
    if (!key) return EMPTY_INPUT_BLOCKS.map((block) => ({ ...block }));
    const draft = useDraftsStore.getState().drafts[key];
    return draft && !isEmptyDraft(draft)
        ? draft.map((block) => ({ ...block }))
        : EMPTY_INPUT_BLOCKS.map((block) => ({ ...block }));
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

// ---------- Живая волна записи голосового (как в Telegram) ----------
const WAVE_BARS = 34;                 // количество столбиков волны
const WAVE_BAR_W = 3;                 // ширина столбика
const WAVE_GAP = 2;                   // расстояние между столбиками
const WAVE_BAR_H = 16;                // максимальная высота столбика
const WAVE_MIN_SCALE = 0.16;          // минимальная высота (тишина)
// Диапазон metering в дБ: -55 дБ (тишина) → 0 дБ (пик)
const METERING_FLOOR = -55;
const METERING_SPAN = 45;

// Уровень 0..1 из metering (дБ), с ограничением снизу/сверху
const dBToLevel = (db: number): number =>
    Math.max(0, Math.min(1, (db - METERING_FLOOR) / METERING_SPAN));

type VoiceLevelSnapshot = { db: number | null; at: number };

/**
 * Живая волновая форма микрофона: статус-колбэк записи пишет metering в voiceLevelRef,
 * а компонент на тик (100 мс) сдвигает историю и анимирует столбики (нативный драйвер).
 * Столбики растут снизу вверх, новые значения появляются справа — как в Telegram.
 */
function VoiceWaveform({ levelRef }: { levelRef: { current: VoiceLevelSnapshot } }) {
    // Ленивая инициализация Animated.Value — создаём один раз
    const valuesRef = useRef<Animated.Value[] | null>(null);
    if (valuesRef.current === null) {
        valuesRef.current = Array.from({ length: WAVE_BARS }, () => new Animated.Value(0));
    }
    const historyRef = useRef<number[]>(new Array(WAVE_BARS).fill(0));
    const smoothRef = useRef(0);

    useEffect(() => {
        const tick = setInterval(() => {
            const snap = levelRef.current;
            const fresh = snap.db !== null && Date.now() - snap.at < 700;
            const level = fresh
                ? dBToLevel(snap.db as number)
                : 0.05 + Math.random() * 0.1; // метринг недоступен — тихое «дыхание»
            // Лёгкое сглаживание, чтобы волна не дёргалась
            smoothRef.current = smoothRef.current * 0.55 + level * 0.45;
            const hist = historyRef.current;
            hist.push(smoothRef.current);
            hist.shift();
            const values = valuesRef.current!;
            for (let i = 0; i < WAVE_BARS; i++) {
                Animated.timing(values[i], {
                    toValue: hist[i],
                    duration: 110,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }).start();
            }
        }, 100);
        return () => clearInterval(tick);
    }, [levelRef]);

    return (
        <View style={styles.waveRow} pointerEvents="none">
            {valuesRef.current!.map((v, i) => (
                <View key={i} style={styles.waveBarSlot}>
                    <Animated.View
                        style={[
                            styles.waveBar,
                            {
                                // scaleY растёт от центра, поэтому компенсируем translateY,
                                // чтобы столбик рос снизу вверх (как в Telegram)
                                transform: [
                                    {
                                        scaleY: v.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [WAVE_MIN_SCALE, 1],
                                        }),
                                    },
                                    {
                                        translateY: v.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [(WAVE_BAR_H * (1 - WAVE_MIN_SCALE)) / 2, 0],
                                        }),
                                    },
                                ],
                            },
                        ]}
                    />
                </View>
            ))}
        </View>
    );
}

// Свайп-раскрытие ввода: пороги жеста (дистанции в px, скорость в px/ms)
const SWIPE_ACTIVATE_OFFSET = 14; // минимальный вертикальный сдвиг для захвата жеста
const SWIPE_TOGGLE_OFFSET = 48;   // дистанция свайпа для переключения режима

interface InputFormationProps {
    onSend: (blocks: Block[]) => void;
    onEditMessage?: (messageId: string, blocks: Block[]) => void;
    replyMessage?: ReplyMessage | null;
    replyRoleColor?: string | null;
    permissionsToChat: string | null
    onCancelReply: () => void;
    onJoinChat?: () => void;
    editMessageData?: EditMessageData;
    onCancelEdit?: () => void;
    /** Высота шапки чата (для позиционирования оверлея записи кружка) */
    headerHeight?: number;
    /**
     * Ключ черновика (тип + id чата). Пока он задан, набранный текст
     * сохраняется и восстанавливается при выходе/входе в чат.
     */
    draftKey?: string;
    startTyping: () => void;
    stopTyping: () => void;
}

export const InputFormation = React.memo(({ 
    onSend,
    onEditMessage,
    replyMessage,
    permissionsToChat,
    replyRoleColor,
    onCancelReply,
    onJoinChat,
    editMessageData,
    onCancelEdit,
    headerHeight,
    draftKey,
    startTyping,
    stopTyping
}: InputFormationProps) => {
    const [value, setValue] = useState<Block[]>([{ message: '', type: 'text' }]);
    // Актуальные блоки ввода для обработчиков, «замороженных» в PanResponder
    const valueRef = useRef<Block[]>(value);
    valueRef.current = value;

    // ---------- Черновики ----------
    // Черновик переживает выход из чата: текст сохраняется по ключу чата
    // (draftKey) в AsyncStorage и восстанавливается при следующем открытии.
    const draftLoadedRef = useRef(false);
    // Зеркало editMessageData для эффектов, где оно не в зависимостях
    const editMessageDataRef = useRef(editMessageData);
    editMessageDataRef.current = editMessageData;
    const prevDraftKeyRef = useRef<string | undefined>(draftKey);

    useEffect(() => {
        if (!draftKey) return;

        let cancelled = false;
        const prevKey = prevDraftKeyRef.current;
        prevDraftKeyRef.current = draftKey;
        const isKeyChange = prevKey !== undefined && prevKey !== draftKey;

        // ChatView при переходе в другой чат не перемонтируется (меняются только
        // props), поэтому текст предыдущего чата сохраняем в его черновик вручную.
        if (isKeyChange && !editMessageDataRef.current && prevKey) {
            persistDraft(prevKey, valueRef.current);
        }

        draftLoadedRef.current = false;
        // Значение на момент старта загрузки: если пользователь успел напечатать
        // (или начал редактировать сообщение) — черновик поверх него не подставляем.
        const valueAtLoadStart = valueRef.current;

        (async () => {
            try {
                await useDraftsStore.getState().ensureHydrated();
            } finally {
                if (cancelled) return;

                if (valueRef.current !== valueAtLoadStart) {
                    // Поле уже изменено — сохраняем введённое и не затираем его
                    draftLoadedRef.current = true;
                    if (!editMessageDataRef.current) {
                        persistDraft(draftKey, valueRef.current);
                    }
                    return;
                }

                const draft = useDraftsStore.getState().drafts[draftKey];
                if (draft && !isEmptyDraft(draft)) {
                    setValue(draft.map((block) => ({ ...block })));
                } else if (isKeyChange) {
                    // В новом чате черновика нет — убираем текст старого чата
                    setValue(EMPTY_INPUT_BLOCKS.map((block) => ({ ...block })));
                }
                draftLoadedRef.current = true;
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [draftKey]);

    // Сохраняем черновик при каждой правке ввода. В режиме редактирования
    // сообщения поле содержит не черновик, поэтому не трогаем сохранённое.
    useEffect(() => {
        if (!draftKey || !draftLoadedRef.current || editMessageData) return;
        persistDraft(draftKey, value);
    }, [value, draftKey, editMessageData]);

    const [isFocused, setIsFocused] = useState<boolean>(false);
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [isOverflowing, setIsOverflowing] = useState<boolean>(false);
    const [isPickingMedia, setIsPickingMedia] = useState<boolean>(false);
    const MAX_ATTACHED_MEDIA = 10;
    
    const [isVoiceRecording, setIsVoiceRecording] = useState<boolean>(false);
    const [voiceRecordingDuration, setVoiceRecordingDuration] = useState<number>(0);
    const [isVoiceLoading, setIsVoiceLoading] = useState<boolean>(false);
    const [isVoiceLocked, setIsVoiceLocked] = useState<boolean>(false);
    const [isVoiceCancelCandidate, setIsVoiceCancelCandidate] = useState<boolean>(false);
    // Палец нажал на микрофон: панель записи показывается МГНОВЕННО, до инициализации аудио
    const [isVoicePressed, setIsVoicePressed] = useState<boolean>(false);
    const [isVideoCancelCandidate, setIsVideoCancelCandidate] = useState<boolean>(false);
    
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Анимации панели записи голосового (как в Telegram)
    const voiceBarAnim = useRef(new Animated.Value(0)).current;       // появление панели
    const voiceBarX = useRef(new Animated.Value(0)).current;          // панель следует за пальцем влево
    const voiceTrashProgress = useRef(new Animated.Value(0)).current; // 0..1 сила жеста отмены
    const voiceLockHint = useRef(new Animated.Value(0)).current;      // 0..1 сила жеста закрепления

    // Живая волна записи: статус-колбэк пишет сюда metering (дБ) и время последнего апдейта
    const voiceLevelRef = useRef<VoiceLevelSnapshot>({ db: null, at: 0 });
    // Пружины закреплённого режима: кнопки действий и плавающий замок над панелью
    const lockedActionsScale = useRef(new Animated.Value(0.4)).current;
    const lockFloatBounce = useRef(new Animated.Value(1)).current;

    // Жестовые значения кружочка: кружок следует за пальцем, корзина/замок подсвечиваются
    const circleDrag = useRef({
        translateX: new Animated.Value(0),
        cancelProgress: new Animated.Value(0),
        lockProgress: new Animated.Value(0),
    }).current;
    
    const voiceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const voiceRecordingRef = useRef<Audio.Recording | null>(null);
    const voiceDurationRef = useRef<number>(0);
    const isVoiceLockedRef = useRef<boolean>(false);
    isVoiceLockedRef.current = isVoiceLocked;
    // Палец отпущен до того, как запись успела начаться (например, ждали разрешения)
    const voicePendingStopRef = useRef<boolean>(false);

    // Актуальные флаги ввода для обработчиков, «замороженных» в PanResponder (свайп-раскрытие)
    const isExpandedRef = useRef<boolean>(false);
    isExpandedRef.current = isExpanded;
    const isOverflowingRef = useRef<boolean>(false);
    isOverflowingRef.current = isOverflowing;
    // Позиция скролла внутреннего ScrollView: свайп вниз сворачивает только у верхней кромки
    const contentScrollYRef = useRef<number>(0);
    // Жест уже переключил режим — защита от повторных срабатываний в рамках одного свайпа
    const swipeConsumedRef = useRef<boolean>(false);
    const inputScrollRef = useRef<RNScrollView>(null);

    const [showRingRecorder, setShowRingRecorder] = useState<boolean>(false);
    const [isHoldingVideoRecord, setIsHoldingVideoRecord] = useState<boolean>(false);
    const [isVideoLocked, setIsVideoLocked] = useState<boolean>(false);
    const [discardVideo, setDiscardVideo] = useState<boolean>(false);

    // Позиция корневого контейнера в окне: оверлей записи кружка рендерится обычным View
    // вместо Modal, т.к. Modal закрывает клавиатуру при открытии
    const rootContainerRef = useRef<View>(null);
    const [recorderHostOffset, setRecorderHostOffset] = useState({ x: 0, y: 0 });

    const measureRecorderHost = useCallback(() => {
        rootContainerRef.current?.measureInWindow((x, y) => {
            setRecorderHostOffset((prev) => (prev.x === x && prev.y === y ? prev : { x, y }));
        });
    }, []);

    useEffect(() => {
        if (showRingRecorder) {
            measureRecorderHost();
        }
    }, [showRingRecorder, measureRecorderHost]);

    const inputsRef = useRef<{ [key: number]: TextInput | null }>({});
    // Полная позиция курсора по каждому текстовому блоку (start и end)
    const selectionsRef = useRef<{ [key: number]: { start: number; end: number } }>({});
    // Индекс текстового блока, в котором сейчас (или был в последний раз) курсор —
    // сюда вставляется эмодзи из пикера
    const focusedBlockIndexRef = useRef<number>(-1);
    // Отложенная установка курсора после вставки эмодзи (применяется после рендера)
    const pendingSelectionRef = useRef<{ index: number; position: number } | null>(null);
    const animatedValue = useRef(new Animated.Value(0)).current;

    const [showPicker, setShowPicker] = useState<boolean>(false)
    const [keyboardHeight, setKeyboardHeight] = useState<number>(0);

    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingRef = useRef(false);

    const emitTypingStart = useCallback(() => {
        if (isTypingRef.current) return;
        isTypingRef.current = true;
        startTyping();
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            isTypingRef.current = false;
            stopTyping();
        }, 3000);
    }, [startTyping, stopTyping]);

    const emitTypingStop = useCallback(() => {
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }
        if (isTypingRef.current) {
            isTypingRef.current = false;
            stopTyping();
        }
    }, [stopTyping]);

    // Загружаем данные для редактирования
    useEffect(() => {
        if (editMessageData) {
            const blocks = editMessageData.blocks;
            // Проверяем, есть ли текстовые блоки и добавляем пустой в конце если нужно
            let hasTextBlock = blocks.some(block => block.type === 'text');
            let blocksToSet = [...blocks];
            
            // Если последний блок не текстовый или нет текстовых блоков, добавляем пустой текстовый
            const lastBlock = blocksToSet[blocksToSet.length - 1];
            if (!hasTextBlock || (lastBlock && lastBlock.type !== 'text')) {
                blocksToSet.push({ message: '', type: 'text' });
            }
            
            setValue(blocksToSet);
            
            // Фокусируемся на последнем текстовом блоке
            setTimeout(() => {
                let lastTextIndex = -1;
                for (let i = 0; i < blocksToSet.length; i++) {
                    if (blocksToSet[i].type === 'text') {
                        lastTextIndex = i;
                    }
                }
                if (lastTextIndex >= 0) {
                    inputsRef.current[lastTextIndex]?.focus();
                }
            }, 100);
        }
    }, [editMessageData]);

    // Флаг: следующий keyboardDidShow вызван программным focus() после вставки
    // эмодзи — в этом случае пикер закрывать нельзя (иначе вставить можно
    // только один смайлик: focus -> клавиатура -> пикер закрывается)
    const suppressKeyboardCloseRef = useRef(false);

    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            'keyboardDidShow',
            (e) => {
                setKeyboardHeight(e.endCoordinates.height);
                if (showPicker) {
                    if (suppressKeyboardCloseRef.current) {
                        // Клавиатура поднялась из-за программного фокуса после вставки
                        // эмодзи: пикер не закрываем, а клавиатуру прячем обратно
                        suppressKeyboardCloseRef.current = false;
                        setTimeout(() => Keyboard.dismiss(), 60);
                    } else {
                        setShowPicker(false);
                    }
                }
                // Панель ввода поднимается вместе с клавиатурой, но onLayout корневого
                // контейнера при этом не срабатывает — перемеряем позицию вручную,
                // чтобы оверлей записи кружка не уезжал за пределы экрана
                setTimeout(measureRecorderHost, 250);
            }
        );
        const keyboardDidHideListener = Keyboard.addListener(
            'keyboardDidHide',
            () => {
                setKeyboardHeight(0);
                setTimeout(measureRecorderHost, 250);
            }
        );

        return () => {
            keyboardDidShowListener.remove();
            keyboardDidHideListener.remove();
        };
    }, [showPicker, measureRecorderHost]);

    // Если пикер закрылся раньше, чем пришёл keyboardDidShow — подавление не нужно
    useEffect(() => {
        if (!showPicker) {
            suppressKeyboardCloseRef.current = false;
        }
    }, [showPicker]);

    const startPulseAnimation = useCallback(() => {
        // Мягкий пульс красной кнопки, как в Telegram
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, {
                    toValue: 1.12,
                    duration: 600,
                    useNativeDriver: true,
                }),
                Animated.timing(pulseAnim, {
                    toValue: 1,
                    duration: 600,
                    useNativeDriver: true,
                }),
            ])
        ).start();
    }, [pulseAnim]);

    const stopPulseAnimation = useCallback(() => {
        pulseAnim.stopAnimation();
        pulseAnim.setValue(1);
    }, [pulseAnim]);

    // Панель записи плавно уезжает: при отмене — влево за пальцем, при отправке — исчезает
    const dismissVoiceBar = (mode: 'cancel' | 'fade', after: () => void) => {
        Animated.parallel([
            Animated.timing(voiceBarAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
            Animated.timing(voiceBarX, {
                toValue: mode === 'cancel' ? -280 : 0,
                duration: 180,
                useNativeDriver: true,
            }),
        ]).start(({ finished }) => {
            if (finished) after();
        });
    };

    // Появление панели записи сразу при нажатии (как в Telegram), fade + slide-up
    useEffect(() => {
        if (isVoicePressed) {
            voiceBarX.setValue(0);
            voiceTrashProgress.setValue(0);
            voiceLockHint.setValue(0);
            Animated.timing(voiceBarAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }).start();
            startPulseAnimation();
        } else {
            Animated.timing(voiceBarAnim, {
                toValue: 0,
                duration: 140,
                useNativeDriver: true,
            }).start();
            stopPulseAnimation();
        }
    }, [isVoicePressed, voiceBarAnim, voiceBarX, voiceTrashProgress, voiceLockHint, startPulseAnimation, stopPulseAnimation]);

    // Статус-колбэк записи: только пишет metering в ref (без ре-рендеров),
    // волна читает его на своём тике
    const handleVoiceRecordingStatus = useCallback((status: Audio.RecordingStatus) => {
        if (typeof status.metering === 'number' && Number.isFinite(status.metering)) {
            voiceLevelRef.current = { db: status.metering, at: Date.now() };
        }
    }, []);

    // Пружинное появление кнопок закреплённого режима (корзина/замок/отправка)
    useEffect(() => {
        if (isVoiceLocked) {
            lockedActionsScale.setValue(0.4);
            Animated.spring(lockedActionsScale, {
                toValue: 1,
                speed: 20,
                bounciness: 7,
                useNativeDriver: true,
            }).start();
        }
    }, [isVoiceLocked, lockedActionsScale]);

    // Плавающий замок: стрелка превращается в замок с упругим отскоком (как в Telegram)
    useEffect(() => {
        if (isVoiceLocked) {
            lockFloatBounce.setValue(1.45);
            Animated.spring(lockFloatBounce, {
                toValue: 1,
                speed: 18,
                bounciness: 9,
                useNativeDriver: true,
            }).start();
        }
    }, [isVoiceLocked, lockFloatBounce]);

    const startVoiceRecording = async () => {
        if (voiceRecordingRef.current) return;
        
        try {
            setIsVoiceLoading(true);
            
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Microphone access is needed to record voice messages.');
                setIsVoiceLoading(false);
                setIsVoicePressed(false);
                return;
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false,
            });

            // Пока ждали разрешение, палец уже отпустили — запись не начинаем
            if (voicePendingStopRef.current) {
                voicePendingStopRef.current = false;
                setIsVoiceLoading(false);
                setIsVoicePressed(false);
                return;
            }

            // Живая волна записи (как в Telegram): включаем метринг и статус-колбэк
            voiceLevelRef.current = { db: null, at: 0 };
            const recordingOptions: Audio.RecordingOptions = {
                ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
                isMeteringEnabled: true,
            };
            const { recording } = await Audio.Recording.createAsync(
                recordingOptions,
                handleVoiceRecordingStatus,
                100,
            );

            voiceRecordingRef.current = recording;
            voiceDurationRef.current = 0;
            setIsVoiceRecording(true);
            setVoiceRecordingDuration(0);
            setIsVoiceLoading(false);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

            voiceTimerRef.current = setInterval(() => {
                voiceDurationRef.current += 1;
                const next = voiceDurationRef.current;
                setVoiceRecordingDuration(next);
                if (next >= 60) {
                    stopVoiceRecording();
                }
            }, 1000);

        } catch (error) {
            console.error('Error starting voice recording:', error);
            Alert.alert('Error', 'Failed to start voice recording.');
            setIsVoiceLoading(false);
            stopPulseAnimation();
            setIsVoiceRecording(false);
        }
    };

    const addVoiceBlockToInput = (uri: string) => {
        const currentValue = valueRef.current;
        let lastTextIndex = -1;
        for (let i = 0; i < currentValue.length; i++) {
            if (currentValue[i].type === 'text') {
                lastTextIndex = i;
            }
        }        

        const insertIndex = lastTextIndex >= 0 ? lastTextIndex + 1 : currentValue.length;
        
        const voiceBlock: Block = {
            message: uri,
            type: 'voice',
            uri: uri
        };
        
        const newValue = [...currentValue];
        newValue.splice(insertIndex, 0, voiceBlock);
        setValue(newValue);
        
        setTimeout(() => {
            const nextTextIndex = newValue.findIndex((block, idx) => idx > insertIndex && block.type === 'text');
            if (nextTextIndex === -1) {
                const newTextBlock: Block = { message: '', type: 'text' };
                const finalValue = [...newValue];
                finalValue.splice(insertIndex + 1, 0, newTextBlock);
                setValue(finalValue);
                setTimeout(() => {
                    inputsRef.current[insertIndex + 1]?.focus();
                }, 100);
            } else {
                inputsRef.current[nextTextIndex]?.focus();
            }
        }, 100);
    };

    const addVideoBlockToInput = (uri: string) => {
        const currentValue = valueRef.current;
        let lastTextIndex = -1;
        for (let i = 0; i < currentValue.length; i++) {
            if (currentValue[i].type === 'text') {
                lastTextIndex = i;
            }
        }
        
        const insertIndex = lastTextIndex >= 0 ? lastTextIndex + 1 : currentValue.length;
        
        const videoBlock: Block = {
            message: uri,
            type: 'ring',
            uri: uri
        };
        
        const newValue = [...currentValue];
        newValue.splice(insertIndex, 0, videoBlock);
        setValue(newValue);
        
        setTimeout(() => {
            const nextTextIndex = newValue.findIndex((block, idx) => idx > insertIndex && block.type === 'text');
            if (nextTextIndex === -1) {
                const newTextBlock: Block = { message: '', type: 'text' };
                const finalValue = [...newValue];
                finalValue.splice(insertIndex + 1, 0, newTextBlock);
                setValue(finalValue);
                setTimeout(() => {
                    inputsRef.current[insertIndex + 1]?.focus();
                }, 100);
            } else {
                inputsRef.current[nextTextIndex]?.focus();
            }
        }, 100);
    };

    const stopVoiceRecording = async () => {
        emitTypingStop();
        const recording = voiceRecordingRef.current;
        const recordedDuration = voiceDurationRef.current;
        const wasLocked = isVoiceLockedRef.current;

        setIsVoicePressed(false);
        stopPulseAnimation();
        setIsVoiceRecording(false);
        setIsVoiceLocked(false);

        if (voiceTimerRef.current) {
            clearInterval(voiceTimerRef.current);
            voiceTimerRef.current = null;
        }
        voiceRecordingRef.current = null;

        if (!recording) {
            return;
        }

        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            
            if (uri && recordedDuration > 0.5) {
            // Upload to file storage with voice-and-rings category (private bucket)
            const uploaded = await uploadToFileStorage([{ uri, name: "voice_message", type: "audio/mpeg" }], "voice-and-rings");
            const fileResult = uploaded.files[0];
            
            // Generate temporary URL for private bucket file
            if (fileResult?.url) {
                    const tempRes = await issueTemporaryURL([fileResult.url]);
                    const tempUrl = tempRes?.result?.temporaryUrl ?? fileResult.url;
                    
                    // Cache the temporary URL on device
                    voiceAndRingsStorage.set("last_url", tempUrl);
                    
                    if (tempUrl) {
                        addVoiceBlockToInput(tempUrl);
                    } else {
                        addVoiceBlockToInput(uri);
                    }
                } else {
                    addVoiceBlockToInput(uri);
                }
            } else if (recordedDuration <= 0.5 && !wasLocked) {
                Alert.alert('Запись слишком короткая', 'Удерживайте кнопку микрофона, чтобы записать голосовое.');
            }
            
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });

        } catch (error) {
            console.error('Error stopping voice recording:', error);
            stopPulseAnimation();
        } finally {
            setIsVoiceRecording(false);
            setIsVoiceLocked(false);
        }
    };

    // Отмена записи: останавливаем и выбрасываем результат
    const cancelVoiceRecording = async () => {
        const recording = voiceRecordingRef.current;
        voiceRecordingRef.current = null;
        voiceDurationRef.current = 0;
        setVoiceRecordingDuration(0);

        setIsVoicePressed(false);
        stopPulseAnimation();
        setIsVoiceRecording(false);
        setIsVoiceLocked(false);

        if (voiceTimerRef.current) {
            clearInterval(voiceTimerRef.current);
            voiceTimerRef.current = null;
        }

        if (recording) {
            try {
                await recording.stopAndUnloadAsync();
            } catch {
                // ignore
            }
        }

        try {
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
                playsInSilentModeIOS: true,
                staysActiveInBackground: false,
            });
        } catch {
            // ignore
        }
    };

    const removeVoiceBlock = (index: number) => {
        const updatedBlocks = value.filter((_, i) => i !== index);
        setValue(updatedBlocks);
    };

    // Формат таймера как в Telegram: 0:05
    const formatVoiceTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    // ---------- Запись голосового: механика как в Telegram ----------
    // Нажал → запись идёт, пока держишь. Палец влево → отмена.
    // Палец вверх (замок) → запись закрепляется и продолжается без удержания.
    type HoldGestureState = {
        startX: number;
        startY: number;
        cancelled: boolean;
        locked: boolean;
    };

    const voiceGestureRef = useRef<HoldGestureState | null>(null);

    const voicePanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: (evt) => {
                // Закреплённая запись: тап по кнопке = завершить и отправить (как «стоп» в Telegram)
                if (voiceRecordingRef.current && isVoiceLockedRef.current) {
                    dismissVoiceBar('fade', () => stopVoiceRecording());
                    return;
                }
                if (voiceRecordingRef.current) return;
                voiceGestureRef.current = {
                    startX: evt.nativeEvent.pageX,
                    startY: evt.nativeEvent.pageY,
                    cancelled: false,
                    locked: false,
                };
                voiceBarX.setValue(0);
                voiceTrashProgress.setValue(0);
                voiceLockHint.setValue(0);
                // Панель записи появляется мгновенно, не дожидаясь инициализации микрофона
                setIsVoicePressed(true);
                startVoiceRecording();
            },
            onPanResponderMove: (evt) => {
                const g = voiceGestureRef.current;
                if (!g) return;
                const dx = evt.nativeEvent.pageX - g.startX;
                const dy = evt.nativeEvent.pageY - g.startY;
                if (g.locked) {
                    // Запись закреплена: замок остаётся активным
                    voiceLockHint.setValue(1);
                    return;
                }
                // Панель плавно следует за пальцем влево (демпфинг, как в Telegram)
                voiceBarX.setValue(Math.max(-120, Math.min(0, dx * 0.45)));
                voiceTrashProgress.setValue(Math.max(0, Math.min(1, -dx / 70)));
                voiceLockHint.setValue(Math.max(0, Math.min(1, -dy / 70)));
                // Палец влево — кандидат на отмену
                const cancel = dx < -70 && Math.abs(dy) < 70;
                if (cancel !== g.cancelled) {
                    g.cancelled = cancel;
                    setIsVoiceCancelCandidate(cancel);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                // Палец вверх — закрепить запись (hands-free)
                const lock = !cancel && dy < -70 && dx > -50;
                if (lock && !g.locked) {
                    g.locked = true;
                    setIsVoiceLocked(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    // Панель возвращается на место, корзина прячется
                    voiceTrashProgress.setValue(0);
                    setIsVoiceCancelCandidate(false);
                    Animated.spring(voiceBarX, {
                        toValue: 0,
                        useNativeDriver: true,
                        bounciness: 6,
                        speed: 18,
                    }).start();
                }
            },
            onPanResponderRelease: () => {
                const g = voiceGestureRef.current;
                voiceGestureRef.current = null;
                setIsVoiceCancelCandidate(false);
                if (!g) return;
                if (g.locked) {
                    // Запись закреплена: продолжается без удержания пальца
                    return;
                }
                if (g.cancelled) {
                    // Отмена: панель уезжает влево, запись выбрасывается
                    dismissVoiceBar('cancel', () => {
                        setIsVoicePressed(false);
                        cancelVoiceRecording();
                    });
                } else if (voiceRecordingRef.current) {
                    // Отпустили — отправляем
                    dismissVoiceBar('fade', () => {
                        setIsVoicePressed(false);
                        stopVoiceRecording();
                    });
                } else {
                    // Запись ещё не началась (ждём разрешение) — отменяем после старта
                    voicePendingStopRef.current = true;
                    setIsVoicePressed(false);
                }
            },
            onPanResponderTerminate: () => {
                const g = voiceGestureRef.current;
                voiceGestureRef.current = null;
                setIsVoiceCancelCandidate(false);
                if (!g || g.locked) return;
                if (g.cancelled) {
                    dismissVoiceBar('cancel', () => {
                        setIsVoicePressed(false);
                        cancelVoiceRecording();
                    });
                } else if (voiceRecordingRef.current) {
                    dismissVoiceBar('fade', () => {
                        setIsVoicePressed(false);
                        stopVoiceRecording();
                    });
                } else {
                    voicePendingStopRef.current = true;
                    setIsVoicePressed(false);
                }
            },
        })
    ).current;

    // ---------- Запись кружочка ----------
    // Нажал → оверлей камеры + запись. Отпустил → отправка.
    // Палец влево → отмена. Палец вверх → закрепление (✓/✕ в оверлее).
    const videoGestureRef = useRef<HoldGestureState | null>(null);

    const videoPanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: (evt) => {
                videoGestureRef.current = {
                    startX: evt.nativeEvent.pageX,
                    startY: evt.nativeEvent.pageY,
                    cancelled: false,
                    locked: false,
                };
                // Свежий замер позиции контейнера: при открытой клавиатуре панель ввода
                // поднята, а onLayout корневого контейнера этого не отслеживает —
                // без перемера оверлей кружка уезжает за пределы экрана
                measureRecorderHost();
                // Сброс жестовых анимаций кружка
                circleDrag.translateX.setValue(0);
                circleDrag.cancelProgress.setValue(0);
                circleDrag.lockProgress.setValue(0);
                setIsVideoCancelCandidate(false);
                setShowRingRecorder(true);
                setIsHoldingVideoRecord(true);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            },
            onPanResponderMove: (evt) => {
                const g = videoGestureRef.current;
                if (!g) return;
                const dx = evt.nativeEvent.pageX - g.startX;
                const dy = evt.nativeEvent.pageY - g.startY;
                if (g.locked) {
                    // Запись закреплена: замок остаётся активным
                    circleDrag.lockProgress.setValue(1);
                    return;
                }
                // Кружок плавно следует за пальцем влево (демпфинг, как в Telegram)
                circleDrag.translateX.setValue(Math.max(-140, Math.min(0, dx * 0.45)));
                circleDrag.cancelProgress.setValue(Math.max(0, Math.min(1, -dx / 70)));
                circleDrag.lockProgress.setValue(Math.max(0, Math.min(1, -dy / 70)));
                const cancel = dx < -70 && Math.abs(dy) < 70;
                if (cancel !== g.cancelled) {
                    g.cancelled = cancel;
                    setIsVideoCancelCandidate(cancel);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                const lock = !cancel && dy < -70 && dx > -50;
                if (lock && !g.locked) {
                    g.locked = true;
                    setIsVideoLocked(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    // Кружок возвращается в центр, корзина прячется
                    circleDrag.cancelProgress.setValue(0);
                    setIsVideoCancelCandidate(false);
                    Animated.spring(circleDrag.translateX, {
                        toValue: 0,
                        useNativeDriver: true,
                        bounciness: 6,
                        speed: 18,
                    }).start();
                }
            },
            onPanResponderRelease: () => {
                const g = videoGestureRef.current;
                videoGestureRef.current = null;
                setIsVideoCancelCandidate(false);
                if (!g) return;
                if (g.locked) {
                    // Запись закреплена: продолжается, ✓/✕ в оверлее
                    return;
                }
                if (g.cancelled) {
                    // Отменяем: рекордер остановит и выбросит запись
                    setDiscardVideo(true);
                } else {
                    setIsHoldingVideoRecord(false);
                }
            },
            onPanResponderTerminate: () => {
                const g = videoGestureRef.current;
                videoGestureRef.current = null;
                setIsVideoCancelCandidate(false);
                if (!g || g.locked) return;
                if (g.cancelled) {
                    setDiscardVideo(true);
                } else {
                    setIsHoldingVideoRecord(false);
                }
            },
        })
    ).current;

    const handleVideoRecorded = (uri: string, duration: number) => {
        console.log('🎥 Video recorded:', { uri, duration });
        emitTypingStop();

        setShowRingRecorder(false);
        setIsHoldingVideoRecord(false);
        setIsVideoLocked(false);
        setDiscardVideo(false);

        if (!uri || duration < 0.3) {
            // Слишком короткая запись — не добавляем в сообщение
            console.log('❌ Video too short, discarded');
            return;
        }

        addVideoBlockToInput(uri);
    };

    const handleVideoRecorderDismiss = () => {
        setShowRingRecorder(false);
        setIsHoldingVideoRecord(false);
        setIsVideoLocked(false);
        setDiscardVideo(false);
    };

    // Закреплённая запись голосового: завершить и отправить (с анимацией выхода панели)
    const finishLockedVoiceRecording = () => {
        dismissVoiceBar('fade', () => stopVoiceRecording());
    };

    // Закреплённая запись голосового: отменить (панель уезжает влево)
    const cancelLockedVoiceRecording = () => {
        dismissVoiceBar('cancel', () => cancelVoiceRecording());
    };

    const selectMedia = async () => {
        if (isPickingMedia) return;

        try {
            setIsPickingMedia(true);
            const options: ImageLibraryOptions = {
                // Общий пул: фото и видео выбираются вместе, без разделения
                mediaType: 'mixed',
                quality: 0.8,
                selectionLimit: MAX_ATTACHED_MEDIA,
                includeBase64: false,
            };
            const response = await launchImageLibrary(options);

            if (response.didCancel) return;

            if (response.errorCode) {
                console.log('🖼 ImagePicker error:', response.errorCode, response.errorMessage);
                Alert.alert('Error', response.errorMessage || 'Не удалось открыть галерею');
                return;
            }

            const picked = (response.assets || [])
                .map(asset => ({
                    uri: asset.uri as string,
                    kind: (asset.type?.startsWith('video') || (asset.duration ?? 0) > 0)
                        ? 'video' as MediaKind
                        : 'photo' as MediaKind,
                }))
                .filter(item => !!item.uri);

            if (picked.length === 0) return;

            addMediaToPool(picked);
        } catch (error) {
            console.error('🖼 ImagePicker exception:', error);
            Alert.alert('Error', 'Не удалось открыть галерею');
        } finally {
            setIsPickingMedia(false);
        }
    };

    // Добавляет выбранные файлы в общий медиа-пул: если в поле ввода уже есть
    // image-блок (галерея) — дописывает в него, иначе создаёт новый блок.
    const addMediaToPool = (picked: { uri: string; kind: MediaKind }[]) => {
        const currentValue = valueRef.current;
        const existingIndex = currentValue.findIndex(
            block => block.type === 'image' && Array.isArray(block.message)
        );

        if (existingIndex === -1) {
            addImageBlockToInput(picked);
            return;
        }

        const existingBlock = currentValue[existingIndex];
        const existingUris = existingBlock.message as string[];
        // У старых блоков media может не быть — считаем все элементы фото
        const existingMedia: MediaKind[] =
            existingBlock.media ?? existingUris.map(() => 'photo');

        const freeSlots = MAX_ATTACHED_MEDIA - existingUris.length;
        if (freeSlots <= 0) {
            Alert.alert(
                'Лимит',
                `В одном сообщении может быть не более ${MAX_ATTACHED_MEDIA} фото/видео`
            );
            return;
        }

        const accepted = picked.slice(0, freeSlots);
        if (accepted.length < picked.length) {
            Alert.alert(
                'Лимит',
                `Добавлено ${accepted.length} из ${picked.length}: не более ${MAX_ATTACHED_MEDIA} файлов на сообщение`
            );
        }

        const newValue = [...currentValue];
        newValue[existingIndex] = {
            ...existingBlock,
            message: [...existingUris, ...accepted.map(item => item.uri)],
            media: [...existingMedia, ...accepted.map(item => item.kind)],
        };
        setValue(newValue);
    };

    const addImageBlockToInput = (picked: { uri: string; kind: MediaKind }[]) => {
        let lastTextIndex = -1;
        for (let i = 0; i < value.length; i++) {
            if (value[i].type === 'text') {
                lastTextIndex = i;
            }
        }

        const insertIndex = lastTextIndex >= 0 ? lastTextIndex + 1 : value.length;

        const imageBlock: Block = {
            message: picked.map(item => item.uri),
            type: 'image',
            media: picked.map(item => item.kind),
            uri: picked[0].uri
        };

        const newValue = [...value];
        newValue.splice(insertIndex, 0, imageBlock);
        setValue(newValue);

        setTimeout(() => {
            const nextTextIndex = newValue.findIndex((block, idx) => idx > insertIndex && block.type === 'text');
            if (nextTextIndex === -1) {
                const newTextBlock: Block = { message: '', type: 'text' };
                const finalValue = [...newValue];
                finalValue.splice(insertIndex + 1, 0, newTextBlock);
                setValue(finalValue);
                setTimeout(() => {
                    inputsRef.current[insertIndex + 1]?.focus();
                }, 100);
            } else {
                inputsRef.current[nextTextIndex]?.focus();
            }
        }, 100);
    };

    // Удаляет один элемент из image-блока, а если он больше не остался — весь блок
    const removeImageFromBlock = (blockIndex: number, imageIndex: number) => {
        setValue(prev => {
            const updated = prev
                .map((block, i) => {
                    if (i !== blockIndex || !Array.isArray(block.message)) return block;
                    const remaining = (block.message as string[]).filter((_, j) => j !== imageIndex);
                    const remainingMedia = (block.media ?? (block.message as string[]).map(() => 'photo' as MediaKind))
                        .filter((_, j) => j !== imageIndex);
                    return remaining.length > 0
                        ? { ...block, message: remaining, media: remainingMedia }
                        : null;
                })
                .filter(Boolean) as Block[];
            return updated.length > 0 ? updated : [{ message: '', type: 'text' }];
        });
    };

    useEffect(() => {
        Animated.timing(animatedValue, { toValue: replyMessage ? 1 : 0, duration: 200, useNativeDriver: true }).start();
    }, [replyMessage, animatedValue]);

    useEffect(() => {
        return () => {
            if (voiceRecordingRef.current) {
                voiceRecordingRef.current.stopAndUnloadAsync().catch(() => {});
            }
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            if (isTypingRef.current) stopTyping();
            if (voiceTimerRef.current) {
                clearInterval(voiceTimerRef.current);
            }
            stopPulseAnimation();
        };
    }, []);

    const removeVideoBlock = (index: number) => {
        const updatedBlocks = value.filter((_, i) => i !== index);
        setValue(updatedBlocks);
    };

    const checkOverflow = useCallback((contentWidth: number, contentHeight: number) => {
        const overflow = contentHeight > 110;
        if (overflow !== isOverflowing) {
            setIsOverflowing(overflow);
        }
        if (!overflow && isExpanded) {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setIsExpanded(false);
        }
    }, [isExpanded, isOverflowing]);

    // Раскрыть/свернуть полный ввод (с той же анимацией, что у тапа по «палочке»)
    const toggleExpanded = useCallback((next: boolean) => {
        if (isExpandedRef.current === next) return;
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsExpanded(next);
        // Сбрасываем скролл к началу, чтобы контент не «уезжал» при смене режима
        contentScrollYRef.current = 0;
        inputScrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []);

    // Явно вертикальный жест, подходящий для раскрытия/сворачивания ввода
    const isExpandSwipe = (g: { dx: number; dy: number }): boolean => {
        const { dx, dy } = g;
        if (Math.abs(dy) < SWIPE_ACTIVATE_OFFSET || Math.abs(dy) <= Math.abs(dx) * 1.5) return false;
        if (!isExpandedRef.current) {
            // Свёрнут: раскрывает только свайп вверх и только при переполнении
            return dy < 0 && isOverflowingRef.current;
        }
        // Развёрнут: сворачивает свайп вниз, когда контент у верхней кромки
        return dy > 0 && contentScrollYRef.current <= 1;
    };

    // ---------- Свайп-раскрытие ввода (как шторка) ----------
    // Свайп вверх по свёрнутому (переполненному) вводу раскрывает его,
    // свайп вниз по развёрнутому у верхней кромки сворачивает.
    // Тапы и горизонтальные жесты не перехватываются — фокус и скролл работают как раньше.
    const expandPanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onStartShouldSetPanResponderCapture: () => false,
            onMoveShouldSetPanResponderCapture: (_, g) => isExpandSwipe(g),
            onMoveShouldSetPanResponder: (_, g) => isExpandSwipe(g),
            onPanResponderGrant: () => {
                swipeConsumedRef.current = false;
            },
            onPanResponderMove: (_, g) => {
                if (swipeConsumedRef.current) return;
                const { dx, dy, vy } = g;
                if (Math.abs(dy) <= Math.abs(dx)) return;
                const fast = Math.abs(vy) > 1;
                if (!isExpandedRef.current) {
                    // Свайп вверх — раскрыть полный ввод
                    if (isOverflowingRef.current && (dy < -SWIPE_TOGGLE_OFFSET || (dy < -24 && fast))) {
                        swipeConsumedRef.current = true;
                        toggleExpanded(true);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                } else if (contentScrollYRef.current <= 1 && (dy > SWIPE_TOGGLE_OFFSET || (dy > 24 && fast))) {
                    // Свайп вниз у верхней кромки — свернуть
                    swipeConsumedRef.current = true;
                    toggleExpanded(false);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
            },
            onPanResponderRelease: () => {
                swipeConsumedRef.current = false;
            },
            onPanResponderTerminate: () => {
                swipeConsumedRef.current = false;
            },
        })
    ).current;

    const handleTextChange = (index: number, textValue: string) => {
        setValue(prev => prev.map((block, i) => i === index ? { ...block, message: textValue } : block));
        if (textValue.length > 0) emitTypingStart();
        else emitTypingStop();
    };

    const handleEnter = (index: number, currentText: string, selectionStart: number) => {
        // Enter на пустом блоке не создаёт новый пустой — иначе поля плодятся
        if (currentText.trim() === '') {
            return;
        }

        const textBeforeCursor = currentText.substring(0, selectionStart);
        const textAfterCursor = currentText.substring(selectionStart);

        const updatedBlocks = [...value];
        updatedBlocks[index] = { ...updatedBlocks[index], message: textBeforeCursor };
        updatedBlocks.splice(index + 1, 0, { message: textAfterCursor, type: 'text' });

        setValue(updatedBlocks);

        setTimeout(() => {
            inputsRef.current[index + 1]?.focus();
        }, 40);
    };

    const handleKeyPress = (index: number, e: any, currentText: string) => {
        // Backspace на пустом текстовом блоке удаляет сам блок,
        // фокус переходит в предыдущее поле (или на медиа-блок перед ним).
        // Но пустая строка, следующая за не-текстовым блоком (image/voice/ring),
        // не удаляется — она нужна, чтобы продолжить печатать после медиа.
        if (e.nativeEvent.key === 'Backspace' && currentText.length === 0 && index > 0) {
            const prevBlock = value[index - 1];
            if (prevBlock && prevBlock.type !== 'text') {
                return;
            }

            const updatedBlocks = [...value];
            updatedBlocks.splice(index, 1);
            setValue(updatedBlocks);

            setTimeout(() => {
                inputsRef.current[index - 1]?.focus();
            }, 40);
        }
    };

    const handleSend = () => {
        emitTypingStop();
        const hasContent = value.some(block => {
            if (block.type === 'text') {
                return block.message.trim().length > 0;
            }
            return true;
        });
        
        if (hasContent) {
            // Пустые текстовые блоки (вокруг медиа, после Enter) в сообщение не отправляем
            const blocksToSend = value.filter(
                block => !(block.type === 'text' && String(block.message ?? '').trim() === '')
            );

            if (blocksToSend.length === 0) {
                return;
            }
            
            const wasEditing = !!editMessageData;
            // Если есть данные для редактирования - вызываем onEditMessage
            if (editMessageData && onEditMessage) {
                console.log('✏️ Saving edited message:', editMessageData.id, blocksToSend);
                onEditMessage(editMessageData.id, blocksToSend);
                if (onCancelEdit) {
                    onCancelEdit();
                }
            } else {
                onSend(blocksToSend);
            }
            
            // Очищаем инпут: после редактирования возвращаем прежний черновик,
            // иначе — пустое поле (черновик удалится эффектом сохранения)
            setValue(wasEditing ? draftToBlocks(draftKey) : [{ message: '', type: 'text' }]);
            // Клавиатуру не закрываем (без Keyboard.dismiss) — возвращаем фокус в поле ввода,
            // чтобы можно было отправлять сообщения подряд без повторного открытия клавиатуры
            setTimeout(() => {
                inputsRef.current[0]?.focus();
            }, 50);
            if (isExpanded) setIsExpanded(false);
            onCancelReply();
            setShowPicker(false);
        }
    };


    const getReplyPreviewText = (reply: ReplyMessage): string => {
        try {
            const blocks: any[] = JSON.parse(reply.message);
            const textBlock = blocks.find((block: any) => block.type === 'text');
            return textBlock?.message || 'Message';
        } catch {
            return reply.message || 'Message';
        }
    };

    const getReplyMediaType = (reply: ReplyMessage): string | null => {
        try {
            const blocks: any[] = JSON.parse(reply.message);
            const mediaBlock = blocks.find((block: any) => 
                block.type === 'image' || 
                block.type === 'video' || 
                block.type === 'voice' ||
                block.type === 'audio' ||
                block.type === 'sticker'
            );
            if (mediaBlock) {
                switch (mediaBlock.type) {
                    case 'image': {
                        // Общий пул фото и видео: подпись зависит от содержимого
                        const mediaList: string[] = mediaBlock.media || [];
                        const allVideos = mediaList.length > 0 && mediaList.every((m: string) => m === 'video');
                        return allVideos ? '📹 video' : '📷 photo';
                    }
                    case 'video': return '📹 video';
                    case 'voice': return '🎤 voice';
                    case 'audio': return '🎵 audio';
                    case 'sticker': return '😊 sticker';
                    default: return 'media';
                }
            }
            return null;
        } catch {
            return null;
        }
    };

    const showSendBlock = value.some(block => {
        if (block.type === 'text') {
            return block.message.trim().length > 0;
        }
        return true;
    });

    const hasChatPermission = permissionsToChat !== null;

    const openEmojiPicker = useCallback(() => {
        Keyboard.dismiss();
        setShowPicker(true);
    }, []);

    const closeEmojiPicker = useCallback(() => {
        setShowPicker(false);
        const blocks = valueRef.current;
        const lastTextIndex = blocks.length - 1;
        if (lastTextIndex >= 0 && blocks[lastTextIndex].type === 'text') {
            setTimeout(() => {
                inputsRef.current[lastTextIndex]?.focus();
            }, 100);
        }
    }, []);

    const toggleEmojiPicker = useCallback(() => {
        if (showPicker) {
            closeEmojiPicker();
        } else {
            openEmojiPicker();
        }
    }, [showPicker, closeEmojiPicker, openEmojiPicker]);

    // Обновляет текстовый блок, запоминает новую позицию курсора
    // и планирует её применение к TextInput после рендера
    const applyTextBlockUpdate = useCallback((index: number, newMessage: string, newCursor: number) => {
        setValue(prev => prev.map((block, i) => i === index ? { ...block, message: newMessage } : block));
        selectionsRef.current[index] = { start: newCursor, end: newCursor };
        pendingSelectionRef.current = { index, position: newCursor };
    }, []);

    // Удаляет один графемный кластер (составные эмодзи, флаги, ZWJ-последовательности)
    // перед позицией курсора. Обычный slice(-1) режет 👨‍👩‍👧 на части.
    const deleteGraphemeBefore = useCallback((text: string, position: number): { text: string; removed: number } => {
        if (position <= 0) {
            return { text, removed: 0 };
        }
        const before = text.slice(0, position);
        let cut = position - 1;
        const SegmenterCtor = typeof Intl !== 'undefined'
            ? (Intl as unknown as { Segmenter?: new (locale?: string, opts?: { granularity: string }) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter
            : undefined;
        if (SegmenterCtor) {
            try {
                const segments = Array.from(new SegmenterCtor(undefined, { granularity: 'grapheme' }).segment(before));
                if (segments.length >= 2) {
                    cut = position - segments[segments.length - 1].segment.length;
                }
            } catch {
                // фолбэк на удаление одного code unit
            }
        }
        return { text: text.slice(0, cut) + text.slice(position), removed: position - cut };
    }, []);

    // После рендера применяем отложенный курсор (вставка эмодзи/стирание из пикера):
    // фокус возвращается в нужный блок, курсор — на сохранённую позицию
    useEffect(() => {
        const pending = pendingSelectionRef.current;
        if (!pending) return;
        pendingSelectionRef.current = null;

        const input = inputsRef.current[pending.index];
        if (!input) return;
        const position = pending.position;
        const applySelection = () => {
            // setSelection применяется ПОСЛЕ того, как нативный TextInput применил новое
            // значение (setValue из вставки эмодзи) — иначе нативный апдейт текста
            // перезатрёт курсор и он «исчезнет» (на Android сбросится в 0).
            if (typeof input.setSelection === 'function') {
                input.setSelection(position, position);
            }
            selectionsRef.current[pending.index] = { start: position, end: position };
        };

        if (Platform.OS === 'android') {
            // Android: у TextInput выставлен showSoftInputOnFocus=false, пока пикер
            // открыт — фокус не поднимает клавиатуру, курсор виден, мерцания нет.
            programmaticFocusRef.current = true;
            suppressKeyboardCloseRef.current = true;
            input.focus();
            applySelection();
            // Повторяем после интеракционного кадра — нативный апдейт текста
            // мог сбросить курсор в 0
            const timer = setTimeout(() => {
                applySelection();
                programmaticFocusRef.current = false;
            }, 50);
            return () => clearTimeout(timer);
        }

        // iOS: программный focus() поднял бы клавиатуру (мерцание) — фокус не трогаем.
        // Позиция курсора хранится в selectionsRef и применённая setSelection
        // восстановится, когда пользователь тапнет в поле.
        applySelection();
        programmaticFocusRef.current = false;
    });

    // Вставка эмодзи из пикера: в позицию курсора фокусного текстового блока.
    // Стабильный колбэк + memo(EmojiPicker) = пикер не перерисовывается при вставке,
    // поэтому эмодзи добавляются мгновенно.
    const handleEmojiSelect = useCallback((emoji: { emoji: string }) => {
        const blocks = valueRef.current;

        let index = focusedBlockIndexRef.current;
        if (index < 0 || !blocks[index] || blocks[index].type !== 'text') {
            // Фокусного текстового блока нет — берём последний текстовый
            index = -1;
            for (let i = blocks.length - 1; i >= 0; i--) {
                if (blocks[i].type === 'text') {
                    index = i;
                    break;
                }
            }
        }

        if (index < 0) {
            // Текстовых блоков нет вообще — создаём новый в конце
            const newIndex = blocks.length;
            setValue(prev => [...prev, { message: emoji.emoji, type: 'text' }]);
            focusedBlockIndexRef.current = newIndex;
            selectionsRef.current[newIndex] = { start: emoji.emoji.length, end: emoji.emoji.length };
            pendingSelectionRef.current = { index: newIndex, position: emoji.emoji.length };
            return;
        }

        const text = String(blocks[index].message ?? '');
        const sel = selectionsRef.current[index] ?? { start: text.length, end: text.length };
        const start = Math.max(0, Math.min(sel.start, text.length));
        const end = Math.max(start, Math.min(sel.end, text.length));

        applyTextBlockUpdate(
            index,
            text.slice(0, start) + emoji.emoji + text.slice(end),
            start + emoji.emoji.length,
        );
    }, [applyTextBlockUpdate]);

    // Кнопка «стереть» в пикере: удаляет символ перед курсором в фокусном блоке
    const handleEmojiBackspace = useCallback(() => {
        const blocks = valueRef.current;
        let index = focusedBlockIndexRef.current;
        if (index < 0 || !blocks[index] || blocks[index].type !== 'text') {
            index = -1;
            for (let i = blocks.length - 1; i >= 0; i--) {
                if (blocks[i].type === 'text') {
                    index = i;
                    break;
                }
            }
        }
        if (index < 0) {
            return;
        }

        const text = String(blocks[index].message ?? '');
        const sel = selectionsRef.current[index] ?? { start: text.length, end: text.length };
        const start = Math.max(0, Math.min(sel.start, text.length));
        const end = Math.max(start, Math.min(sel.end, text.length));

        if (start === end) {
            // Нет выделения — удаляем один графемный кластер перед курсором
            const { text: newText, removed } = deleteGraphemeBefore(text, start);
            if (removed === 0) {
                return;
            }
            applyTextBlockUpdate(index, newText, start - removed);
        } else {
            // Есть выделение — удаляем его целиком
            applyTextBlockUpdate(index, text.slice(0, start) + text.slice(end), start);
        }
    }, [applyTextBlockUpdate, deleteGraphemeBefore]);

    // Флаг программного возврата фокуса (после вставки эмодзи / стирания из пикера).
    // Такой focus не должен закрывать пикер — иначе после первого смайлика
    // handleInputFocus закрывает пикер и второй вставить уже нельзя.
    const programmaticFocusRef = useRef(false);

    const handleInputFocus = () => {
        setIsFocused(true);
        if (showPicker && !programmaticFocusRef.current) {
            setShowPicker(false);
            // Пользователь тапнул в поле сам — подавление закрытия по клавиатуре не нужно
            suppressKeyboardCloseRef.current = false;
        }
        programmaticFocusRef.current = false;
    };

    const handleInputBlur = () => {
        setIsFocused(false);
    };

    const cancelEdit = () => {
        if (onCancelEdit) {
            onCancelEdit();
        }
        // Возвращаем черновик, который был до начала редактирования
        setValue(draftToBlocks(draftKey));
    };

    if (!hasChatPermission) {
        return (
            <View style={styles.joinChatContainer}>
                <TouchableOpacity 
                    style={styles.joinChatButton}
                    onPress={onJoinChat}
                    activeOpacity={0.8}
                >
                    <FontAwesome5 name="sign-in-alt" size={20} color="#FFFFFF" />
                    <Text style={styles.joinChatText}>Join the chat</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View
            ref={rootContainerRef}
            onLayout={measureRecorderHost}
            style={styles.container}
        >
            <View style={styles.inputContainer}>
                
                {/* Режим редактирования */}
                {editMessageData && (
                    <Animated.View style={[
                        styles.replyContainer,
                        {
                            opacity: animatedValue,
                            transform: [{
                                translateY: animatedValue.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [15, 0]
                                })
                            }]
                        }
                    ]}>
                        <View style={[styles.replyBorder, { backgroundColor: '#FFD93D' }]} />

                        <View style={styles.replyContent}>
                            <Text style={[styles.replyName, { color: '#FFD93D' }]} numberOfLines={1}>
                                ✏️ Editing message
                            </Text>
                            <Text style={styles.replyText} numberOfLines={1}>
                                {editMessageData.blocks.some(b => b.type === 'text') 
                                    ? editMessageData.blocks.find(b => b.type === 'text')?.message || 'Message'
                                    : 'Media message'}
                            </Text>
                        </View>
                        
                        <TouchableOpacity onPress={cancelEdit} style={styles.closeReplyButton} activeOpacity={0.7}>
                            <Ionicons name="close" size={20} color="rgba(255, 255, 255, 0.4)" />
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {replyMessage && !editMessageData && (
                    <Animated.View style={[
                        styles.replyContainer,
                        {
                            opacity: animatedValue,
                            transform: [{
                                translateY: animatedValue.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [15, 0]
                                })
                            }]
                        }
                    ]}>
                        <View style={[styles.replyBorder, { backgroundColor: replyRoleColor || '#4ecdc4' }]} />

                        <View style={styles.replyContent}>
                            <Text style={[
                                styles.replyName,
                                replyRoleColor ? { color: replyRoleColor } : null
                            ]} numberOfLines={1}>
                                {replyMessage.is_my ? 'You' : (replyMessage.sender_name || 'User')}
                            </Text>
                            <Text style={styles.replyText} numberOfLines={2}>
                                {getReplyMediaType(replyMessage) || getReplyPreviewText(replyMessage)}
                            </Text>
                        </View>
                        
                        <TouchableOpacity onPress={onCancelReply} style={styles.closeReplyButton} activeOpacity={0.7}>
                            <Ionicons name="close" size={20} color="rgba(255, 255, 255, 0.4)" />
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {/* Область ввода: поля ввода НЕ размонтируются при записи голосового,
                    чтобы TextInput не терял фокус и клавиатура оставалась открытой.
                    Панель записи — оверлей поверх полей (zIndex поднимает её над инпутами). */}
                <View style={[styles.inputAreaHost, (isVoicePressed || isVoiceRecording) && styles.inputAreaHostRecording]}>
                    {(isVoicePressed || isVoiceRecording) && (
                    /* Панель записи голосового (как в Telegram): плавно появляется и следует за пальцем */
                    <Animated.View
                        style={[
                            styles.voiceRecordingBar,
                            styles.voiceRecordingBarOverlay,
                            {
                                opacity: voiceBarAnim,
                                transform: [
                                    {
                                        translateY: voiceBarAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [18, 0],
                                        }),
                                    },
                                    { translateX: voiceBarX },
                                ],
                            },
                        ]}
                    >
                        {/* Зона отмены: палец влево — проявляется красная корзина */}
                        <View style={styles.cancelZone}>
                            <Animated.Text
                                style={[
                                    styles.cancelHint,
                                    {
                                        opacity: voiceTrashProgress.interpolate({
                                            inputRange: [0, 0.35],
                                            outputRange: [1, 0],
                                        }),
                                    },
                                ]}
                                numberOfLines={1}
                            >
                                ‹ cancel
                            </Animated.Text>
                            <Animated.View
                                style={[
                                    styles.cancelTrashCircle,
                                    isVoiceCancelCandidate && styles.cancelTrashCircleActive,
                                    {
                                        opacity: voiceTrashProgress,
                                        transform: [{
                                            scale: voiceTrashProgress.interpolate({
                                                inputRange: [0, 0.9, 1],
                                                outputRange: [0.5, 1, 1.15],
                                            }),
                                        }],
                                    },
                                ]}
                            >
                                <FontAwesome name="trash" size={15} color="#FFFFFF" />
                            </Animated.View>
                        </View>

                        {/* Таймер записи */}
                        <View style={styles.timerWrap}>
                            <PulsingDot />
                            <Text style={styles.voiceRecordingTime}>
                                {formatVoiceTime(voiceRecordingDuration)}
                            </Text>
                            {/* Живая волновая форма микрофона (как в Telegram) */}
                            <VoiceWaveform levelRef={voiceLevelRef} />
                        </View>

                        {isVoiceLocked ? (
                            /* Закреплённая запись: действия без удержания пальца (пружинное появление) */
                            <Animated.View
                                style={[
                                    styles.lockedActions,
                                    {
                                        opacity: lockedActionsScale.interpolate({
                                            inputRange: [0.4, 1],
                                            outputRange: [0, 1],
                                        }),
                                        transform: [{ scale: lockedActionsScale }],
                                    },
                                ]}
                            >
                                <TouchableOpacity
                                    onPress={cancelLockedVoiceRecording}
                                    style={[styles.lockedActionButton, styles.lockedActionCancel]}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    <FontAwesome name="trash" size={15} color="#FFFFFF" />
                                </TouchableOpacity>
                                <View style={styles.lockBadge}>
                                    <Ionicons name="lock-closed" size={14} color="rgba(255, 255, 255, 0.85)" />
                                </View>
                                <TouchableOpacity
                                    onPress={finishLockedVoiceRecording}
                                    style={[styles.lockedActionButton, styles.lockedActionSend]}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    <Ionicons name="send-sharp" size={15} color="#FFFFFF" />
                                </TouchableOpacity>
                            </Animated.View>
                        ) : (
                            /* Зона закрепления: палец вверх — замок подсвечивается и стрелка поднимается */
                            <Animated.View
                                style={[
                                    styles.lockZone,
                                    {
                                        opacity: voiceLockHint.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0.45, 1],
                                        }),
                                    },
                                ]}
                            >
                                <Animated.View
                                    style={{
                                        transform: [{
                                            translateY: voiceLockHint.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [8, 0],
                                            }),
                                        }],
                                    }}
                                >
                                    <Ionicons name="arrow-up" size={12} color="rgba(255, 255, 255, 0.7)" />
                                </Animated.View>
                                <Ionicons name="lock-closed-outline" size={15} color="rgba(255, 255, 255, 0.85)" />
                            </Animated.View>
                        )}
                    </Animated.View>
                    )}

                    {/* Поля ввода: остаются смонтированными во время записи (клавиатура не закрывается) */}
                    <View
                        pointerEvents={(isVoicePressed || isVoiceRecording) ? 'none' : 'auto'}
                        {...expandPanResponder.panHandlers}
                    >
                    {isOverflowing && (
                    <TouchableOpacity
                        onPress={() => toggleExpanded(!isExpanded)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.dragHandleContainer}>
                            <View style={[
                                styles.dragHandle,
                                isExpanded && styles.dragHandleActive
                            ]} />
                        </View>
                    </TouchableOpacity>
                )}
                
                <View style={[
                    styles.textInputWrapper,
                    isExpanded && styles.textInputWrapperExpanded
                ]}>
                    <ScrollView 
                        ref={inputScrollRef}
                        scrollEnabled={isExpanded}
                        showsVerticalScrollIndicator={isExpanded}
                        keyboardShouldPersistTaps="handled"
                        onContentSizeChange={checkOverflow}
                        onScroll={(e) => { contentScrollYRef.current = e.nativeEvent.contentOffset.y; }}
                        scrollEventThrottle={16}
                    >
                        {value.map((block, index) => (
                            <View key={index}>
                                {block.type === 'ring' && block.uri ? (
                                    <View style={styles.videoBlockWrapper}>
                                        <VideoRingPlayer uri={block.uri} />
                                        <TouchableOpacity 
                                            onPress={() => removeVideoBlock(index)}
                                            style={styles.removeVideoButton}
                                        >
                                            <Ionicons name="close-circle" size={30} color="#FF3B30" />
                                        </TouchableOpacity>
                                    </View>
                                ) : block.type === 'voice' && block.uri ? (
                                    <View style={styles.voiceBlockWrapper}>
                                        <VoiceMessagePlayer 
                                            uri={block.uri} 
                                            messageId={`voice-${index}`}
                                        />
                                        <TouchableOpacity 
                                            onPress={() => removeVoiceBlock(index)}
                                            style={styles.removeVoiceButton}
                                        >
                                            <Ionicons name="close-circle" size={28} color="#FF3B30" />
                                        </TouchableOpacity>
                                    </View>
                                ) : block.type === 'image' && Array.isArray(block.message) ? (
                                    <View style={styles.imageBlockWrapper}>
                                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                            {(block.message as string[]).map((uri, imgIndex) => {
                                                const isVideo = (block.media?.[imgIndex] ?? 'photo') === 'video';
                                                return (
                                                    <View key={imgIndex} style={styles.imagePreviewContainer}>
                                                        {isVideo ? (
                                                            <>
                                                                <VideoThumbPlayer uri={uri} />
                                                                <View style={styles.videoPreviewBadge} pointerEvents="none">
                                                                    <Ionicons name="play" size={16} color="#FFFFFF" />
                                                                </View>
                                                            </>
                                                        ) : (
                                                            <Image source={{ uri }} style={styles.imagePreview} resizeMode="cover" />
                                                        )}
                                                        <TouchableOpacity
                                                            onPress={() => removeImageFromBlock(index, imgIndex)}
                                                            style={styles.removeImageOverlay}
                                                        >
                                                            <Ionicons name="close-circle" size={22} color="#FF3B30" />
                                                        </TouchableOpacity>
                                                    </View>
                                                );
                                            })}
                                        </ScrollView>
                                    </View>
                                ) : block.type === 'text' ? (
                                    <TextInput
                                        ref={el => { inputsRef.current[index] = el; }}
                                        placeholder={index === 0 ? (replyMessage ? `Ответ ${replyMessage.sender_name || 'пользователю'}...` : "Напишите сообщение...") : ""}
                                        onChangeText={(textValue) => handleTextChange(index, textValue)}
                                        onKeyPress={(e) => handleKeyPress(index, e, block.message)}
                                        onSubmitEditing={() => {
                                            const sel = selectionsRef.current[index];
                                            handleEnter(index, block.message, sel ? sel.start : 0);
                                        }}
                                        onSelectionChange={(e) => {
                                            const { start, end } = e.nativeEvent.selection;
                                            selectionsRef.current[index] = { start, end };
                                            focusedBlockIndexRef.current = index;
                                        }}
                                        onFocus={() => {
                                            focusedBlockIndexRef.current = index;
                                            handleInputFocus();
                                        }}
                                        value={block.message}
                                        // Пока открыт эмодзи-пикер — софт-клавиатура
                                        // не должна подниматься при фокусе (иначе
                                        // мерцает: поднялась -> прячет пикер -> обратно)
                                        showSoftInputOnFocus={!showPicker}
                                        style={[
                                            styles.inputBody,
                                            isFocused && styles.inputFocused,
                                            isExpanded && styles.inputBodyExpanded,
                                            { minHeight: 30, paddingVertical: 2 }
                                        ]}
                                        placeholderTextColor="rgba(255,255,255,0.33)"
                                        multiline={true} 
                                        blurOnSubmit={false}
                                        returnKeyType="next"
                                        onBlur={handleInputBlur}
                                    />
                                ) : null}
                            </View>
                        ))}
                    </ScrollView>
                </View>
                    </View>
                </View>

                <View style={styles.buttonRow}>
                    <View style={styles.leftButtons}>
                        <TouchableOpacity style={styles.toolButton} onPress={selectMedia} activeOpacity={0.6}>
                            <Ionicons name="attach-outline" size={22} color="#fff" />
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={[styles.toolButton, showPicker && styles.toolButtonActive]} 
                            activeOpacity={0.6} 
                            onPress={toggleEmojiPicker}
                        >
                            <FontAwesome5 name="smile" size={20} color={showPicker ? "#4ecdc4" : "#fff"} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.rightButtons}>
                        {/* Кнопки записи всегда видны и стоят слева от «отправить».
                            Обе всегда смонтированы, чтобы удерживаемый жест не прерывался */}
                        {/* Кружочек: нажать и держать; влево — отмена, вверх — закрепить */}
                        <View
                            style={[
                                styles.recordButton,
                                isHoldingVideoRecord && styles.recordButtonRecording,
                                isVoiceRecording && styles.recordButtonDisabled,
                            ]}
                            pointerEvents={isVoiceRecording ? 'none' : 'auto'}
                            {...videoPanResponder.panHandlers}
                        >
                            <FontAwesome 
                                name="video-camera" 
                                size={19} 
                                color="#FFFFFF" 
                            />
                        </View>
                        {/* Голосовое: нажать и держать; влево — отмена, вверх — закрепить */}
                        <View
                            style={[
                                styles.recordButton,
                                isVoicePressed && !isVoiceLocked && styles.recordButtonRecording,
                                isVoiceLocked && styles.recordButtonStop,
                                isHoldingVideoRecord && styles.recordButtonDisabled,
                            ]}
                            pointerEvents={isHoldingVideoRecord ? 'none' : 'auto'}
                            {...voicePanResponder.panHandlers}
                        >
                            {isVoiceLoading ? (
                                <ActivityIndicator size="small" color="#4ecdc4" />
                            ) : (
                                <Animated.View style={{ transform: [{ scale: isVoicePressed ? pulseAnim : 1 }] }}>
                                    {isVoiceLocked ? (
                                        <FontAwesome name="stop" size={15} color="#FFFFFF" />
                                    ) : (
                                        <FontAwesome name="microphone" size={20} color="#FFFFFF" />
                                    )}
                                </Animated.View>
                            )}
                        </View>
                        {/* Кнопка отправки — только когда есть содержимое и не идёт запись */}
                        {showSendBlock && !isVoiceRecording && !isHoldingVideoRecord && (
                            <TouchableOpacity 
                                onPress={handleSend} 
                                style={[
                                    styles.sendButton,
                                    editMessageData && styles.editSendButton
                                ]} 
                                activeOpacity={0.8}
                            >
                                <Ionicons 
                                    name={editMessageData ? "checkmark-sharp" : "send-sharp"} 
                                    size={20} 
                                    color="#FFFFFF" 
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            {/* Плавающая подсказка закрепления (как в Telegram): замок всплывает над панелью,
                при пересечении порога стрелка пружинно превращается в замок */}
            {(isVoicePressed || isVoiceRecording) && (
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.lockFloat,
                        {
                            // умножаем на voiceBarAnim, чтобы подсказка уезжала вместе с панелью
                            opacity: Animated.multiply(
                                voiceBarAnim,
                                voiceLockHint.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0, 1],
                                })
                            ),
                            transform: [{
                                translateY: voiceLockHint.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [14, 0],
                                }),
                            }],
                        },
                    ]}
                >
                    <Animated.View
                        style={[
                            styles.lockFloatIcon,
                            { transform: [{ scale: lockFloatBounce }] },
                        ]}
                    >
                        {isVoiceLocked ? (
                            <Ionicons name="lock-closed" size={16} color="#FFD93D" />
                        ) : (
                            <Ionicons name="lock-closed-outline" size={16} color="#FFFFFF" />
                        )}
                    </Animated.View>
                    <Text style={styles.lockFloatText}>
                        {isVoiceLocked ? 'Запись закреплена' : 'Отпустите для закрепления'}
                    </Text>
                </Animated.View>
            )}

            {showPicker && (
                <View style={[
                    styles.emojiContainer,
                    { height: 300 + (Platform.OS === 'ios' ? 34 : 0) }
                ]}>
                    <View style={styles.emojiHandle} />
                    <EmojiPicker 
                        height={300}
                        onEmojiSelect={handleEmojiSelect}
                        onBackspace={handleEmojiBackspace}
                    />
                    <TouchableOpacity 
                        style={styles.emojiCloseButton}
                        onPress={closeEmojiPicker}
                    >
                        <Ionicons name="chevron-down" size={24} color="#6b7280" />
                    </TouchableOpacity>
                </View>
            )}

            <VideoRingRecorder
                visible={showRingRecorder}
                hostOffset={recorderHostOffset}
                headerHeight={headerHeight}
                isHolding={isHoldingVideoRecord}
                isLocked={isVideoLocked}
                discard={discardVideo}
                drag={{
                    translateX: circleDrag.translateX,
                    cancelProgress: circleDrag.cancelProgress,
                    lockProgress: circleDrag.lockProgress,
                    cancelActive: isVideoCancelCandidate,
                }}
                onRecorded={handleVideoRecorded}
                onDismiss={handleVideoRecorderDismiss}
            />
        </View>
    );
});

InputFormation.displayName = 'InputFormation';

const styles = StyleSheet.create({
    container: {
        width: '100%',
        backgroundColor: 'transparent',
    },
    inputContainer: {
        alignSelf: 'center',
        backgroundColor: '#181b22',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.09)',
        width: '96%',
        paddingTop: 4,
        paddingHorizontal: 4,
        marginBottom: 8,
        overflow: 'hidden',
    },
    dragHandleContainer: {
        alignItems: 'center',
        paddingVertical: 6,
        marginBottom: 0,
    },
    dragHandle: {
        width: 36,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.15)',
    },
    dragHandleActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.5)',
    },
    textInputWrapper: {
        minHeight: 36,
        maxHeight: 120,
        paddingHorizontal: 10,
        paddingTop: 4,
    },
    textInputWrapperExpanded: {
        maxHeight: 290,
        minHeight: 120,
    },
    inputBody: {
        color: 'rgba(255, 255, 255, 0.81)',
        paddingHorizontal: 4,
        paddingVertical: 6,
        fontSize: 16,
        fontFamily: 'MyCustomFont',
        minHeight: 32,
        maxHeight: 118,
        lineHeight: 22,
        textAlignVertical: 'top',
        backgroundColor: 'transparent',
    },
    inputBodyExpanded: {
        maxHeight: 290,
        minHeight: 118,
    },
    inputFocused: {},
    buttonRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.06)',
        paddingHorizontal: 6,
        paddingVertical: 4,
        minHeight: 40,
    },
    leftButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    rightButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    toolButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
    },
    toolButtonActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    recordButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 18,
    },
    // Приглушённая подсветка кнопки записи (без кричащих красных заливок)
    recordButtonRecording: {
        backgroundColor: 'rgba(255, 59, 48, 0.16)',
    },
    // «Стоп» при закреплённой записи — чуть заметнее
    recordButtonStop: {
        backgroundColor: 'rgba(255, 59, 48, 0.24)',
    },
    sendButton: {
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 8,
        backgroundColor: '#4ecdc4',
    },
    editSendButton: {
        backgroundColor: '#FFD93D',
    },
    recordButtonDisabled: {
        opacity: 0.25,
    },
    // ---------- Панель записи голосового ----------
    voiceRecordingBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 44,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.06)',
    },
    // Панель записи как оверлей поверх поля ввода: поля не размонтируются — клавиатура не закрывается
    voiceRecordingBarOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#181b22',
        zIndex: 2,
        justifyContent: 'center',
    },
    // Хост области ввода (поле ввода + оверлей панели записи)
    inputAreaHost: {
        position: 'relative',
    },
    // Во время записи сохраняем минимальную высоту панели записи, как раньше
    inputAreaHostRecording: {
        minHeight: 44,
    },
    cancelZone: {
        width: 92,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Полупрозрачный круг с корзиной: проявляется при движении пальца влево (как в Telegram)
    cancelTrashCircle: {
        position: 'absolute',
        left: 6,
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 59, 48, 0.28)',
    },
    cancelTrashCircleActive: {
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 0.9)',
    },
    cancelHint: {
        color: 'rgba(255,255,255,0.55)',
        fontSize: 12,
        fontFamily: 'MyCustomFont',
    },
    timerWrap: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    voiceRecordingTime: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
        fontVariant: ['tabular-nums'],
    },
    lockZone: {
        width: 34,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'column',
        gap: 1,
    },
    lockBadge: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
    },
    lockedActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingRight: 4,
    },
    lockedActionButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
    },
    lockedActionCancel: {
        backgroundColor: 'rgba(255, 59, 48, 0.22)',
    },
    lockedActionSend: {
        backgroundColor: '#4ecdc4',
    },
    // ---------- Живая волна записи ----------
    waveRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        gap: WAVE_GAP,
        height: WAVE_BAR_H,
        overflow: 'hidden',
    },
    waveBarSlot: {
        width: WAVE_BAR_W,
        height: WAVE_BAR_H,
        justifyContent: 'flex-end',
    },
    waveBar: {
        width: WAVE_BAR_W,
        height: WAVE_BAR_H,
        borderRadius: 1.5,
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
    },
    // ---------- Плавающая подсказка закрепления ----------
    lockFloat: {
        position: 'absolute',
        bottom: '100%',
        left: 0,
        right: 0,
        alignItems: 'center',
        marginBottom: 10,
    },
    lockFloatIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(24, 27, 34, 0.95)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    lockFloatText: {
        marginTop: 6,
        color: 'rgba(255, 255, 255, 0.75)',
        fontSize: 11,
        fontFamily: 'MyCustomFont',
    },
    replyContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 10,
        marginHorizontal: 4,
        marginTop: 4,
        marginBottom: 2,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 8,
    },
    replyBorder: {
        width: 3,
        height: '85%',
        backgroundColor: '#4ecdc4',
        borderRadius: 2,
    },
    replyContent: {
        flex: 1,
        paddingLeft: 10,
        justifyContent: 'center',
    },
    replyName: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        fontWeight: '600',
        color: '#4ecdc4',
        marginBottom: 1,
    },
    replyText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.45)',
    },
    closeReplyButton: {
        width: 28,
        height: 28,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 4,
    },
    recordingDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF3B30',
    },
    voiceBlockWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 6,
        paddingHorizontal: 4,
        marginVertical: 2,
        backgroundColor: 'rgba(255,255,255,0.04)',
        borderRadius: 8,
    },
    imageBlockWrapper: {
        paddingVertical: 6,
        paddingHorizontal: 4,
        marginVertical: 2,
    },
    imagePreviewContainer: {
        width: 84,
        height: 84,
        borderRadius: 10,
        marginRight: 8,
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
    imagePreview: {
        width: '100%',
        height: '100%',
    },
    videoPreviewBadge: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.15)',
    },
    removeImageOverlay: {
        position: 'absolute',
        top: 2,
        right: 2,
    },
    removeVoiceButton: {
        padding: 4,
        marginLeft: 4,
    },
    videoBlockWrapper: {
        position: 'relative',
        alignItems: 'center',
        paddingVertical: 8,
        width: '100%',
    },
    removeVideoButton: {
        position: 'absolute',
        top: 0,
        right: 0,
        padding: 4,
        zIndex: 10,
    },
    joinChatContainer: {
        marginBottom: 20,
        alignSelf: 'center',
        width: '96%',
    },
    joinChatButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#4ecdc4',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 24,
        gap: 12,
    },
    joinChatText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontFamily: 'MyCustomFont',
        fontWeight: '600',
    },
    emojiContainer: {
        backgroundColor: '#2f3437',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.08)',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        paddingTop: 8,
        width: '100%',
        position: 'relative',
    },
    emojiHandle: {
        width: 36,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignSelf: 'center',
        marginBottom: 4,
    },
    emojiCloseButton: {
        position: 'absolute',
        top: 8,
        right: 12,
        padding: 8,
        zIndex: 10,
    },
});

export default InputFormation;
