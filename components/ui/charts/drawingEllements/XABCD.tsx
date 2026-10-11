import { Line, Circle, Group } from '@shopify/react-native-skia';
import { Drawing } from '@/dto/drawings';

export function XABCD({ drawing }: { drawing: Drawing }) {
    if (drawing.coordinates.length !== 5) {
        return null;
    }

    const [X, A, B, C, D] = drawing.coordinates;
    const config = JSON.parse(drawing.payload);
    
    return (
        <Group>
            {/* Линии паттерна */}
            <Line
                p1={{ x: X.x, y: X.y }}
                p2={{ x: A.x, y: A.y }}
                color={config.color}
                strokeWidth={config.strokeWidth}
                style="stroke"
            />
            <Line
                p1={{ x: A.x, y: A.y }}
                p2={{ x: B.x, y: B.y }}
                color={config.color}
                strokeWidth={config.strokeWidth}
                style="stroke"
            />
            <Line
                p1={{ x: B.x, y: B.y }}
                p2={{ x: C.x, y: C.y }}
                color={config.color}
                strokeWidth={config.strokeWidth}
                style="stroke"
            />
            <Line
                p1={{ x: C.x, y: C.y }}
                p2={{ x: D.x, y: D.y }}
                color={config.color}
                strokeWidth={config.strokeWidth}
                style="stroke"
            />
            
            {/* Точки паттерна */}
            <Circle
                cx={X.x}
                cy={X.y}
                r={4}
                color={config.color}
            />
            <Circle
                cx={A.x}
                cy={A.y}
                r={4}
                color={config.color}
            />
            <Circle
                cx={B.x}
                cy={B.y}
                r={4}
                color={config.color}
            />
            <Circle
                cx={C.x}
                cy={C.y}
                r={4}
                color={config.color}
            />
            <Circle
                cx={D.x}
                cy={D.y}
                r={4}
                color={config.color}
            />
        </Group>
    );
}
