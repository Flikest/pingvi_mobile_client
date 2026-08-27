import { CandleDataset } from '../dto/dto';

export const generateMockData = (intervalSeconds: number, count: number): CandleDataset[] => {
    const startTime = 1704101400;
    const data: CandleDataset[] = [];
    let price = 0.5;
    
    for (let i = 0; i < count; i++) {
        const change = (Math.random() - 0.5) * 2;
        const close = price + change;
        data.push({
            time: startTime + (i * intervalSeconds),
            open: price,
            close: close,
            high: Math.max(price, close) + Math.random(),
            low: Math.min(price, close) - Math.random(),
            volume: 0
        });
        price = close;
    }
    return data;
};

// Статические данные для графика в чате
export const CHAT_CHART_MOCK_DATA = generateMockData(30, 60);
