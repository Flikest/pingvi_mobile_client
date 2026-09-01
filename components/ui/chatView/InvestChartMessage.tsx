import { Ionicons } from '@expo/vector-icons';
import React, { memo, useMemo, useState } from 'react';
import {
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { CandleDataset } from '../../../dto/dto';
import { Chart } from '../charts/Chart';


const PREVIEW_HEIGHT = 400;

interface InvestChartMessageProps {
  data: CandleDataset[];
  chartType: string;
  symbol?: string;
  timeframe?: string;
  uponReachingLeftEdge?: () => CandleDataset[];
  onDataUpdate?: (newData: CandleDataset[]) => void;
}

const InvestChartMessageComponent = ({ 
  data, 
  chartType, 
  symbol = 'BTC/USDT',
  timeframe = '1h',
  uponReachingLeftEdge = () => [],
  onDataUpdate
}: InvestChartMessageProps) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const priceInfo = useMemo(() => {
    if (!data || data.length === 0) {
      return { lastPrice: 0, priceChange: '0.00' };
    }
    
    const lastPrice = data[data.length - 1]?.close || 0;
    const firstPrice = data[0]?.close || 0;
    const priceChange = ((lastPrice - firstPrice) / firstPrice * 100).toFixed(2);
    
    return { lastPrice, priceChange };
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <View style={styles.placeholderContainer}>
        <Ionicons name="bar-chart-outline" size={32} color="#666" />
        <Text style={styles.placeholderText}>Нет данных для графика</Text>
      </View>
    );
  }

  const { lastPrice, priceChange } = priceInfo;
  const isPositive = parseFloat(priceChange) >= 0;

  return (
    <>
      <TouchableOpacity 
        style={styles.previewContainer}
        onPress={() => setIsFullscreen(true)}
        activeOpacity={0.8}
      >
        <View style={styles.previewHeader}>
          <View style={styles.symbolContainer}>
            <Text style={styles.symbolText}>{symbol}</Text>
            <Text style={styles.timeframeText}>{timeframe}</Text>
          </View>
          <View style={styles.priceContainer}>
            <Text style={styles.priceText}>${lastPrice.toFixed(2)}</Text>
            <Text style={[
              styles.changeText,
              { color: isPositive ? '#4CAF50' : '#FF6B6B' }
            ]}>
              {isPositive ? '+' : ''}{priceChange}%
            </Text>
          </View>
        </View>

        <View style={styles.previewChart}>
          <Chart 
            data={data} 
            chartType={chartType} 
            uponReachingLeftEdge={uponReachingLeftEdge}
            onDataUpdate={onDataUpdate}
          />
        </View>
      </TouchableOpacity>

      <Modal
        visible={isFullscreen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsFullscreen(false)}
      >
        <SafeAreaView style={styles.fullscreenContainer}>
          <View style={styles.fullscreenHeader}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setIsFullscreen(false)}
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
            
            <View style={styles.fullscreenInfo}>
              <Text style={styles.fullscreenSymbol}>{symbol}</Text>
              <Text style={styles.fullscreenTimeframe}>{timeframe}</Text>
            </View>
            
            <View style={styles.fullscreenPrice}>
              <Text style={styles.fullscreenPriceText}>
                ${lastPrice.toFixed(2)}
              </Text>
              <Text style={[
                styles.fullscreenChangeText,
                { color: isPositive ? '#4CAF50' : '#FF6B6B' }
              ]}>
                {isPositive ? '+' : ''}{priceChange}%
              </Text>
            </View>
          </View>

          <GestureHandlerRootView style={styles.fullscreenChartWrapper}>
            <View style={styles.fullscreenChart}>
              <Chart 
                data={data} 
                chartType={chartType}
                uponReachingLeftEdge={uponReachingLeftEdge}
                onDataUpdate={onDataUpdate}
              />
            </View>
          </GestureHandlerRootView>
        </SafeAreaView>
      </Modal>
    </>
  );
};


InvestChartMessageComponent.displayName = 'InvestChartMessage';

export const InvestChartMessage = memo(InvestChartMessageComponent, (prevProps, nextProps) => {
  if (prevProps.data !== nextProps.data) return false;
  if (prevProps.chartType !== nextProps.chartType) return false;
  if (prevProps.symbol !== nextProps.symbol) return false;
  if (prevProps.timeframe !== nextProps.timeframe) return false;
  return true;
});

InvestChartMessage.displayName = 'Memo(InvestChartMessage)';

const styles = StyleSheet.create({
  previewContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    overflow: 'hidden',
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    width: '100%', // Гарантируем полную ширину
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#222',
    width: '100%',
  },
  symbolContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  symbolText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  timeframeText: {
    color: '#888',
    fontSize: 12,
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  changeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  previewChart: {
    height: PREVIEW_HEIGHT,
    width: '100%', // Полная ширина
    backgroundColor: '#0a0a0a',
  },
  
  fullscreenContainer: {
    flex: 1,
    backgroundColor: '#000',
    width: '100%',
  },
  fullscreenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: 'rgba(0,0,0,0.95)',
    borderBottomWidth: 1,
    borderBottomColor: '#222',
    minHeight: 56,
    width: '100%',
  },
  closeButton: {
    padding: 4,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenInfo: {
    alignItems: 'center',
    gap: 2,
    flex: 1,
  },
  fullscreenSymbol: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  fullscreenTimeframe: {
    color: '#888',
    fontSize: 12,
  },
  fullscreenPrice: {
    alignItems: 'flex-end',
  },
  fullscreenPriceText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  fullscreenChangeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  fullscreenChartWrapper: {
    flex: 1,
    width: '100%', // Полная ширина
    backgroundColor: '#0a0a0a',
  },
  fullscreenChart: {
    flex: 1,
    width: '100%', // Полная ширина
    backgroundColor: '#0a0a0a',
  },
  placeholderContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 120,
    marginVertical: 4,
    width: '100%',
  },
  placeholderText: {
    color: '#666',
    fontSize: 14,
  },
});
