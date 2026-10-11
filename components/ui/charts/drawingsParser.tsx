import { Drawing } from "@/dto/drawings";
import { Line, Path, Skia, Text, useFont } from "@shopify/react-native-skia";
import { Fibonacci } from "./drawingEllements/Fibonacci";
import { LongPosition } from "./drawingEllements/LongPosition";

export function DrawingsParser({drawings}: {drawings: Drawing}) {
    const font = useFont(require('@/assets/fonts/Eitai.otf'), 16);

    switch(drawings.type) {
        case "trend line":
            return <Line 
                    p1={{x: drawings.coordinates[0].x,y: drawings.coordinates[0].y}} 
                    p2={{x: drawings.coordinates[1].x,y: drawings.coordinates[1].y}}
                    color={"#ffff"}
                    strokeWidth={6}
                />
            case "text":
                return <Text 
                        text={drawings.payload}
                        x={drawings.coordinates[0].x}
                        y={drawings.coordinates[0].y}
                        font={font}
                        color={"#ffff"}
                    />
            case "brush": 
                if (drawings.type === 'brush') {
                    const path = Skia.Path.Make();
                        const coords = drawings.coordinates;
        
                    if (coords.length > 0) {
                        path.moveTo(coords[0].x, coords[0].y);
                        for (let i = 1; i < coords.length; i++) {
                            path.lineTo(coords[i].x, coords[i].y);
                        }
                    }
                    
                    return (
                        <Path
                            path={path}
                            color="#ffffff"
                            style="stroke"
                            strokeWidth={5}
                            strokeCap="round"
                            strokeJoin="round"
                        />
                    );
                }   
        
                return null;
            case "fibonacci levels":
                // Отрисовка уровней Фибоначчи по двум точкам (якорям)
                return drawings.coordinates.length >= 2 ? (
                    <Fibonacci
                        p1={drawings.coordinates[0]}
                        p2={drawings.coordinates[1]}
                        payload={drawings.payload}
                    />
                ) : null;
            case "XABCD":
                // добавить эллемент который будет отрисовывать шаблон XABCD
                return null;
            case "position length":
                // Полоса «длинная позиция» (entry и take-profit)
                return drawings.coordinates.length >= 2 ? (
                    <LongPosition drawing={drawings} />
                ) : null;
            case "smile": 
                // Смайлик рендерится RN-оверлеем (ChartEmoji) поверх канваса — системный эмодзи-шрифт
                // даёт корректный цветной рендер, недоступный в Skia'овском <Text> с Eitai.otf.
                return null;
        default:
            return null;
    }
}
