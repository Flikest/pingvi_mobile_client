import { Drawing } from "@/dto/drawings";
import { FIBONACCI_EXTENDED_LEVELS, FIBONACCI_LEVELS } from "./drawingEllements/Fibonacci";

/**
 * hitTest — определение попадания тапа в нарисованный на графике элемент.
 *
 * Все проверки выполняются в ЭКРАННЫХ координатах канваса (после трансформации),
 * т.к. тап приходит в локальных координатах канваса, а толщина линий задана
 * в экранных пикселях. Мировые координаты рисунков переводятся в экранные:
 *   screen = world * scale + camera
 */

export interface CanvasTransform {
    cameraX: number;
    cameraY: number;
    scaleX: number;
    scaleY: number;
    canvasWidth: number;
}

interface ScreenPoint {
    x: number;
    y: number;
}

// Допуск попадания в экранных пикселях (учёт толщины линии и удобства пальца)
const LINE_TOLERANCE = 14;
const POINT_TOLERANCE = 18;
const FILL_TOLERANCE = 8;

// Параметры уровней Фибоначчи (должны совпадать с компонентом Fibonacci.tsx)
const FIB_TOLERANCE = 12;
const FIB_LEVEL_EXTEND = 18;
const FIB_LEVEL_EXTEND_RATIO = 0.22;

// Параметры текстовой подписи (должны совпадать с ChartText.tsx)
const TEXT_FONT_SIZE = 14;
const TEXT_CHAR_WIDTH_RATIO = 0.6;
const TEXT_ASCENT = 11;
const TEXT_DESCENT = 4;

// Параметры смайлика (должны совпадать с ChartEmoji.tsx)
const EMOJI_SIZE = 40;
const EMOJI_TOLERANCE = 10;

const worldToScreenX = (worldX: number, t: CanvasTransform): number => worldX * t.scaleX + t.cameraX;
const worldToScreenY = (worldY: number, t: CanvasTransform): number => worldY * t.scaleY + t.cameraY;

const toScreen = (point: { x: number; y: number }, t: CanvasTransform): ScreenPoint => ({
    x: worldToScreenX(point.x, t),
    y: worldToScreenY(point.y, t),
});

// Расстояние от точки до отрезка
function distanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSq = dx * dx + dy * dy;

    if (lengthSq === 0) {
        return Math.hypot(px - ax, py - ay);
    }

    // Проекция точки на отрезок, ограниченная [0, 1]
    let t = ((px - ax) * dx + (py - ay) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));

    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// Полилиния: есть ли попадание хотя бы в один сегмент
function hitPolyline(point: ScreenPoint, coords: ScreenPoint[], tolerance: number): boolean {
    for (let i = 0; i < coords.length - 1; i++) {
        if (distanceToSegment(point.x, point.y, coords[i].x, coords[i].y, coords[i + 1].x, coords[i + 1].y) <= tolerance) {
            return true;
        }
    }

    // Одинокая точка (незавершённый рисунок) — попадание в саму точку
    if (coords.length === 1) {
        return Math.hypot(point.x - coords[0].x, point.y - coords[0].y) <= tolerance;
    }

    return false;
}

// Проверка попадания в набор точек-кружков (XABCD)
function hitPoints(point: ScreenPoint, coords: ScreenPoint[], tolerance: number): boolean {
    return coords.some(c => Math.hypot(point.x - c.x, point.y - c.y) <= tolerance);
}

// Уровни Фибоначчи рисунка (как в компоненте Fibonacci: базовые + зеркальные для TV-режима)
function getFibonacciLevels(drawing: Drawing): number[] {
    let levels = FIBONACCI_LEVELS;
    let mode = "tradingview";

    if (drawing.payload) {
        try {
            const config = JSON.parse(drawing.payload);
            if (Array.isArray(config.levels) && config.levels.length > 0) {
                levels = config.levels;
            }
            if (typeof config.mode === "string") {
                mode = config.mode;
            }
        } catch {
            // Некорректный payload — используем значения по умолчанию
        }
    }

    if (mode !== "classic") {
        levels = [...levels, ...FIBONACCI_EXTENDED_LEVELS];
    }

    return levels;
}

function hitTestFibonacci(point: ScreenPoint, drawing: Drawing, t: CanvasTransform): boolean {
    if (drawing.coordinates.length !== 2) {
        return false;
    }

    const [s1, s2] = drawing.coordinates.map(c => toScreen(c, t));

    // Диагональная линия между якорями
    if (distanceToSegment(point.x, point.y, s1.x, s1.y, s2.x, s2.y) <= FIB_TOLERANCE) {
        return true;
    }

    // Горизонтальные уровни: отрезки ограниченной длины (как в TradingView)
    const anchorMinX = Math.min(s1.x, s2.x);
    const anchorMaxX = Math.max(s1.x, s2.x);
    const extend = Math.max(FIB_LEVEL_EXTEND, (anchorMaxX - anchorMinX) * FIB_LEVEL_EXTEND_RATIO);
    const lineX1 = Math.max(0, Math.min(anchorMinX - extend, t.canvasWidth));
    const lineX2 = Math.min(t.canvasWidth, Math.max(anchorMaxX + extend, 0));

    return getFibonacciLevels(drawing).some(level => {
        const yWorld = drawing.coordinates[0].y + (drawing.coordinates[1].y - drawing.coordinates[0].y) * level;
        const levelScreenY = worldToScreenY(yWorld, t);
        return (
            Math.abs(point.y - levelScreenY) <= FIB_TOLERANCE &&
            point.x >= lineX1 - FIB_TOLERANCE &&
            point.x <= lineX2 + FIB_TOLERANCE
        );
    });
}

// Текстовая подпись: рисуется внутри масштабируемой группы, поэтому bbox считается в мировых единицах
function hitTestText(point: ScreenPoint, drawing: Drawing, t: CanvasTransform): boolean {
    const text = (drawing.payload ?? "").trim();
    if (drawing.coordinates.length < 1 || text.length === 0) {
        return false;
    }

    const { x, y } = drawing.coordinates[0];
    const worldWidth = text.length * TEXT_FONT_SIZE * TEXT_CHAR_WIDTH_RATIO;

    const screenLeft = worldToScreenX(x, t);
    const screenRight = worldToScreenX(x + worldWidth, t);
    const screenTop = worldToScreenY(y - TEXT_ASCENT, t);
    const screenBottom = worldToScreenY(y + TEXT_DESCENT, t);

    return (
        point.x >= screenLeft - LINE_TOLERANCE &&
        point.x <= screenRight + LINE_TOLERANCE &&
        point.y >= screenTop - LINE_TOLERANCE &&
        point.y <= screenBottom + LINE_TOLERANCE
    );
}

// Смайлик: RN-оверлей БЕЗ scale (только translate) — бокс фиксированного размера в экранных пикселях
function hitTestSmile(point: ScreenPoint, drawing: Drawing, t: CanvasTransform): boolean {
    if (drawing.coordinates.length < 1) {
        return false;
    }

    const centerX = worldToScreenX(drawing.coordinates[0].x, t);
    const centerY = worldToScreenY(drawing.coordinates[0].y, t);
    const half = EMOJI_SIZE / 2 + EMOJI_TOLERANCE;

    return Math.abs(point.x - centerX) <= half && Math.abs(point.y - centerY) <= half;
}

// Полоса «длинная позиция»: прямоугольник с полупрозрачной заливкой
function hitTestPositionLength(point: ScreenPoint, drawing: Drawing, t: CanvasTransform): boolean {
    if (drawing.coordinates.length !== 2) {
        return false;
    }

    const [s1, s2] = drawing.coordinates.map(c => toScreen(c, t));
    const left = Math.min(s1.x, s2.x);
    const right = Math.max(s1.x, s2.x);
    const top = Math.min(s1.y, s2.y);
    const bottom = Math.max(s1.y, s2.y);

    return (
        point.x >= left - FILL_TOLERANCE &&
        point.x <= right + FILL_TOLERANCE &&
        point.y >= top - FILL_TOLERANCE &&
        point.y <= bottom + FILL_TOLERANCE
    );
}

function hitTestDrawing(point: ScreenPoint, drawing: Drawing, t: CanvasTransform): boolean {
    const coords = drawing.coordinates.map(c => toScreen(c, t));

    switch (drawing.type) {
        case "trend line":
            return hitPolyline(point, coords, LINE_TOLERANCE);
        case "brush":
            return hitPolyline(point, coords, LINE_TOLERANCE);
        case "XABCD":
            return (
                hitPolyline(point, coords, LINE_TOLERANCE) ||
                hitPoints(point, coords, POINT_TOLERANCE)
            );
        case "fibonacci levels":
            return hitTestFibonacci(point, drawing, t);
        case "position length":
            return hitTestPositionLength(point, drawing, t);
        case "text":
            return hitTestText(point, drawing, t);
        case "smile":
            return hitTestSmile(point, drawing, t);
        default:
            return false;
    }
}

/**
 * Ищет верхний (последний нарисованный) элемент, в который попал тап.
 * @param point точка тапа в локальных координатах канваса
 * @param drawings список рисунков (drawingState.drawings)
 * @param transform текущая трансформация канваса (camera/scale/ширина)
 * @returns найденный рисунок или null
 */
export function findDrawingAt(point: ScreenPoint, drawings: Drawing[], transform: CanvasTransform): Drawing | null {
    for (let i = drawings.length - 1; i >= 0; i--) {
        const drawing = drawings[i];
        if (hitTestDrawing(point, drawing, transform)) {
            return drawing;
        }
    }
    return null;
}
