import { CandleDataset } from '../../../dto/dto';

export const getBarInterval = (data: CandleDataset[]): number => {
    if (data.length < 2) {
        return 60;
    }

    const interval = data[1].time - data[0].time;
    return interval > 0 ? interval : 60;
};

export const timeToBarX = (
    time: number,
    timeOrigin: number,
    intervalSeconds: number,
    barStep: number,
): number => {
    return ((time - timeOrigin) / intervalSeconds) * barStep;
};

export const getPriceBounds = (data: CandleDataset[]): { min: number; max: number } => {
    if (data.length === 0) {
        return { min: 0, max: 0 };
    }

    const prices = data.flatMap((c) => [c.high, c.low, c.open, c.close]);
    return {
        min: Math.min(...prices),
        max: Math.max(...prices),
    };
};
