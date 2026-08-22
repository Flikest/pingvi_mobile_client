import { Canvas, Path, Skia, useCanvasRef } from "@shopify/react-native-skia";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Image as RNImage, Text as RNText, StyleSheet, View } from "react-native";
import { YourAsset } from "../../../dto/dto";

type RingSegment = {
  name: string;
  value: number;
  percent: number;
  startAngle: number;
  endAngle: number;
  color: string;
  midAngle: number;
  logo?: string;
};

type RingDiagramProps = {
  data: YourAsset[];
  diameter: number;
  height: number;
  backgroundColor: string;
  colors: string[];
  strokeWidth?: number;
  showCenterTotal?: boolean;
  showLegend?: boolean;
  showBaseRing?: boolean;
  showLabels?: boolean;
  showGlow?: boolean;
  gradientIntensity?: number;
};

export function RingDiagram(props: RingDiagramProps) {
  const {
    data,
    diameter,
    backgroundColor,
    colors,
    strokeWidth = 20,
    showCenterTotal = true,
    showLegend = true,
    showBaseRing = true,
    showLabels = true,
    showGlow = true,
  } = props;

  const canvasRef = useCanvasRef();
  const [progress, setProgress] = useState(0);
  const [displayValue, setDisplayValue] = useState(0);
  
  // Используем ref для анимации, чтобы не пересоздавать каждый раз
  const animationRef = useRef<number | null>(null);
  const valueAnimationRef = useRef<number | null>(null);

  // Мемоизируем вычисления
  const total = useMemo(
    () => data.reduce((sum, item) => sum + item.qty * item.price_now, 0),
    [data]
  );

  const sortedData = useMemo(
    () => [...data].sort((a, b) => (b.qty * b.price_now) - (a.qty * a.price_now)),
    [data]
  );

  const center = useMemo(() => diameter / 2, [diameter]);
  const outerRadius = useMemo(() => (diameter - 2) / 2, [diameter]);
  const innerRadius = useMemo(() => Math.max(0, outerRadius - strokeWidth), [outerRadius, strokeWidth]);

  // Сегменты данных
  const segmentsData = useMemo(() => {
    const hasTotal = total > 0;
    const totalValue = total;
    const segments: RingSegment[] = [];
    let currentAngle = -90;

    sortedData.forEach((asset, idx) => {
      const value = asset.qty * asset.price_now;
      const percent = hasTotal ? (value / totalValue) * 360 : 0;

      if (percent > 0) {
        const segment: RingSegment = {
          name: asset.name?.toLowerCase?.() ?? "",
          value,
          percent,
          startAngle: currentAngle,
          endAngle: currentAngle + percent,
          color: colors[idx % colors.length] ?? "#4CAF50",
          midAngle: currentAngle + percent / 2,
          logo: asset.logo,
        };
        segments.push(segment);
        currentAngle += percent;
      }
    });

    return segments;
  }, [sortedData, total, colors]);

  // Логотипы
  const logosToRender = useMemo(
    () =>
      segmentsData
        .filter((s) => !!s.logo)
        .map((s) => ({ logo: s.logo, angleDeg: s.midAngle ?? 0 })),
    [segmentsData]
  );

  // Константы для позиций
  const logoSize = 24;
  const logoRadius = useMemo(() => (innerRadius + outerRadius) / 2, [innerRadius, outerRadius]);

  // Анимация прогресса
  useEffect(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }

    const duration = 1000;
    const start = performance.now();

    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setProgress(eased);
      if (p < 1) {
        animationRef.current = requestAnimationFrame(tick);
      }
    };

    animationRef.current = requestAnimationFrame(tick);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [data, total]);

  // Анимация значения
  useEffect(() => {
    if (valueAnimationRef.current) {
      cancelAnimationFrame(valueAnimationRef.current);
    }

    const duration = 1500;
    const start = performance.now();

    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setDisplayValue(eased * total);
      if (p < 1) {
        valueAnimationRef.current = requestAnimationFrame(tick);
      }
    };

    valueAnimationRef.current = requestAnimationFrame(tick);
    return () => {
      if (valueAnimationRef.current) {
        cancelAnimationFrame(valueAnimationRef.current);
      }
    };
  }, [total]);

  // Мемоизируем функцию построения пути
  const buildSegmentPath = useCallback((
    seg: RingSegment,
    progressValue: number
  ) => {
    const sweep = seg.percent * progressValue;
    const startAngle = seg.startAngle;
    const endAngle = seg.startAngle + sweep;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const segments = 80;
    const path = Skia.Path.Make();

    const startOuterX = center + outerRadius * Math.cos(startRad);
    const startOuterY = center + outerRadius * Math.sin(startRad);
    path.moveTo(startOuterX, startOuterY);

    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const angle = startRad + (endRad - startRad) * t;
      const x = center + outerRadius * Math.cos(angle);
      const y = center + outerRadius * Math.sin(angle);
      path.lineTo(x, y);
    }

    const endInnerX = center + innerRadius * Math.cos(endRad);
    const endInnerY = center + innerRadius * Math.sin(endRad);
    path.lineTo(endInnerX, endInnerY);

    for (let i = segments; i >= 0; i--) {
      const t = i / segments;
      const angle = startRad + (endRad - startRad) * t;
      const x = center + innerRadius * Math.cos(angle);
      const y = center + innerRadius * Math.sin(angle);
      path.lineTo(x, y);
    }

    path.close();
    return path;
  }, [center, outerRadius, innerRadius]);

  // Мемоизируем базовое кольцо
  const baseRingPath = useMemo(() => {
    if (innerRadius <= 0) return null;
    const path = Skia.Path.Make();
    const segments = 120;
    
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = t * 2 * Math.PI;
      const x = center + outerRadius * Math.cos(angle);
      const y = center + outerRadius * Math.sin(angle);
      if (i === 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }

    const startInnerX = center + innerRadius * Math.cos(0);
    const startInnerY = center + innerRadius * Math.sin(0);
    path.lineTo(startInnerX, startInnerY);

    for (let i = segments; i >= 0; i--) {
      const t = i / segments;
      const angle = t * 2 * Math.PI;
      const x = center + innerRadius * Math.cos(angle);
      const y = center + innerRadius * Math.sin(angle);
      path.lineTo(x, y);
    }

    path.close();
    return path;
  }, [center, outerRadius, innerRadius]);

  // Мемоизируем позиции для лейблов
  const getLabelPosition = useCallback((angleDeg: number, radius: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: center + radius * Math.cos(rad),
      y: center + radius * Math.sin(rad),
    };
  }, [center]);

  // Мемоизируем компоненты
  const SegmentLabels = useMemo(() => {
    if (!showLabels) return null;
    
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {segmentsData.map((seg, idx) => {
          if (seg.percent < 3) return null;
          const pos = getLabelPosition(seg.midAngle, (innerRadius + outerRadius) / 2 + 15);
          return (
            <View
              key={`label-${idx}`}
              style={{
                position: 'absolute',
                left: pos.x - 20,
                top: pos.y - 10,
                width: 40,
                alignItems: 'center',
              }}
            >
              <RNText
                style={{
                  fontSize: 10,
                  color: '#fff',
                  fontWeight: '600',
                  textShadowColor: 'rgba(0,0,0,0.5)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 2,
                  textAlign: 'center',
                }}
              >
                {((seg.value / total) * 100).toFixed(0)}%
              </RNText>
            </View>
          );
        })}
      </View>
    );
  }, [segmentsData, total, showLabels, getLabelPosition, innerRadius, outerRadius]);

  // Центральный контент
  const CenterContent = useMemo(() => {
    if (!showCenterTotal) return null;

    return (
      <View style={[StyleSheet.absoluteFill, { 
        justifyContent: 'center', 
        alignItems: 'center',
        pointerEvents: 'none',
      }]}>
        <RNText style={styles.centerLabel}>Total Value</RNText>
        <RNText style={styles.centerValue}>
          ${displayValue.toLocaleString(undefined, {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
          })}
        </RNText>
        <View style={styles.centerSubContainer}>
          <View style={styles.centerDot} />
          <RNText style={styles.centerSubText}>
            {segmentsData.length} assets
          </RNText>
        </View>
      </View>
    );
  }, [showCenterTotal, displayValue, segmentsData.length]);

  // Легенда
  const Legend = useMemo(() => {
    if (!showLegend) return null;

    return (
      <View style={styles.legendContainer}>
        {segmentsData.map((asset, idx) => (
          <View key={idx} style={styles.legendItem}>
            <View
              style={[
                styles.legendSwatch,
                { backgroundColor: asset.color ?? colors[idx % colors.length] ?? "#4CAF50" },
              ]}
            />
            <RNText style={styles.legendText} numberOfLines={1}>
              {asset.name}
            </RNText>
            <RNText style={styles.legendPercent}>
              {((asset.value) / total * 100).toFixed(1)}%
            </RNText>
          </View>
        ))}
      </View>
    );
  }, [segmentsData, total, colors, showLegend]);

  // Логотипы
  const LogosOverlay = useMemo(() => {
    if (!logosToRender.length) return null;

    return (
      <View style={{ position: "absolute", left: 0, top: 0, width: diameter, height: diameter }} pointerEvents="none">
        {logosToRender.map((l, i) => {
          const rad = (l.angleDeg * Math.PI) / 180;
          const x = center + logoRadius * Math.cos(rad) - logoSize / 2;
          const y = center + logoRadius * Math.sin(rad) - logoSize / 2;
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: logoSize,
                height: logoSize,
                borderRadius: logoSize / 2,
                backgroundColor: 'rgba(255,255,255,0.1)',
                borderWidth: 2,
                borderColor: 'rgba(255,255,255,0.3)',
                overflow: 'hidden',
                opacity: progress,
                transform: [{ scale: progress }],
              }}
            >
              <RNImage
                source={{ uri: l.logo }}
                style={{
                  width: logoSize,
                  height: logoSize,
                  borderRadius: logoSize / 2,
                }}
                resizeMode="cover"
              />
            </View>
          );
        })}
      </View>
    );
  }, [logosToRender, diameter, center, logoRadius, progress]);

  // Рендеринг сегментов
  const segmentsRender = useMemo(() => {
    return segmentsData.map((segment, idx) => {
      const path = buildSegmentPath(segment, progress);
      
      return (
        <React.Fragment key={idx}>
          <Path 
            path={path} 
            color={segment.color}
            style="fill"
            antiAlias={true}
          />
          
          {showGlow && (
            <Path 
              path={path} 
              color={segment.color}
              style="fill"
              opacity={0.2}
              antiAlias={true}
              transform={[{ scale: 1.02 }]}
            />
          )}
          
          <Path 
            path={path} 
            color="rgba(0,0,0,0.1)"
            style="fill"
            opacity={0.15}
            antiAlias={true}
          />
        </React.Fragment>
      );
    });
  }, [segmentsData, progress, buildSegmentPath, showGlow]);

  return (
    <View style={styles.container}>
      <View style={{ 
        width: diameter, 
        height: diameter,
        position: 'relative',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
        elevation: 8,
      }}>
        <Canvas 
          ref={canvasRef}
          style={{ 
            width: diameter,
            height: diameter,
            backgroundColor: backgroundColor || 'transparent',
            position: 'absolute',
            left: 0,
            top: 0,
            borderRadius: diameter / 2,
          }}
        >
          {showBaseRing && baseRingPath && (
            <Path 
              path={baseRingPath} 
              color={backgroundColor} 
              style="fill"
            />
          )}
          {segmentsRender}
        </Canvas>

        {LogosOverlay}
        {SegmentLabels}
        {CenterContent}
      </View>
      {Legend}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 16,
  },
  centerLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#8E8E93",
    textAlign: "center",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  centerValue: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1C1C1E",
    textAlign: "center",
    marginTop: 4,
    letterSpacing: -0.5,
  },
  centerSubContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 6,
  },
  centerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8E8E93',
  },
  centerSubText: {
    fontSize: 12,
    color: "#8E8E93",
    fontWeight: "400",
  },
  legendContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    paddingHorizontal: 10,
    marginTop: 20,
    gap: 6,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
    color: "#1C1C1E",
    fontWeight: "500",
    maxWidth: 80,
  },
  legendPercent: {
    fontSize: 12,
    color: "#8E8E93",
    fontWeight: "400",
    marginLeft: 6,
  },
});
