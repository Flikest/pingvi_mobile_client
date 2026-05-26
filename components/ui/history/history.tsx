import { History, Operation } from "@/dto/dto";
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SvgUri } from 'react-native-svg';

dayjs.locale('en');

const mockData: History[] = [
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 45.67,
    operation: Operation.buy,
    quantity: 23,
    total: 1050.41,
    date: "2024-01-01T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 78.23,
    operation: Operation.sell,
    quantity: 12,
    total: 938.76,
    date: "2024-01-02T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 34.89,
    operation: Operation.buy,
    quantity: 45,
    total: 1570.05,
    date: "2024-01-03T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 92.15,
    operation: Operation.buy,
    quantity: 8,
    total: 737.20,
    date: "2024-01-04T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 56.78,
    operation: Operation.buy,
    quantity: 31,
    total: 1760.18,
    date: "2024-01-05T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 23.45,
    operation: Operation.buy,
    quantity: 67,
    total: 1571.15,
    date: "2024-01-06T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 89.12,
    operation: Operation.sell,
    quantity: 15,
    total: 1336.80,
    date: "2024-01-07T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 67.89,
    operation: Operation.buy,
    quantity: 28,
    total: 1900.92,
    date: "2024-01-08T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 41.23,
    operation: Operation.sell,
    quantity: 52,
    total: 2143.96,
    date: "2024-01-09T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 73.45,
    operation: Operation.buy,
    quantity: 19,
    total: 1395.55,
    date: "2024-01-10T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 28.90,
    operation: Operation.sell,
    quantity: 41,
    total: 1184.90,
    date: "2024-01-11T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 95.67,
    operation: Operation.buy,
    quantity: 7,
    total: 669.69,
    date: "2024-01-12T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 52.34,
    operation: Operation.buy,
    quantity: 33,
    total: 1727.22,
    date: "2024-01-13T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 38.76,
    operation: Operation.sell,
    quantity: 58,
    total: 2248.08,
    date: "2024-01-14T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 81.23,
    operation: Operation.buy,
    quantity: 14,
    total: 1137.22,
    date: "2024-01-15T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 63.45,
    operation: Operation.sell,
    quantity: 26,
    total: 1649.70,
    date: "2024-01-16T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 47.89,
    operation: Operation.buy,
    quantity: 37,
    total: 1771.93,
    date: "2024-01-17T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 84.56,
    operation: Operation.sell,
    quantity: 11,
    total: 930.16,
    date: "2024-01-18T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 32.67,
    operation: Operation.buy,
    quantity: 49,
    total: 1600.83,
    date: "2024-01-19T10:30:00.000Z"
  },
  {
    acquired_asset: "BTC",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
    price: 71.23,
    operation: Operation.sell,
    quantity: 22,
    total: 1567.06,
    date: "2024-01-20T10:30:00.000Z"
  }
]

const groupByDate = (data: History[]) => {
  const groups: { [key: string]: History[] } = {};
  
  data.forEach(item => {
    const dateKey = dayjs(item.date).format('YYYY-MM-DD');
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(item);
  });
  
  return Object.entries(groups).sort((a, b) => 
    dayjs(b[0]).unix() - dayjs(a[0]).unix()
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#0a0c10',
    marginBottom: 90
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
  },

  dateSection: {
    marginBottom: 24,
  },

  dateHeader: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },

  dateTitle: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    fontWeight: '500',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },

  cardWrapper: {
    marginBottom: 8,
    borderRadius: 20,
    backgroundColor: '#14181f',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },

  cardContent: {
    padding: 16,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  assetContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  logoContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },

  assetInfo: {
    flex: 1,
  },

  assetName: {
    fontSize: 18,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '600',
    letterSpacing: 0.3,
    marginBottom: 4,
  },

  operationBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },

  operationText: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600',
  },

  totalValue: {
    fontSize: 20,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '700',
  },

  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },

  detailColumn: {
    flex: 1,
    alignItems: 'center',
  },

  detailColumnLeft: {
    alignItems: 'flex-start',
  },

  detailColumnRight: {
    alignItems: 'flex-end',
  },

  detailLabel: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },

  detailValue: {
    fontSize: 15,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '500',
  },

  priceValue: {
    color: '#4ecdc4',
  },

  quantityValue: {
    color: '#c2a521',
  },

  timeValue: {
    fontSize: 14,
    color: '#6b7280',
  },

  divider: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginHorizontal: 8,
  },

  title: {
    fontFamily: "MyCustomFont",
    textTransform: "uppercase",
    textAlign: "center",
    color: "#FFFF",
    fontSize: 30
  },
});

export function HistoryView() {
  const groupedData = groupByDate(mockData);

  const formatDateHeader = (dateKey: string) => {
    const date = dayjs(dateKey);
    const today = dayjs();
    const yesterday = dayjs().subtract(1, 'day');
    
    if (date.isSame(today, 'day')) {
      return 'TODAY';
    } else if (date.isSame(yesterday, 'day')) {
      return 'YESTERDAY';
    } else {
      return date.format('D MMMM YYYY').toUpperCase();
    }
  };

  return (
    <View style={styles.mainContainer}>
      <Text style={styles.title}>history</Text>
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {groupedData.map(([dateKey, items]) => {
          return (
            <View key={dateKey} style={styles.dateSection}>
              <View style={styles.dateHeader}>
                <Text style={styles.dateTitle}>
                  {formatDateHeader(dateKey)}
                </Text>
              </View>

              {items.map((data, index) => (
                <HistoryCard key={`${data.date}-${index}`} data={data} />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function HistoryCard(props: { data: History }) {
  const { data } = props;
  
  const getOperationColors = () => {
    if (data.operation === Operation.buy) {
      return {
        bg: 'rgba(78, 205, 196, 0.1)',
        text: '#4ecdc4',
      };
    } else {
      return {
        bg: 'rgba(255, 107, 107, 0.1)',
        text: '#ff6b6b',
      };
    }
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('ru-RU', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  const formatTime = (dateString: string) => {
    return dayjs(dateString).format('HH:mm');
  };

  const totalValue = data.quantity * data.price;
  const operationColors = getOperationColors();

  return (
    <View style={styles.cardWrapper}>
      <View style={styles.cardContent}>
        {/* Верхняя строка с активом и суммой */}
        <View style={styles.row}>
          <View style={styles.assetContainer}>
            <View style={styles.logoContainer}>
              <SvgUri 
                uri={data.logo} 
                width={28} 
                height={28}
              />
            </View>
            
            <View style={styles.assetInfo}>
              <Text style={styles.assetName}>
                {data.acquired_asset}
              </Text>
              
              <View style={[styles.operationBadge, { backgroundColor: operationColors.bg }]}>
                <Text style={[styles.operationText, { color: operationColors.text }]}>
                  {data.operation === Operation.buy ? 'buy' : 'sell'}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.totalValue}>
            ${formatNumber(totalValue)}
          </Text>
        </View>

        {/* Нижняя строка с деталями */}
        <View style={styles.detailsGrid}>
          {/* Цена */}
          <View style={[styles.detailColumn, styles.detailColumnLeft]}>
            <Text style={styles.detailLabel}>price</Text>
            <Text style={[styles.detailValue, styles.priceValue]}>
              ${formatNumber(data.price)}
            </Text>
          </View>

          {/* Вертикальный разделитель */}
          <View style={styles.divider} />

          {/* Количество */}
          <View style={styles.detailColumn}>
            <Text style={styles.detailLabel}>quantity</Text>
            <Text style={[styles.detailValue, styles.quantityValue]}>
              {formatNumber(data.quantity)}
            </Text>
          </View>

          {/* Вертикальный разделитель */}
          <View style={styles.divider} />

          {/* Время */}
          <View style={[styles.detailColumn, styles.detailColumnRight]}>
            <Text style={styles.detailLabel}>time</Text>
            <Text style={[styles.detailValue, styles.timeValue]}>
              {formatTime(data.date)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
