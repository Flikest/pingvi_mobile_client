import { Canvas, Group, Rect, Text, useFont } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, Text as RNText, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";

export function Histograms(props: {
  columns: string[];
  values: number[];
  prices?: number[];
  canvasWidth: number;
  canvasHeight: number;
  onBarLongPress?: (index: number, label: string, value: number, totalPrice: number) => void;
}) {
  const fontSize = 12;
  // Загружаем стандартный шрифт из системы
  const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);
  
  // Если шрифт не загружен, используем fallback без шрифта
  const hasFont = font !== null;
  
  const scrollViewRef = useRef<ScrollView>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<{
    label: string;
    value: number;
    price: number;
    totalPrice: number;
  } | null>(null);
  
  // Сортируем активы по возрастанию (от меньшего к большему)
  const sortedData = useMemo(() => {
    if (!props.columns || !props.values) return [];
    
    const combined = props.columns.map((col, index) => ({
      label: col,
      value: props.values[index] || 0,
      price: props.prices?.[index] || 0,
      totalPrice: (props.values[index] || 0) * (props.prices?.[index] || 0),
    }));
    
    return combined.sort((a, b) => a.value - b.value);
  }, [props.columns, props.values, props.prices]);
  
  // Находим самый большой актив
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
  const availableHeight = props.canvasHeight - bottomPadding - topPadding;
  
  // Прокрутка к самому большому активу
  const scrollToLargestAsset = () => {
    if (scrollViewRef.current && sortedData.length > 0) {
      const scrollPosition = leftPadding + (largestAssetIndex * totalBarWidth) - (props.canvasWidth / 2) + (barWidth / 2);
      const clampedPosition = Math.max(0, Math.min(scrollPosition, contentWidth - props.canvasWidth));
      
      scrollViewRef.current.scrollTo({ x: clampedPosition, animated: true });
    }
  };
  
  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToLargestAsset();
    }, 100);
    
    return () => clearTimeout(timer);
  }, [sortedData]);
  
  // Проверка на пустые данные
  if (sortedData.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <RNText style={{ color: 'white' }}>Нет данных для отображения</RNText>
      </View>
    );
  }
  
  // Функция форматирования больших чисел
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
  
  // Функция показа модального окна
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
  
  // Компонент бара с определением скролла
  const BarWithLongPress = ({ index, item, barX }: { index: number; item: any; barX: number }) => {
    const pressTimer = useRef<NodeJS.Timeout | null>(null);
    
    const handlePressIn = () => {
      pressTimer.current = setTimeout(() => {
        const totalPrice = (item.value || 0) * (item.price || 0);
        showAssetModal(item.label, item.value, item.price, totalPrice);
        if (props.onBarLongPress) {
          props.onBarLongPress(index, item.label, item.value, totalPrice);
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
        activeOpacity={1}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          position: 'absolute',
          left: barX,
          width: barWidth,
          height: props.canvasHeight,
          zIndex: 1,
        }}
      >
        <View style={{ width: barWidth, height: props.canvasHeight }} />
      </TouchableOpacity>
    );
  };
  
  // Функция для расчета ширины текста (приблизительная)
  const getTextWidth = (text: string, fontSize: number) => {
    if (!text) return 0;
    return text.length * (fontSize * 0.6);
  };
  
  // Значения оси Y
    const getYAxisLabels = () => {
  const steps = 5;
  const labels = [];
  for (let i = 0; i <= steps; i++) {
    const value = (maxValue / steps) * i;
    // Добавляем смещение для верхнего значения, чтобы оно не выходило за границы
    const yOffset = i === steps ? -3 : 0; // Смещение для самого верхнего значения
    labels.push({
      value: Math.round(value),
      y: topPadding + availableHeight - (value / maxValue) * availableHeight + yOffset,
    });
  }
  return labels;
};


  
  // Обработчик начала скролла
  const handleScrollBeginDrag = () => {
    setModalVisible(false);
  };
  
  // Если шрифт не загружен, показываем индикатор загрузки
  if (!hasFont) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <RNText style={{ color: 'white' }}>Загрузка шрифта...</RNText>
      </View>
    );
  }
  
  return (
    <>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={true}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScrollBeginDrag={handleScrollBeginDrag}
        style={{ flex: 1 }}
        contentContainerStyle={{
          minWidth: props.canvasWidth,
        }}
      >
        <View style={{
          width: Math.max(contentWidth, props.canvasWidth),
          height: props.canvasHeight,
          position: 'relative',
        }}>
          <Canvas style={{
            width: Math.max(contentWidth, props.canvasWidth),
            height: props.canvasHeight,
          }}>
            {/* Задний фон */}
            <Rect
              x={0}
              y={0}
              width={Math.max(contentWidth, props.canvasWidth)}
              height={props.canvasHeight}
              color="#0a0c10"
            />
            
            {/* Ось Y */}
            <Rect
              x={leftPadding+10}
              y={topPadding}
              width={2}
              height={availableHeight}
              color="white"
            />
            
            {/* Ось X */}
            <Rect
              x={leftPadding - 2}
              y={topPadding + availableHeight}
              width={contentWidth - leftPadding - rightPadding + 10}
              height={2}
              color="white"
            />
            
            {/* Подписи оси Y */}
            {getYAxisLabels().map((label, index) => (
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
                  {/* Столбец */}
                  <Rect
                    x={barX}
                    y={barY}
                    width={barWidth}
                    height={Math.max(0, barHeight)}
                    color={isLargest ? "rgba(255, 215, 0, 0.8)" : "rgba(76, 175, 80, 0.8)"}
                  />
                  
                  {/* Количество активов сверху */}
                  {item.value > 0 && formattedValue && (
                    <Text
                      x={valueTextX}
                      y={barY - 8}
                      text={formattedValue}
                      font={font}
                      color="#FFD700"
                    />
                  )}
                  
                  {/* Название актива снизу */}
                  {displayLabel && (
                    <Text
                      x={labelTextX}
                      y={topPadding + availableHeight + fontSize + 8}
                      text={displayLabel.toUpperCase()}
                      font={font}
                      color="white"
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
              <BarWithLongPress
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
                      <RNText style={styles.label}>Количество:</RNText>
                      <RNText style={[styles.value, styles.gold]}>
                        {selectedAsset.value.toLocaleString('ru-RU')} шт.
                      </RNText>
                    </View>
                    
                    <View style={styles.divider} />
                    
                    <View style={styles.infoRow}>
                      <RNText style={styles.label}>Цена за ед.:</RNText>
                      <RNText style={[styles.value, styles.green]}>
                        {selectedAsset.price.toLocaleString('ru-RU')} ₽
                      </RNText>
                    </View>
                    
                    <View style={styles.divider} />
                    
                    <View style={styles.totalContainer}>
                      <RNText style={styles.totalLabel}>Общая стоимость:</RNText>
                      <View>
                        <RNText style={[styles.totalValue, styles.red]}>
                          {selectedAsset.totalPrice.toLocaleString('ru-RU')} ₽
                        </RNText>
                        <RNText style={styles.totalCompact}>
                          ({formatLargeNumber(selectedAsset.totalPrice)} ₽)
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
                    Закрыть
                  </RNText>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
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
});
