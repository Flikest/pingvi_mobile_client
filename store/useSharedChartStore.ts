import { create } from 'zustand';
import { CandleDataset } from '../dto/dto';

/**
 * График, отправленный из coin-page в чат(ы).
 *
 * Хранится в глобальном сторе, потому что coin-page и ChatView живут на
 * разных экранах и не могут передать данные напрямую друг другу.
 */
export type SharedChart = {
    /**
     * Уникальный id сообщения в чате. Один «шаринг» даёт свой id на каждый
     * чат (`${baseId}_${chatId}`), чтобы дедупликация работала внутри чата,
     * а один и тот же график можно было отправить сразу в несколько чатов.
     */
    id: string;
    data: CandleDataset[];
    chartType: string;
    symbol: string;
    timeframe: string;
    /** ms-строка — формат Message.created_at. */
    createdAt: string;
};

/** График, уже привязанный к конкретному чату. */
export type SharedChartEntry = {
    chart: SharedChart;
    /** id чата из списка бэкенда (StartСommunitiesData.communities.id). */
    chatId: string;
};

/** То, что формирует coin-page: без id/createdAt — их навешивает store. */
export type SharedChartPayload = Omit<SharedChart, 'id' | 'createdAt'>;

interface SharedChartState {
    /** Все графики, отправленные в этой сессии, с привязкой к чатам. */
    sharedCharts: SharedChartEntry[];
    /**
     * Отправляет график в выбранные чаты (id берутся из модалки выбора).
     * Возвращает количество созданных сообщений.
     */
    shareToChats: (payload: SharedChartPayload, chatIds: string[]) => number;
}

export const useSharedChartStore = create<SharedChartState>((set) => ({
    sharedCharts: [],

    shareToChats: (payload, chatIds) => {
        const createdAt = String(Date.now());
        // Базовый id одного «шаринга»: к каждому чату дописывается его id
        const baseId = `${createdAt}_${Math.random().toString(36).slice(2, 8)}`;

        const fresh = chatIds
            .filter((chatId, index, all) => chatId && all.indexOf(chatId) === index)
            .map<SharedChartEntry>((chatId) => ({
                chatId,
                chart: {
                    ...payload,
                    id: `${baseId}_${chatId}`,
                    createdAt,
                },
            }));

        if (fresh.length === 0) return 0;

        // Новые сообщения — сверху списка, чтобы в чате они были последними
        set((state) => ({ sharedCharts: [...fresh, ...state.sharedCharts] }));

        return fresh.length;
    },
}));
