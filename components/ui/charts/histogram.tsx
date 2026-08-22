import { Canvas, Group, Rect, Text, useFont } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, Text as RNText, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

type HistogramsProps = {
  columns: string[];
  values: number[];
  prices?: number[];
  canvasWidth: number;
  canvasHeight: number;
  onBarLongPress?: (index: number, label: string, value: number, totalPrice: number) => void;
  showLegend?: boolean;
  showPercentage?: boolean;
  colorUp?: string;
  colorDown?: string;
  barColor?: string;
};

export function Histograms({
  columns,
  values,
  prices,
  canvasWidth,
  canvasHeight,
  onBarLongPress,
  showLegend = true,
  showPercentage = true,
  colorUp = "#4CAF50",
  colorDown = "#FF5252",
  barColor,
}: HistogramsProps) {
  const fontSize = 12;
  const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);
  const hasFont = font !== null;
  
  const scrollViewRef = useRef<ScrollView>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<{
    label: string;
    value: number;
    price: number;
    totalPrice: number;
  } | null>(null);

  // Сортируем активы по возрастанию
  const sortedData = useMemo(() => {
    if (!columns || !values) return [];
    
    const combined = columns.map((col, index) => ({
      label: col,
      value: values[index] || 0,
      price: prices?.[index] || 0,
      totalPrice: (values[index] || 0) * (prices?.[index] || 0),
      originalIndex: index,
    }));
    
    return combined.sort((a, b) => a.value - b.value);
  }, [columns, values, prices]);

  // Определяем тренд
  const trend = useMemo(() => {
    if (sortedData.length < 2) return 'neutral';
    const first = sortedData[0]?.value || 0;
    const last = sortedData[sortedData.length - 1]?.value || 0;
    if (last > first) return 'up';
    if (last < first) return 'down';
    return 'neutral';
  }, [sortedData]);

  // Выбираем цвет
  const mainColor = useMemo(() => {
    if (barColor) return barColor;
    if (trend === 'up') return colorUp;
    if (trend === 'down') return colorDown;
    return '#8E8E93';
  }, [trend, barColor, colorUp, colorDown]);

  // Вычисляем параметры графика
  const chartParams = useMemo(() => {
    if (sortedData.length === 0) return null;
    
    const largestAssetIndex = sortedData.length - 1;
    const maxValue = Math.max(...sortedData.map(item => item.value), 1);
    const leftPadding = 45;
    const rightPadding = 15;
    const topPadding = 35;
    const bottomPadding = 45;
    const barWidth = 50;
    const barSpacing = 15;
    const totalBarWidth = barWidth + barSpacing;
    const contentWidth = leftPadding + (sortedData.length * totalBarWidth) + rightPadding;
    const availableHeight = canvasHeight - bottomPadding - topPadding;
    
    return {
      largestAssetIndex,
      maxValue,
      leftPadding,
      rightPadding,
      topPadding,
      bottomPadding,
      barWidth,
      barSpacing,
      totalBarWidth,
      contentWidth,
      availableHeight,
    };
  }, [sortedData, canvasHeight]);

  // Значения оси Y
  const yAxisLabels = useMemo(() => {
    if (!chartParams) return [];
    
    const { maxValue, topPadding, availableHeight } = chartParams;
    const steps = 5;
    const labels = [];
    for (let i = 0; i <= steps; i++) {
      const value = (maxValue / steps) * i;
      const yOffset = i === steps ? -3 : 0;
      labels.push({
        value: Math.round(value),
        y: topPadding + availableHeight - (value / maxValue) * availableHeight + yOffset,
      });
    }
    return labels;
  }, [chartParams]);

  // Прокрутка к самому большому активу
  const scrollToLargestAsset = () => {
    if (!chartParams) return;
    if (scrollViewRef.current && sortedData.length > 0) {
      const { leftPadding, totalBarWidth, barWidth, largestAssetIndex, contentWidth } = chartParams;
      const scrollPosition = leftPadding + (largestAssetIndex * totalBarWidth) - (canvasWidth / 2) + (barWidth / 2);
      const clampedPosition = Math.max(0, Math.min(scrollPosition, contentWidth - canvasWidth));
      scrollViewRef.current.scrollTo({ x: clampedPosition, animated: true });
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToLargestAsset();
    }, 100);
    return () => clearTimeout(timer);
  }, [sortedData]);

  if (!hasFont) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <RNText style={{ color: 'white' }}>Загрузка шрифта...</RNText>
      </View>
    );
  }

  if (sortedData.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <RNText style={{ color: 'white' }}>Нет данных для отображения</RNText>
      </View>
    );
  }

  if (!chartParams) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <RNText style={{ color: 'white' }}>Ошибка загрузки данных</RNText>
      </View>
    );
  }

  // Форматирование чисел
  const formatLargeNumber = (num: number): string => {
    if (num >= 1_000_000_000_000) {
      return (num / 1_000_000_000_000).toFixed(2) + ' трлн';
    } else if (num >= 1_000_000_000) {
      return (num / 1_000_000_000).toFixed(2) + ' млрд';
    } else if (num >= 1_000_000) {
      return (num / 1_000_000).toFixed(2) + ' млн';
    } else if (num >= 1_000) {
      return (num / 1_000).toFixed(2) + ' тыс.';
    } else {
      return num.toLocaleString('ru-RU');
    }
  };

  // Показ модального окна
  const showAssetModal = (label: string, value: number, price: number, totalPrice: number) => {
    try {
      setSelectedAsset({
        label,
        value: value || 0,
        price: price || 0,
        totalPrice: totalPrice || 0,
      });
      setModalVisible(true);
    } catch (error) {
      console.error('Error showing modal:', error);
    }
  };

  // Компонент бара
  const BarWithInteraction = ({ index, item, barX }: { index: number; item: any; barX: number }) => {
    const pressTimer = useRef<NodeJS.Timeout | null>(null);
    
    const handlePressIn = () => {
      pressTimer.current = setTimeout(() => {
        const totalPrice = (item.value || 0) * (item.price || 0);
        showAssetModal(item.label, item.value, item.price, totalPrice);
        if (onBarLongPress) {
          onBarLongPress(index, item.label, item.value, totalPrice);
        }
      }, 500);
    };
    
    const handlePressOut = () => {
      if (pressTimer.current) {
        clearTimeout(pressTimer.current);
        pressTimer.current = null;
      }
    };
    
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          position: 'absolute',
          left: barX,
          width: chartParams.barWidth,
          height: canvasHeight,
          zIndex: 1,
        }}
      >
        <View style={{ width: chartParams.barWidth, height: canvasHeight }} />
      </TouchableOpacity>
    );
  };

  // Расчет ширины текста
  const getTextWidth = (text: string, fontSize: number) => {
    if (!text) return 0;
    return text.length * (fontSize * 0.6);
  };

  const {
    largestAssetIndex,
    maxValue,
    leftPadding,
    topPadding,
    availableHeight,
    contentWidth,
    totalBarWidth,
    barWidth,
  } = chartParams;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={true}
        decelerationRate="fast"
        scrollEventThrottle={16}
        style={{ flex: 1 }}
        contentContainerStyle={{
          minWidth: canvasWidth,
        }}
      >
        <View 
          style={{
            width: Math.max(contentWidth, canvasWidth),
            height: canvasHeight,
            position: 'relative',
          }}
        >
          <Canvas style={{
            width: Math.max(contentWidth, canvasWidth),
            height: canvasHeight,
          }}>
            {/* Задний фон */}
            <Rect
              x={0}
              y={0}
              width={Math.max(contentWidth, canvasWidth)}
              height={canvasHeight}
              color="#0a0c10"
            />
            
            {/* Ось Y */}
            <Rect
              x={leftPadding + 10}
              y={topPadding}
              width={2}
              height={availableHeight}
              color="white"
            />
            
            {/* Ось X */}
            <Rect
              x={leftPadding - 2}
              y={topPadding + availableHeight}
              width={contentWidth - leftPadding - 15 + 10}
              height={2}
              color="white"
            />
            
            {/* Подписи оси Y */}
            {yAxisLabels.map((label, index) => (
              <Group key={`y-axis-${index}`}>
                <Text
                  x={leftPadding - 35}
                  y={label.y + fontSize / 3}
                  text={label.value.toString()}
                  font={font}
                  color="white"
                />
              </Group>
            ))}
            
            {/* Столбцы, значения и подписи */}
            {sortedData.map((item, index) => {
              const barHeight = (item.value / maxValue) * availableHeight;
              const barX = leftPadding + index * totalBarWidth;
              const barY = topPadding + availableHeight - barHeight;
              const isLargest = index === largestAssetIndex;
              
              const barColor = isLargest ? "#FFD700" : mainColor;
              const barOpacity = isLargest ? 0.9 : 0.7;
              
              let displayLabel = item.label;
              if (item.label && item.label.length > 10) {
                displayLabel = item.label.slice(0, 8) + "..";
              }
              
              const formattedValue = (item.value || 0).toLocaleString('ru-RU');
              const valueTextWidth = getTextWidth(formattedValue, fontSize);
              const valueTextX = barX + (barWidth / 2) - (valueTextWidth / 2);
              const labelTextWidth = getTextWidth(displayLabel, fontSize);
              const labelTextX = barX + (barWidth / 2) - (labelTextWidth / 2);
              
              return (
                <Group key={`bar-${index}`}>
                  <Rect
                    x={barX}
                    y={barY}
                    width={barWidth}
                    height={Math.max(0, barHeight)}
                    color={barColor}
                    opacity={barOpacity}
                  />
                  
                  {item.value > 0 && formattedValue && (
                    <Text
                      x={valueTextX}
                      y={barY - 8}
                      text={formattedValue}
                      font={font}
                      color="#FFD700"
                      opacity={0.8}
                    />
                  )}
                  
                  {displayLabel && (
                    <Text
                      x={labelTextX}
                      y={topPadding + availableHeight + fontSize + 8}
                      text={displayLabel.toUpperCase()}
                      font={font}
                      color="white"
                      opacity={0.7}
                    />
                  )}
                </Group>
              );
            })}
          </Canvas>
          
          {/* Прозрачные области для нажатия */}
          {sortedData.map((item, index) => {
            const barX = leftPadding + index * totalBarWidth;
            return (
              <BarWithInteraction
                key={`touch-${index}`}
                index={index}
                item={item}
                barX={barX}
              />
            );
          })}
        </View>
      </ScrollView>
      
      {/* Модальное окно */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <Pressable 
            style={styles.modalContainer}
            onPress={(e) => e.stopPropagation()}
          >
            {selectedAsset && (
              <>
                <View style={styles.header}>
                  <RNText style={styles.title}>
                    📊 {selectedAsset.label}
                  </RNText>
                </View>
                
                <ScrollView 
                  style={styles.content}
                  showsVerticalScrollIndicator={true}
                  nestedScrollEnabled={true}
                >
                  <View style={styles.infoContainer}>
                    <View style={styles.infoRow}>
                      <RNText style={styles.label}>Quantity:</RNText>
                      <RNText style={[styles.value, styles.gold]}>
                        {selectedAsset.value.toLocaleString('en-EN')}
                      </RNText>
                    </View>
                    
                    <View style={styles.divider} />
                    
                    <View style={styles.infoRow}>
                      <RNText style={styles.label}>Price per unit.:</RNText>
                      <RNText style={[styles.value, styles.green]}>
                        {selectedAsset.price.toLocaleString('en-EN')} $
                      </RNText>
                    </View>
                    
                    <View style={styles.divider} />
                    
                    <View style={styles.totalContainer}>
                      <RNText style={styles.totalLabel}>Total cost:</RNText>
                      <View>
                        <RNText style={[styles.totalValue, styles.red]}>
                          {selectedAsset.totalPrice.toLocaleString('en-EN')} $
                        </RNText>
                        <RNText style={styles.totalCompact}>
                          ({formatLargeNumber(selectedAsset.totalPrice)} $)
                        </RNText>
                      </View>
                    </View>
                  </View>
                </ScrollView>
                
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setModalVisible(false)}
                >
                  <RNText style={styles.closeButtonText}>
                    Close
                  </RNText>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    width: '85%',
    maxWidth: 350,
    maxHeight: '70%',
    borderWidth: 1,
    borderColor: '#333',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFD700',
    textAlign: 'center',
  },
  content: {
    maxHeight: 300,
  },
  infoContainer: {
    padding: 20,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  label: {
    fontSize: 15,
    color: '#ccc',
    fontWeight: '500',
  },
  value: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  gold: {
    color: '#FFD700',
  },
  green: {
    color: '#4CAF50',
  },
  red: {
    color: '#FF6B6B',
  },
  divider: {
    height: 1,
    backgroundColor: '#333',
  },
  totalContainer: {
    marginTop: 12,
    padding: 15,
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    gap: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  totalCompact: {
    fontSize: 13,
    color: '#aaa',
    textAlign: 'center',
    marginTop: 4,
  },
  closeButton: {
    margin: 20,
    marginTop: 0,
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  legendContainer: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    zIndex: 10,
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
