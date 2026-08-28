import { CandleDataset } from '../dto/dto';

export const generateMockData = (intervalSeconds: number, count: number): CandleDataset[] => {
    const startTime = 1704101400;
    return generateMockDataFromTime(startTime, intervalSeconds, count, 0.5);
};

export const generateMockDataFromTime = (
    startTime: number,
    intervalSeconds: number,
    count: number,
    startPrice: number,
): CandleDataset[] => {
    const data: CandleDataset[] = [];
    let price = startPrice;

    for (let i = 0; i < count; i++) {
        const change = (Math.random() - 0.5) * 2;
        const close = price + change;
        data.push({
            time: startTime + (i * intervalSeconds),
            open: price,
            close,
            high: Math.max(price, close) + Math.random(),
            low: Math.min(price, close) - Math.random(),
            volume: 0,
        });
        price = close;
    }

    return data;
};

/** Historical candles placed immediately before the current first candle. */
export const generateHistoricalMockData = (
    beforeTime: number,
    intervalSeconds: number,
    count: number,
    anchorOpen: number,
): CandleDataset[] => {
    const startTime = beforeTime - count * intervalSeconds;
    return generateMockDataFromTime(startTime, intervalSeconds, count, anchorOpen);
};

export const CHAT_CHART_MOCK_DATA = generateMockData(30, 60);
