import { create } from 'zustand';
import {
    IndicatorState,
    DEFAULT_INDICATOR_STATE,
    IndicatorId,
} from '../../../utils/indicators';

/**
 * Глобальное состояние отображения индикаторов на графике.
 *
 * Хранится в zustand, поэтому состояние индикаторов не привязано к
 * одному view и доступно из любого компонента (например, из модального
 * окна ChartSettings или отдельной кнопки в toolbar).
 *
 * `ChartIndicators` — это продвинутый тип, где ключи — это конкретные
 * идентификаторы индикаторов (bb, rsi, ema), а значения — boolean. Он
 * автоматически синхронизируется с мета-данными INDICATOR_META, поэтому
 * новый индикатор готов добавить без ручного прописывания полей.
 */
export type ChartIndicators = IndicatorState;

export const useChartIndicators = create<{
    indicators: ChartIndicators;
    setIndicators: (fn: (prev: ChartIndicators) => ChartIndicators) => void;
}>((set) => ({
    indicators: { ...DEFAULT_INDICATOR_STATE },
    setIndicators: (fn) => set((state) => ({ indicators: fn(state.indicators) })),
}));

/** Сброс состояния индикаторов назад в дефолтное (пустое) значение. */
export function resetIndicators() {
    useChartIndicators.setState({ indicators: { ...DEFAULT_INDICATOR_STATE } });
}

/** Шпаргалка: все доступные идентификаторы индикаторов. */
export const INDICATOR_IDS = Object.values(IndicatorId);
