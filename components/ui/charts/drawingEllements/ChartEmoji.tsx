import React, { memo } from "react";
import { StyleSheet, Text } from "react-native";
import Animated, { SharedValue, useAnimatedStyle } from "react-native-reanimated";

/**
 * ChartEmoji — смайлик на графике.
 *
 * Эмодзи рисуется НЕ на Skia-канвасе, а RN-оверлеем поверх него: системный
 * эмодзи-шрифт даёт цветной и корректный рендер на всех платформах.
 *
 * Позиция смайлика хранится в «мировых» координатах графика (как у остальных
 * рисунков, в т.ч. текста). На экран переводится по формуле мира канваса:
 *   screen = world * scale + camera
 *
 * Используется ТОЛЬКО translate (без scale/rotate), поэтому элемент ведёт себя
 * как «приклеенная» наклейка: транслейт — чистый сдвиг, не зависящий от
 * transform-origin/особенностей pivot, поэтому центр смайлика математически
 * всегда совпадает с мировой точкой на любом зуме/пане и не «плавает»
 * относительно свечей.
 */

const EMOJI_SIZE = 40;

const styles = StyleSheet.create({
    box: {
        position: "absolute",
        left: 0,
        top: 0,
        width: EMOJI_SIZE,
        height: EMOJI_SIZE,
        alignItems: "center",
        justifyContent: "center",
    },
    emoji: {
        fontSize: 36,
        lineHeight: EMOJI_SIZE,
        textAlign: "center",
        includeFontPadding: false,
    },
});

interface ChartEmojiProps {
    emoji: string;
    /** Мировая X-координата точки вставки (привязана к свечам). */
    worldX: number;
    /** Мировая Y-координата точки вставки (привязана к цене). */
    worldY: number;
    cameraX: SharedValue<number>;
    cameraY: SharedValue<number>;
    scaleX: SharedValue<number>;
    scaleY: SharedValue<number>;
    /** Live-смещение перетаскивания в мировых координатах (0/undefined, если смайлик не тянут). */
    offsetX?: SharedValue<number>;
    offsetY?: SharedValue<number>;
}

export const ChartEmoji = memo(function ChartEmoji({
    emoji,
    worldX,
    worldY,
    cameraX,
    cameraY,
    scaleX,
    scaleY,
    offsetX,
    offsetY,
}: ChartEmojiProps) {
    const positionStyle = useAnimatedStyle(() => {
        "worklet";
        const sx = Math.max(0.3, Math.min(5, scaleX.value));
        const sy = Math.max(0.3, Math.min(5, scaleY.value));

        // Live-смещение drag (мировые координаты) — читается каждый кадр на UI-потоке,
        // поэтому во время перетаскивания смайлик едет без ре-рендера Chart
        const worldOffsetX = offsetX !== undefined ? offsetX.value : 0;
        const worldOffsetY = offsetY !== undefined ? offsetY.value : 0;

        // Центр бокса (EMOJI_SIZE/2, EMOJI_SIZE/2) попадает ровно в world*scale + camera.
        return {
            transform: [
                {
                    translateX: (worldX + worldOffsetX - EMOJI_SIZE / 2) * sx + cameraX.value,
                },
                {
                    translateY: (worldY + worldOffsetY - EMOJI_SIZE / 2) * sy + cameraY.value,
                },
            ],
        };
    });

    return (
        <Animated.View pointerEvents="none" style={[styles.box, positionStyle]}>
            <Text style={styles.emoji}>{emoji}</Text>
        </Animated.View>
    );
});