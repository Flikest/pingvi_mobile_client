import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import { useMemo } from "react";

export function BezierCurve(props: { 
    priceArray: number[], 
    width: number, 
    height: number, 
    background: string,
    color?: string,
    strokeWidth?: number,
    showShadow?: boolean
}) {
    const { 
        priceArray, 
        width, 
        height, 
        background, 
        color = "#4A90E2",
        strokeWidth = 2,
    } = props;
    
    if (priceArray.length < 2) return null;
    
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const path = useMemo(() => {
        // Отступы для более аккуратного вида
        const paddingX = width * 0.1;
        const paddingY = height * 0.1;
        const graphWidth = width - (paddingX * 2);
        const graphHeight = height - (paddingY * 2);
        
        const minPrice = Math.min(...priceArray);
        const maxPrice = Math.max(...priceArray);
        const priceRange = maxPrice - minPrice;
        
        // Добавляем небольшой отступ по Y
        const yPadding = priceRange * 0.05;
        const adjustedMin = minPrice - yPadding;
        const adjustedMax = maxPrice + yPadding;
        const adjustedRange = adjustedMax - adjustedMin;
        
        const scaleX = (index: number) => {
            return paddingX + (index / (priceArray.length - 1)) * graphWidth;
        };
        
        const scaleY = (price: number) => {
            if (adjustedRange === 0) return paddingY + graphHeight / 2;
            return paddingY + graphHeight - ((price - adjustedMin) / adjustedRange) * graphHeight;
        };
        
        const mainPath = Skia.Path.Make();
        mainPath.moveTo(scaleX(0), scaleY(priceArray[0]));
        
        // Более плавная кривая
        const tension = 0.35;
        
        for (let i = 1; i < priceArray.length; i++) {
            const prevX = scaleX(i - 1);
            const prevY = scaleY(priceArray[i - 1]);
            const currX = scaleX(i);
            const currY = scaleY(priceArray[i]);
            
            const cp1x = prevX + (currX - prevX) * tension;
            const cp1y = prevY;
            const cp2x = currX - (currX - prevX) * tension;
            const cp2y = currY;
            
            mainPath.cubicTo(cp1x, cp1y, cp2x, cp2y, currX, currY);
        }
        
        return mainPath;
    }, [priceArray, width, height]);
    
    return (
        <Canvas style={{ width, height, backgroundColor: background }}>
            <Path 
                path={path}
                style="stroke"
                strokeWidth={strokeWidth}
                color={color}
                strokeCap="round"
                strokeJoin="round"
            />
        </Canvas>
    );
}
