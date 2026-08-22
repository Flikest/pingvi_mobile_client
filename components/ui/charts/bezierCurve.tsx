import { Canvas, LinearGradient, Path, Skia, useCanvasRef, vec } from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSettings } from "../../../hooks/useSettings";

type BezierCurveProps = {
  priceArray: number[];
  width: number;
  height: number;
  background: string;
  colorUp?: string;
  colorDown?: string;
  strokeWidth?: number;
  showArea?: boolean;
  showCursor?: boolean;
  showTooltip?: boolean;
  showLegend?: boolean;
  showPercentage?: boolean;
  defaultToLast?: boolean;
};

export function BezierCurve({
  priceArray,
  width,
  height,
  background,
  colorUp = "#4CAF50",
  colorDown = "#FF5252",
  strokeWidth = 3,
  showArea = true,
  showCursor = true,
  showTooltip = true,
  showLegend = true,
  showPercentage = true,
  defaultToLast = true,
}: BezierCurveProps) {
  const canvasRef = useCanvasRef();
  
  const [activeIndex, setActiveIndex] = useState<number>(
    defaultToLast ? priceArray.length - 1 : Math.floor(priceArray.length / 2)
  );

  const settings = useSettings().settings

  if (settings.bearishBarColor) {
    colorDown = settings.bearishBarColor;
  }
  
  if (settings.bullishBarColor) {
    colorUp = settings.bullishBarColor;
  }

  const trend = useMemo(() => {
    if (priceArray.length < 2) return 'neutral';
    const first = priceArray[0];
    const last = priceArray[priceArray.length - 1];
    if (last > first) return 'up';
    if (last < first) return 'down';
    return 'neutral';
  }, [priceArray]);

  const mainColor = useMemo(() => {
    if (trend === 'up') return colorUp;
    if (trend === 'down') return colorDown;
    return '#8E8E93';
  }, [trend, colorUp, colorDown]);

  const pathData = useMemo(() => {
    if (priceArray.length < 2) return null;

    const paddingX = width * 0.08;
    const paddingY = height * 0.12;
    const graphWidth = width - paddingX * 2;
    const graphHeight = height - paddingY * 2;

    const minPrice = Math.min(...priceArray);
    const maxPrice = Math.max(...priceArray);
    const priceRange = maxPrice - minPrice;
    const yPadding = priceRange * 0.08;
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
    const areaPath = Skia.Path.Make();
    
    mainPath.moveTo(scaleX(0), scaleY(priceArray[0]));
    areaPath.moveTo(scaleX(0), scaleY(priceArray[0]));

    const tension = 0.4;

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
      areaPath.cubicTo(cp1x, cp1y, cp2x, cp2y, currX, currY);
    }

    const lastX = scaleX(priceArray.length - 1);
    const firstX = scaleX(0);
    const bottomY = paddingY + graphHeight;
    
    areaPath.lineTo(lastX, bottomY);
    areaPath.lineTo(firstX, bottomY);
    areaPath.close();

    return { 
      mainPath, 
      areaPath, 
      scaleX, 
      scaleY,
      paddingX,
      paddingY,
      graphWidth,
      graphHeight,
      adjustedMin,
      adjustedRange,
    };
  }, [priceArray, width, height]);

  const cursorPosition = useMemo(() => {
    if (!pathData) return null;
    const { scaleX, scaleY } = pathData;
    const index = Math.min(activeIndex, priceArray.length - 1);
    return {
      x: scaleX(index),
      y: scaleY(priceArray[index]),
      price: priceArray[index],
      index,
    };
  }, [pathData, activeIndex, priceArray]);

  const handleTouch = (event: any) => {
    if (!showCursor) return;
    const { locationX } = event.nativeEvent;
    if (!pathData) return;
    
    const { paddingX, graphWidth } = pathData;
    const relativeX = locationX - paddingX;
    const index = Math.round((relativeX / graphWidth) * (priceArray.length - 1));
    const clampedIndex = Math.max(0, Math.min(priceArray.length - 1, index));
    setActiveIndex(clampedIndex);
  };

  if (!pathData || !priceArray.length) return null;

  const { mainPath, areaPath } = pathData;

  return (
    <Pressable
      onTouchStart={handleTouch}
      onTouchMove={handleTouch}
      style={[styles.container, { width, height, backgroundColor: background }]}
    >
      <Canvas 
        ref={canvasRef}
        style={{ 
          width, 
          height,
          position: 'absolute',
          left: 0,
          top: 0,
        }}
      >
        {showArea && (
          <Path
            path={areaPath}
            style="fill"
            opacity={0.12}
          >
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, height)}
              colors={[mainColor, 'transparent']}
            />
          </Path>
        )}

        <Path
          path={mainPath}
          style="stroke"
          strokeWidth={strokeWidth}
          strokeCap="round"
          strokeJoin="round"
          color={mainColor}
        />

        {showCursor && cursorPosition && (
          <>
            <Path
              path={Skia.Path.Make().addCircle(cursorPosition.x, cursorPosition.y, 5)}
              style="fill"
              color="#FFFFFF"
            />
            <Path
              path={Skia.Path.Make().addCircle(cursorPosition.x, cursorPosition.y, 3)}
              style="fill"
              color={mainColor}
            />
            
            <Path
              path={Skia.Path.Make()
                .moveTo(cursorPosition.x, cursorPosition.y)
                .lineTo(cursorPosition.x, height * 0.88)}
              style="stroke"
              strokeWidth={1}
              color={mainColor}
              opacity={0.2}
            />
          </>
        )}
      </Canvas>

      {showCursor && showTooltip && cursorPosition && (
        <View style={[styles.priceTooltip, { left: cursorPosition.x - 35, bottom: height * 0.15 }]}>
          <Text style={styles.priceTooltipText}>
            ${cursorPosition.price.toFixed(2)}
          </Text>
        </View>
      )}

      {showLegend && (
        <View style={styles.legendContainer}>
          <View style={styles.legendLine}>
            <View style={[styles.legendDot, { backgroundColor: mainColor }]} />
            {showPercentage && (
              <Text style={styles.legendText}>
                {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '—'}
                {' '}
                {priceArray.length > 1 
                  ? Math.abs(((priceArray[priceArray.length - 1] - priceArray[0]) / priceArray[0]) * 100).toFixed(1)
                  : '0'}%
              </Text>
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
  },
  priceTooltip: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 60,
    alignItems: 'center',
  },
  priceTooltipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  legendContainer: {
    position: 'absolute',
    bottom: 12,
    right: 12,
  },
  legendLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '500',
  },
});
