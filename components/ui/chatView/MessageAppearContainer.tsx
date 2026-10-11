import React, { useLayoutEffect } from "react";
import Animated, {
    Easing,
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";

// Длительность анимации появления сообщения.
// Экспортируется: ChatView использует её для расчёта времени снятия пометки.
export const MESSAGE_APPEAR_DURATION_MS = 280;

// Насколько сообщение «проваливается» при появлении (в координатах строки).
// Список сообщений инвертирован (scaleY: -1), поэтому отрицательный сдвиг
// внутри строки выглядит на экране как подъём снизу вверх — из зоны ввода.
const APPEAR_OFFSET_Y = -14;
// Начальный масштаб сообщения при появлении
const APPEAR_SCALE_FROM = 0.96;

type Props = {
    // true — сообщение проигрывает анимацию появления (новое сообщение),
    // false — отображается сразу, без анимации (история, перерисовки)
    animate: boolean;
    // true — сообщение проигрывает анимацию удаления
    // (fade-out + сжатие по высоте, чтобы список плавно «закрыл» место)
    exiting?: boolean;
    // Вызывается после завершения анимации удаления
    onExitFinished?: () => void;
    children: React.ReactNode;
};

// Длительность анимации удаления сообщения
export const MESSAGE_EXIT_DURATION_MS = 220;

/**
 * Обёртка для плавного появления и удаления сообщения в чате:
 * - появление: fade-in + небольшой подъём + лёгкий scale;
 * - удаление: fade-out + лёгкий scale + плавное сжатие по высоте.
 */
export function MessageAppearContainer({ animate, exiting = false, onExitFinished, children }: Props) {
    // Сообщения без анимации (история) видимы сразу, новые стартуют с нуля
    const progress = useSharedValue(animate ? 0 : 1);
    // Прогресс анимации удаления (0 — сообщение на месте, 1 — исчезло)
    const exitProgress = useSharedValue(0);
    // Измеренная высота сообщения — нужна для плавного схлопывания
    const measuredHeight = useSharedValue<number | null>(null);

    useLayoutEffect(() => {
        if (!animate) {
            return;
        }
        // layout-эффект срабатывает до отрисовки кадра — без «вспышки» до анимации
        progress.value = 0;
        progress.value = withTiming(1, {
            duration: MESSAGE_APPEAR_DURATION_MS,
            easing: Easing.out(Easing.cubic),
        });
    }, [animate, progress]);

    useLayoutEffect(() => {
        if (!exiting) {
            return;
        }
        exitProgress.value = 0;
        exitProgress.value = withTiming(1, {
            duration: MESSAGE_EXIT_DURATION_MS,
            easing: Easing.in(Easing.cubic),
        }, (finished) => {
            if (finished && onExitFinished) {
                runOnJS(onExitFinished)();
            }
        });
    }, [exiting, exitProgress, onExitFinished]);

    const animatedStyle = useAnimatedStyle(() => {
        const remaining = 1 - progress.value;
        const style: Record<string, unknown> = {
            opacity: progress.value,
            transform: [
                { translateY: APPEAR_OFFSET_Y * remaining },
                { scale: 1 - (1 - APPEAR_SCALE_FROM) * remaining },
            ],
        };

        if (exitProgress.value > 0) {
            const exitRemaining = 1 - exitProgress.value;
            style.opacity = progress.value * exitRemaining;
            (style.transform as unknown[]).push({
                scale: 1 - (1 - APPEAR_SCALE_FROM) * (1 - exitRemaining),
            });
            // Схлопывание высоты — список плавно «закрывает» место сообщения
            if (measuredHeight.value !== null) {
                style.height = measuredHeight.value * exitRemaining;
                style.overflow = 'hidden';
            }
        }

        return style;
    });

    if (exiting) {
        return (
            <Animated.View
                style={animatedStyle}
                onLayout={(event) => {
                    // Фиксируем высоту один раз — дальше она анимируется
                    if (measuredHeight.value === null) {
                        measuredHeight.value = event.nativeEvent.layout.height;
                    }
                }}
            >
                {children}
            </Animated.View>
        );
    }

    return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

