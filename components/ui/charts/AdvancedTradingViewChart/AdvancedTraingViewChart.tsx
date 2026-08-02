import React, { useCallback, useRef, useState } from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons'; // или любой другой набор иконок
import { WebView } from 'react-native-webview';

// Тестовые данные с разными таймфреймами (в секундах)
const generateData = (count = 30, interval = 60) => {
  const data = [];
  const now = Math.floor(Date.now() / 1000);
  let price = 100;
  
  for (let i = count - 1; i >= 0; i--) {
    const change = (Math.random() - 0.5) * 4;
    price = Math.max(price + change, 10);
    data.push({
      time: now - i * interval,
      open: price + (Math.random() - 0.5) * 2,
      high: price + Math.random() * 3,
      low: price - Math.random() * 3,
      close: price
    });
  }
  return data;
};

// Конфигурации таймфреймов
const TIME_FRAMES = [
  { label: '1м', value: 60, seconds: 60 },
  { label: '5м', value: 300, seconds: 300 },
  { label: '15м', value: 900, seconds: 900 },
  { label: '30м', value: 1800, seconds: 1800 },
  { label: '1ч', value: 3600, seconds: 3600 },
  { label: '4ч', value: 14400, seconds: 14400 },
  { label: '1д', value: 86400, seconds: 86400 },
  { label: '1н', value: 604800, seconds: 604800 },
];

// Индикаторы
const INDICATORS = [
  { id: 'sma', label: 'SMA' },
  { id: 'ema', label: 'EMA' },
  { id: 'rsi', label: 'RSI' },
  { id: 'macd', label: 'MACD' },
  { id: 'bollinger', label: 'Bollinger Bands' },
];

// Типы графиков
const CHART_TYPES = [
  { id: 'candlestick', label: 'Свечи' },
  { id: 'line', label: 'Линия' },
  { id: 'bar', label: 'Бары' },
  { id: 'area', label: 'Область' },
];

// Генерируем HTML с полной настройкой
const generateHtml = (timeFrame = 60) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { 
      width: 100%; 
      height: 100%; 
      background-color: #131722; 
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    }
    #chart-container {
      width: 100%;
      height: 100%;
      position: relative;
    }
    #chart {
      width: 100%;
      height: 100%;
    }
    
    /* Индикаторы на графике */
    .indicator-label {
      position: absolute;
      top: 10px;
      left: 10px;
      color: #d1d4dc;
      font-size: 12px;
      background: rgba(19, 23, 34, 0.8);
      padding: 4px 8px;
      border-radius: 4px;
      pointer-events: none;
    }
  </style>
  
  <script src="https://unpkg.com/lightweight-charts@4.1.0/dist/lightweight-charts.standalone.production.js"></script>
</head>
<body>
  <div id="chart-container">
    <div id="chart"></div>
    <div class="indicator-label" id="indicatorLabel">Индикаторы: нет</div>
  </div>
  
  <script>
    window.onerror = function(message, source, lineno, colno, error) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'error',
        message: message,
        line: lineno
      }));
      return true;
    };

    let chart = null;
    let mainSeries = null;
    let indicators = {};
    let currentChartType = 'candlestick';
    let activeIndicators = [];

    function initChart() {
      try {
        if (typeof LightweightCharts === 'undefined') {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'error',
            message: 'Библиотека LightweightCharts не загрузилась!'
          }));
          return;
        }

        const chartOptions = { 
          layout: { 
            textColor: '#d1d4dc', 
            background: { type: 'solid', color: '#131722' } 
          },
          grid: { 
            vertLines: { color: 'rgba(42, 46, 57, 0.2)' }, 
            horzLines: { color: 'rgba(42, 46, 57, 0.2)' } 
          },
          width: window.innerWidth,
          height: window.innerHeight,
          timeScale: {
            timeVisible: true,
            secondsVisible: true,
          }
        };
        
        chart = LightweightCharts.createChart(document.getElementById('chart'), chartOptions);
        
        // Создаем основную серию
        createMainSeries('candlestick');
        
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
        
        window.addEventListener('resize', () => {
          if (chart) {
            chart.resize(window.innerWidth, window.innerHeight);
          }
        });
      } catch (err) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ 
          type: 'error', 
          message: err.message 
        }));
      }
    }

    function createMainSeries(type) {
      if (mainSeries) {
        chart.removeSeries(mainSeries);
        mainSeries = null;
      }

      const seriesOptions = {
        priceFormat: {
          type: 'price',
          precision: 2,
          minMove: 0.01,
        }
      };

      switch(type) {
        case 'candlestick':
          mainSeries = chart.addCandlestickSeries({
            ...seriesOptions,
            upColor: '#26a69a', 
            downColor: '#ef5350', 
            borderVisible: false,
            wickUpColor: '#26a69a', 
            wickDownColor: '#ef5350'
          });
          break;
        case 'line':
          mainSeries = chart.addLineSeries({
            ...seriesOptions,
            color: '#2962FF',
            lineWidth: 2,
          });
          break;
        case 'bar':
          mainSeries = chart.addBarSeries({
            ...seriesOptions,
            upColor: '#26a69a', 
            downColor: '#ef5350',
          });
          break;
        case 'area':
          mainSeries = chart.addAreaSeries({
            ...seriesOptions,
            topColor: 'rgba(41, 98, 255, 0.4)',
            bottomColor: 'rgba(41, 98, 255, 0.0)',
            lineColor: '#2962FF',
            lineWidth: 2,
          });
          break;
        default:
          mainSeries = chart.addCandlestickSeries(seriesOptions);
      }
      
      currentChartType = type;
      return mainSeries;
    }

    function setData(data) {
      if (mainSeries) {
        mainSeries.setData(data);
        chart.timeScale().fitContent();
      }
    }

    function addIndicator(indicatorId) {
      // Удаляем старый индикатор если есть
      if (indicators[indicatorId]) {
        chart.removeSeries(indicators[indicatorId]);
        delete indicators[indicatorId];
        return;
      }

      // Здесь можно добавить логику расчета индикаторов
      // Для примера просто добавляем SMA
      if (indicatorId === 'sma') {
        const smaSeries = chart.addLineSeries({
          color: '#FF9800',
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        // В реальном приложении здесь нужно рассчитать SMA
        indicators[indicatorId] = smaSeries;
      }
    }

    function changeTimeFrame(seconds) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'timeframe_change',
        seconds: seconds
      }));
    }

    // Функции для вызова из React Native
    window.updateChart = function(data, type) {
      if (type && type !== currentChartType) {
        createMainSeries(type);
      }
      if (data) {
        setData(data);
      }
    };

    window.changeChartType = function(type) {
      if (type !== currentChartType) {
        createMainSeries(type);
        // Перерисовываем с текущими данными
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'chart_type_change',
          chartType: type
        }));
      }
    };

    window.toggleIndicator = function(indicatorId) {
      addIndicator(indicatorId);
      const label = document.getElementById('indicatorLabel');
      if (indicators[indicatorId]) {
        label.textContent = \`Индикаторы: \${indicatorId.toUpperCase()}\`;
      } else {
        label.textContent = 'Индикаторы: нет';
      }
    };

    // Инициализация
    window.onload = initChart;
  </script>
</body>
</html>
`;

// Компонент управления
const ChartControls = ({ 
  onTimeFrameChange, 
  onChartTypeChange, 
  onIndicatorToggle,
  activeIndicators,
  currentTimeFrame,
  currentChartType 
}) => {
  const [showTimeFrames, setShowTimeFrames] = useState(false);
  const [showIndicators, setShowIndicators] = useState(false);

  return (
    <View style={styles.controlsContainer}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.controlsScroll}
      >
        {/* Кнопка выбора таймфрейма */}
        <TouchableOpacity 
          style={styles.controlButton}
          onPress={() => setShowTimeFrames(!showTimeFrames)}
        >
          <Icon name="access-time" size={20} color="#d1d4dc" />
          <Text style={styles.controlButtonText}>
            {TIME_FRAMES.find(t => t.seconds === currentTimeFrame)?.label || '1м'}
          </Text>
        </TouchableOpacity>

        {/* Кнопка выбора типа графика */}
        <TouchableOpacity 
          style={styles.controlButton}
          onPress={() => onChartTypeChange(
            CHART_TYPES.find(t => t.id !== currentChartType)?.id || 'candlestick'
          )}
        >
          <Icon name="show-chart" size={20} color="#d1d4dc" />
          <Text style={styles.controlButtonText}>
            {CHART_TYPES.find(t => t.id === currentChartType)?.label || 'Свечи'}
          </Text>
        </TouchableOpacity>

        {/* Кнопка индикаторов */}
        <TouchableOpacity 
          style={[styles.controlButton, activeIndicators.length > 0 && styles.activeButton]}
          onPress={() => setShowIndicators(!showIndicators)}
        >
          <Icon name="trending-up" size={20} color="#d1d4dc" />
          <Text style={styles.controlButtonText}>
            Индикаторы {activeIndicators.length > 0 && `(${activeIndicators.length})`}
          </Text>
        </TouchableOpacity>

        {/* Кнопка сброса */}
        <TouchableOpacity 
          style={styles.controlButton}
          onPress={() => {
            // Сброс всех настроек
            onTimeFrameChange(60);
            onChartTypeChange('candlestick');
            activeIndicators.forEach(ind => onIndicatorToggle(ind));
          }}
        >
          <Icon name="refresh" size={20} color="#d1d4dc" />
          <Text style={styles.controlButtonText}>Сброс</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Модалка таймфреймов */}
      <Modal
        visible={showTimeFrames}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimeFrames(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowTimeFrames(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Выберите таймфрейм</Text>
            {TIME_FRAMES.map((tf) => (
              <TouchableOpacity
                key={tf.value}
                style={[
                  styles.modalItem,
                  currentTimeFrame === tf.seconds && styles.modalItemActive
                ]}
                onPress={() => {
                  onTimeFrameChange(tf.seconds);
                  setShowTimeFrames(false);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  currentTimeFrame === tf.seconds && styles.modalItemTextActive
                ]}>
                  {tf.label}
                </Text>
                {currentTimeFrame === tf.seconds && (
                  <Icon name="check" size={20} color="#2962FF" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Модалка индикаторов */}
      <Modal
        visible={showIndicators}
        transparent
        animationType="slide"
        onRequestClose={() => setShowIndicators(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowIndicators(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Индикаторы</Text>
            {INDICATORS.map((ind) => (
              <TouchableOpacity
                key={ind.id}
                style={[
                  styles.modalItem,
                  activeIndicators.includes(ind.id) && styles.modalItemActive
                ]}
                onPress={() => {
                  onIndicatorToggle(ind.id);
                }}
              >
                <Text style={[
                  styles.modalItemText,
                  activeIndicators.includes(ind.id) && styles.modalItemTextActive
                ]}>
                  {ind.label}
                </Text>
                {activeIndicators.includes(ind.id) && (
                  <Icon name="check" size={20} color="#2962FF" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

// Основной компонент
export default function AdvancedTradingViewWidgetChart({ data, symbol = 'BTC/USD' }) {
  const webViewRef = useRef<WebView>(null);
  const [currentTimeFrame, setCurrentTimeFrame] = useState(60);
  const [currentChartType, setCurrentChartType] = useState('candlestick');
  const [activeIndicators, setActiveIndicators] = useState([]);
  const [chartData, setChartData] = useState([]);

  // Генерируем данные при изменении таймфрейма
  React.useEffect(() => {
    const newData = data && data.length > 0 ? data : generateData(50, currentTimeFrame);
    const formatted = newData.map(item => ({
      time: typeof item.time === 'number' ? 
        (item.time > 1000000000000 ? Math.floor(item.time / 1000) : item.time) : 
        Math.floor(new Date(item.time).getTime() / 1000),
      open: Number(item.open),
      high: Number(item.high),
      low: Number(item.low),
      close: Number(item.close)
    })).sort((a, b) => a.time - b.time);
    
    setChartData(formatted);
  }, [data, currentTimeFrame]);

  const handleTimeFrameChange = useCallback((seconds) => {
    setCurrentTimeFrame(seconds);
    // Обновляем данные
    const newData = generateData(50, seconds);
    const formatted = newData.map(item => ({
      time: Math.floor(item.time),
      open: Number(item.open),
      high: Number(item.high),
      low: Number(item.low),
      close: Number(item.close)
    }));
    setChartData(formatted);
    
    // Отправляем в WebView
    const jsCode = `
      if (window.chart) {
        const data = ${JSON.stringify(formatted)};
        window.updateChart(data, '${currentChartType}');
      }
      true;
    `;
    webViewRef.current?.injectJavaScript(jsCode);
  }, [currentChartType]);

  const handleChartTypeChange = useCallback((type) => {
    setCurrentChartType(type);
    const jsCode = `
      if (window.chart) {
        window.changeChartType('${type}');
        const data = window.mainSeries ? null : ${JSON.stringify(chartData)};
        if (data) {
          window.updateChart(data, '${type}');
        }
      }
      true;
    `;
    webViewRef.current?.injectJavaScript(jsCode);
  }, [chartData]);

  const handleIndicatorToggle = useCallback((indicatorId) => {
    setActiveIndicators(prev => {
      const newIndicators = prev.includes(indicatorId) 
        ? prev.filter(id => id !== indicatorId)
        : [...prev, indicatorId];
      
      // Отправляем в WebView
      const jsCode = `
        if (window.chart) {
          window.toggleIndicator('${indicatorId}');
        }
        true;
      `;
      webViewRef.current?.injectJavaScript(jsCode);
      
      return newIndicators;
    });
  }, []);

  const onMessage = useCallback((event) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data);
      console.log('📨 Сообщение из WebView:', payload);
      
      if (payload.type === 'ready') {
        // Отправляем данные в WebView
        const jsCode = `
          if (window.chart) {
            window.updateChart(${JSON.stringify(chartData)}, '${currentChartType}');
          }
          true;
        `;
        webViewRef.current?.injectJavaScript(jsCode);
      } else if (payload.type === 'error') {
        console.error("❌ ОШИБКА В WEBVIEW:", payload.message);
      } else if (payload.type === 'timeframe_change') {
        // Если нужно изменить таймфрейм из WebView
        handleTimeFrameChange(payload.seconds);
      }
    } catch (e) {
      console.log("Получено сообщение:", event.nativeEvent.data);
    }
  }, [chartData, currentChartType, handleTimeFrameChange]);

  return (
    <View style={styles.container}>
      <ChartControls 
        onTimeFrameChange={handleTimeFrameChange}
        onChartTypeChange={handleChartTypeChange}
        onIndicatorToggle={handleIndicatorToggle}
        activeIndicators={activeIndicators}
        currentTimeFrame={currentTimeFrame}
        currentChartType={currentChartType}
      />
      <View style={styles.chartContainer}>
        <WebView 
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: generateHtml(currentTimeFrame) }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          onMessage={onMessage}
          style={styles.webview}
          cacheEnabled={true}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#131722',
  },
  controlsContainer: {
    backgroundColor: '#1e222d',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2e39',
    paddingVertical: 8,
    zIndex: 10,
  },
  controlsScroll: {
    paddingHorizontal: 8,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2e39',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginHorizontal: 4,
    gap: 6,
  },
  controlButtonText: {
    color: '#d1d4dc',
    fontSize: 13,
    fontWeight: '500',
  },
  activeButton: {
    backgroundColor: '#2962FF',
  },
  chartContainer: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: '#131722',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1e222d',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 30,
    maxHeight: '60%',
  },
  modalTitle: {
    color: '#d1d4dc',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2e39',
  },
  modalItemActive: {
    backgroundColor: 'rgba(41, 98, 255, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  modalItemText: {
    color: '#d1d4dc',
    fontSize: 16,
  },
  modalItemTextActive: {
    color: '#2962FF',
    fontWeight: 'bold',
  },
});
