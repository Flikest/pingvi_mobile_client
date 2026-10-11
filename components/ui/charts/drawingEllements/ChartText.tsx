import { Text, useFont } from '@shopify/react-native-skia';
import { Drawing } from '@/dto/drawings';

const FONT_SIZE = 14;

// Текстовая подпись на графике.
// Координаты — мировые, поэтому элемент рендерится внутри группы с трансформацией канваса.
// Текст всегда белого цвета (по требованию).
export function ChartText({ drawing }: { drawing: Drawing }) {
    const font = useFont(require('@/assets/fonts/Eitai.otf'), FONT_SIZE);

    if (drawing.coordinates.length < 1) {
        return null;
    }

    const text = (drawing.payload ?? '').trim();
    if (text.length === 0) {
        return null;
    }

    const { x, y } = drawing.coordinates[0];

    return font ? (
        <Text
            x={x}
            y={y}
            text={text}
            font={font}
            color="#FFFFFF"
        />
    ) : null;
}