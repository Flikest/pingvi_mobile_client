import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SvgUri } from 'react-native-svg';
import { History, Operation, SearchedAsset, SearchedAssetGroup } from '../../../dto/dto';

/**
 * SearchAssetsModal - окно поиска актива, открывается по нажатию на input
 * поиска в кошельке (app/wallet.tsx).
 *
 * Пока в поиске пусто - показывается история: последние 5 операций.
 * Как только пользователь начал писать и перестал (debounce) - подгружаются
 * активы с сервера, сгруппированные по типу ("stop" / "futures").
 *
 * TODO: когда бэкенд будет готов, заменить заглушки (mockHistory,
 * searchAssets) на реальные вызовы к api.
 */

interface SearchAssetsModalProps {
    visible: boolean;
    onClose: () => void;
    /** Вызывается при выборе актива из результатов поиска / истории. */
    onSelectAsset?: (asset: SearchedAsset) => void;
}

/** Debounce: сколько ждём, пока пользователь перестанет печатать. */
const SEARCH_DEBOUNCE_MS = 400;

/** Сколько последних операций показывать в истории. */
const HISTORY_LIMIT = 5;

// TODO: заменить на вызов к api (последние операции пользователя)
const mockHistory: History[] = [
    {
        acquired_asset: "BTC",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
        price: 67450.32,
        operation: Operation.buy,
        quantity: 0.05,
        total: 3372.52,
        date: dayjs().subtract(2, 'hour').toISOString(),
    },
    {
        acquired_asset: "ETH",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/ae104848bc4dfbd1458d846211b3f9d0.svg",
        price: 3521.1,
        operation: Operation.sell,
        quantity: 1.2,
        total: 4225.32,
        date: dayjs().subtract(5, 'hour').toISOString(),
    },
    {
        acquired_asset: "SOL",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/35f334c6ccb15a892e2d58794ab141ab.svg",
        price: 148.9,
        operation: Operation.buy,
        quantity: 12,
        total: 1786.8,
        date: dayjs().subtract(1, 'day').toISOString(),
    },
    {
        acquired_asset: "BTC",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
        price: 66120.55,
        operation: Operation.sell,
        quantity: 0.02,
        total: 1322.41,
        date: dayjs().subtract(2, 'day').toISOString(),
    },
    {
        acquired_asset: "HAM",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
        price: 0.00421,
        operation: Operation.buy,
        quantity: 15000,
        total: 63.15,
        date: dayjs().subtract(3, 'day').toISOString(),
    },
    {
        acquired_asset: "DOGE",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
        price: 0.1234,
        operation: Operation.buy,
        quantity: 5000,
        total: 617.0,
        date: dayjs().subtract(4, 'day').toISOString(),
    },
];

// TODO: заменить на вызов к api. Сервер будет возвращать массив вида:
// [{ type: "stop" | "futures", assets: [{ name, icon, p&l, price }] }]
const mockSearchAssets: SearchedAssetGroup[] = [
    {
        type: "spot",
        assets: [
            {
                name: "Bitcoin",
                icon: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
                pnl: 1770.5,
                price: 67450.32,
            },
            {
                name: "BCH",
                icon: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
                pnl: -215.4,
                price: 412.87,
            },
            {
                name: "TON",
                icon: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
                pnl: 88.1,
                price: 5.42,
            },
        ],
    },
    {
        type: "futures",
        assets: [
            {
                name: "ETHUSDT",
                icon: "https://www.bybit.com/bycsi-root/app/assets/token/ae104848bc4dfbd1458d846211b3f9d0.svg",
                pnl: -518.96,
                price: 3521.1,
            },
            {
                name: "SOLUSDT",
                icon: "https://www.bybit.com/bycsi-root/app/assets/token/35f334c6ccb15a892e2d58794ab141ab.svg",
                pnl: -197.12,
                price: 148.9,
            },
            {
                name: "BTCUSDT",
                icon: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
                pnl: 2410.0,
                price: 67450.32,
            },
        ],
    },
];

/**
 * Заглушка запроса поиска к серверу: фильтрует mock-данные по имени актива
 * и имитирует сетевую задержку.
 */
const searchAssets = (query: string): Promise<SearchedAssetGroup[]> =>
    new Promise((resolve) => {
        setTimeout(() => {
            const normalized = query.trim().toLowerCase();
            const result = mockSearchAssets
                .map((group) => ({
                    ...group,
                    assets: group.assets.filter((asset) =>
                        asset.name.toLowerCase().includes(normalized)
                    ),
                }))
                .filter((group) => group.assets.length > 0);
            resolve(result);
        }, 500);
    });

const formatNumber = (num: number) =>
    new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(num);


export function SearchAssetsModal({ visible, onClose, onSelectAsset }: SearchAssetsModalProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [results, setResults] = useState<SearchedAssetGroup[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Последние 5 операций (пока - заглушка, потом придёт с сервера)
    const recentHistory = useMemo(
        () =>
            [...mockHistory]
                .sort((a, b) => dayjs(b.date).valueOf() - dayjs(a.date).valueOf())
                .slice(0, HISTORY_LIMIT),
        []
    );

    // Сброс состояния при каждом открытии модалки
    useEffect(() => {
        if (visible) {
            setSearchQuery('');
            setResults([]);
            setIsLoading(false);
        }
    }, [visible]);

    // Debounce: как только пользователь начал писать и перестал - грузим активы
    useEffect(() => {
        const query = searchQuery.trim();

        if (query.length === 0) {
            setResults([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const timer = setTimeout(async () => {
            const found = await searchAssets(query);
            setResults(found);
            setIsLoading(false);
        }, SEARCH_DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleSelectAsset = useCallback(
        (asset: SearchedAsset) => {
            onSelectAsset?.(asset);
            onClose();
        },
        [onSelectAsset, onClose]
    );

    const handleSelectHistory = useCallback(
        (item: History) => {
            onSelectAsset?.({
                name: item.acquired_asset,
                icon: item.logo,
                pnl: 0,
                price: item.price,
            });
            onClose();
        },
        [onSelectAsset, onClose]
    );

    const isSearching = searchQuery.trim().length > 0;

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            {/* Фон: тап вне карточки - закрывает модалку */}
            <Pressable style={styles.backdrop} onPress={onClose}>
                {/* Карточка: перехватывает тапы, чтобы модалка не закрывалась */}
                <Pressable style={styles.card} onPress={() => {}}>
                    <View style={styles.searchContainer}>
                        <Ionicons name="search-outline" size={18} color="#9096a6" />
                        <TextInput
                            style={styles.searchInput}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="search assets"
                            placeholderTextColor="#474f66"
                            autoCorrect={false}
                            autoFocus
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={6}>
                                <Ionicons name="close-circle" size={18} color="#474f66" />
                            </TouchableOpacity>
                        )}
                    </View>


                    <ScrollView
                        style={styles.listWrapper}
                        contentContainerStyle={styles.listContent}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {isLoading ? (
                            <View style={styles.stateContainer}>
                                <ActivityIndicator size="small" color="#4ecdc4" />
                                <Text style={styles.stateText}>searching...</Text>
                            </View>
                        ) : isSearching ? (
                            results.length === 0 ? (
                                <View style={styles.stateContainer}>
                                    <Text style={styles.stateText}>nothing found</Text>
                                </View>
                            ) : (
                                results.map((group) => (
                                    <View key={group.type} style={styles.group}>
                                        <Text style={styles.groupTitle}>{group.type}</Text>
                                        {group.assets.map((asset) => (
                                            <TouchableOpacity
                                                key={`${group.type}-${asset.name}`}
                                                style={styles.assetRow}
                                                activeOpacity={0.7}
                                                onPress={() => handleSelectAsset(asset)}
                                            >
                                                <View style={styles.logoContainer}>
                                                    <SvgUri uri={asset.icon} width={28} height={28} />
                                                </View>
                                                <Text style={styles.assetName}>{asset.name}</Text>
                                                <View style={styles.assetRight}>
                                                    <Text
                                                        style={[
                                                            styles.assetPnl,
                                                            {
                                                                color:
                                                                    asset.pnl >= 0
                                                                        ? '#4ecdc4'
                                                                        : '#ff6b6b',
                                                            },
                                                        ]}
                                                    >
                                                        {asset.pnl >= 0 ? '+' : ''}
                                                        {formatNumber(asset.pnl)}$
                                                    </Text>
                                                    <Text style={styles.assetPrice}>
                                                        {formatNumber(asset.price)}$
                                                    </Text>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                ))
                            )
                        ) : (
                            <View style={styles.group}>
                                <Text style={styles.groupTitle}>last operations</Text>
                                {recentHistory.map((item, index) => (
                                    <TouchableOpacity
                                        key={`${item.date}-${index}`}
                                        style={styles.assetRow}
                                        activeOpacity={0.7}
                                        onPress={() => handleSelectHistory(item)}
                                    >
                                        <View style={styles.logoContainer}>
                                            <SvgUri uri={item.logo} width={28} height={28} />
                                        </View>
                                        <View style={styles.historyInfo}>
                                            <Text style={styles.assetName}>
                                                {item.acquired_asset}
                                            </Text>
                                            <Text style={styles.historyMeta}>
                                                {item.operation === Operation.buy ? 'buy' : 'sell'}{' '}
                                                · {formatNumber(item.quantity)} ·{' '}
                                                {dayjs(item.date).format('HH:mm')}
                                            </Text>
                                        </View>
                                        <Text style={styles.historyTotal}>
                                            {formatNumber(item.total)}$
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </ScrollView>
                </Pressable>
            </Pressable>
        </Modal>
    );
}


const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'flex-start',
    },

    card: {
        marginTop: 60,
        marginHorizontal: 12,
        maxHeight: '80%',
        borderRadius: 20,
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        paddingBottom: 8,
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    searchInput: {
        flex: 1,
        marginHorizontal: 8,
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        fontSize: 14,
        padding: 0,
    },

    listWrapper: {
        paddingHorizontal: 12,
    },

    listContent: {
        paddingBottom: 12,
    },

    stateContainer: {
        alignItems: 'center',
        paddingTop: 40,
        gap: 10,
    },

    stateText: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 14,
    },

    group: {
        marginBottom: 8,
    },

    groupTitle: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
        paddingHorizontal: 4,
    },

    assetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 4,
        borderRadius: 14,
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

    assetName: {
        flex: 1,
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        fontSize: 16,
        letterSpacing: 0.3,
    },

    historyInfo: {
        flex: 1,
    },

    historyMeta: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 12,
        marginTop: 2,
    },

    historyTotal: {
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        fontSize: 15,
    },

    assetRight: {
        alignItems: 'flex-end',
    },

    assetPnl: {
        fontFamily: 'MyCustomFont',
        fontSize: 14,
    },

    assetPrice: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 12,
        marginTop: 2,
    },
});

