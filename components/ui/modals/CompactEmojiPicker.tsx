// CompactEmojiPicker.tsx - компактный пикер для быстрых реакций.
//
// Раньше при открытии рендерились ВСЕ ~1900 эмодзи (простой map по категориям), плюс
// каждая категория сохраняла позицию через onLayout в стейте, а каждый скролл вызывал
// полный ре-рендер. Сейчас — один виртуализированный FlatList «плоских» строк
// (заголовок категории / ряд эмодзи) с getItemLayout и стабильными колбэками.

import { Emoji, EmojiCategory } from '@/dto/emojiPicker';
import AntDesign from '@expo/vector-icons/AntDesign';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import LottieView from 'lottie-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
    Dimensions,
    FlatList,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import {
    buildEmojiView,
    buildRowLayouts,
    indexOfCategory,
    PickerRowItem,
} from './emojiPickerData';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const POPUP_WIDTH = 260;
const POPUP_HEIGHT = 320;
const GRID_PADDING_X = 8;
const EMOJI_SIZE = 36;
const EMOJI_GAP = 2;

// Сколько эмодзи помещается в один ряд попапа.
const EMOJI_COLUMNS = Math.max(
    1,
    Math.floor((POPUP_WIDTH - GRID_PADDING_X * 2 + EMOJI_GAP) / (EMOJI_SIZE + EMOJI_GAP)),
);

// Данные/раскладка статичны — собираются один раз при загрузке модуля.
const EMOJI_VIEW = buildEmojiView(EMOJI_COLUMNS);
const EMOJI_ROW_LAYOUTS = buildRowLayouts(EMOJI_VIEW.rows, EMOJI_SIZE);

// ПРАВИЛЬНЫЕ иконки для категорий (и ключи манифеста, и короткие ключи)
const categoryIcons: Record<string, any> = {
    smileys_emotion: AntDesign,
    smileys: AntDesign,
    people_body: Ionicons,
    people: Ionicons,
    animals_nature: MaterialCommunityIcons,
    animals: MaterialCommunityIcons,
    food_drink: MaterialCommunityIcons,
    food: MaterialCommunityIcons,
    activities: MaterialCommunityIcons,
    travel_places: Ionicons,
    travel: Ionicons,
    objects: MaterialCommunityIcons,
    symbols: MaterialCommunityIcons,
    flags: FontAwesome6,
};

const categoryIconNames: Record<string, string> = {
    smileys_emotion: 'smile',
    smileys: 'smile',
    people_body: 'people',
    people: 'people',
    animals_nature: 'paw',
    animals: 'paw',
    food_drink: 'food',
    food: 'food',
    activities: 'run',
    travel_places: 'location',
    travel: 'location',
    objects: 'shape',
    symbols: 'alpha',
    flags: 'flag',
};

/** Стабильный извлекатель ключей (не создаётся на каждый рендер). */
const compactRowKeyExtractor = (item: PickerRowItem, index: number) =>
    item.type === 'header' ? `h-${item.slug}` : `r-${item.slug}-${index}`;

/** Точные длины/смещения строк — корректный скролл и окно виртуализации. */
const compactGetItemLayout = (data: unknown, index: number) => {
    const layout = EMOJI_ROW_LAYOUTS[index];
    if (!layout) return { length: 0, offset: 0, index };
    return { length: layout.length, offset: layout.offset, index };
};

interface CompactEmojiPickerProps {
    visible: boolean;
    onSelect: (emoji: string) => void;
    onClose: () => void;
    position: { x: number; y: number };
}

export const CompactEmojiPicker: React.FC<CompactEmojiPickerProps> = ({
    visible,
    onSelect,
    onClose,
    position,
}) => {
    // ВСЕ хуки объявляются до `if (!visible) return null`.
    const [selectedCategory, setSelectedCategory] = useState<string>('');
    const flatListRef = useRef<FlatList<any>>(null);
    const categoryScrollRef = useRef<ScrollView>(null);

    const categories = EMOJI_VIEW.categories;
    const rows = EMOJI_VIEW.rows;

    // Устанавливаем первую категорию
    useEffect(() => {
        if (categories.length > 0 && !selectedCategory) {
            setSelectedCategory(categories[0].slug);
        }
    }, [categories, selectedCategory]);

    // --- Стабильные колбэки: читают актуальные значения через refs ---
    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const currentCategoryRef = useRef(selectedCategory);
    currentCategoryRef.current = selectedCategory;

    // Рендер строки: заголовок категории или ряд эмодзи.
    const renderRowRef = useRef<((info: { item: PickerRowItem; index: number }) => any) | null>(null);
    if (!renderRowRef.current) {
        renderRowRef.current = ({ item }: { item: PickerRowItem }) => {
            if (item.type === 'header') {
                return (
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>{item.name}</Text>
                    </View>
                );
            }

            return (
                <View style={styles.gridRow}>
                    {item.items.map((it, emojiIndex) => {
                        const emoji = it as Emoji;
                        return (
                            <TouchableOpacity
                                key={emoji.code || emoji.slug || `e-${emojiIndex}`}
                                style={styles.emojiBtn}
                                activeOpacity={0.7}
                                onPress={() => {
                                    onSelectRef.current(emoji.emoji);
                                    onCloseRef.current();
                                }}
                            >
                                {emoji.lottie_url ? (
                                    <LottieView
                                        source={{ uri: emoji.lottie_url! }}
                                        style={styles.lottie}
                                        autoPlay
                                        loop
                                    />
                                ) : (
                                    <Text style={styles.emojiText}>{emoji.emoji}</Text>
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
            );
        };
    }

    // Обновление активной категории по видимым строкам (без ручной математики скролла).
    const onViewableRef = useRef<((info: any) => void) | null>(null);
    if (!onViewableRef.current) {
        onViewableRef.current = (info: any) => {
            const viewable = info?.viewableItems;
            if (!viewable || viewable.length === 0) return;
            const slug = viewable[0]?.item?.slug;
            if (slug && slug !== currentCategoryRef.current) {
                currentCategoryRef.current = slug;
                setSelectedCategory(slug);
                scrollToCategoryInHeader(slug);
            }
        };
    }

    if (!visible) return null;

    // --- Не хуки: могут быть объявлены до или после раннего выхода ---
    function scrollToCategoryInHeader(categorySlug: string) {
        const index = indexOfCategory(categories, categorySlug);
        if (index !== -1 && categoryScrollRef.current) {
            const buttonWidth = 36;
            const gap = 6;
            const padding = 12;
            const offset = index * (buttonWidth + gap) - padding + 10;
            categoryScrollRef.current.scrollTo({
                x: Math.max(0, offset),
                animated: true,
            });
        }
    }

    // Выбор категории по тапу на вкладку — точный скролл за счёт getItemLayout
    function handleCategorySelect(slug: string) {
        currentCategoryRef.current = slug;
        setSelectedCategory(slug);
        const index = EMOJI_VIEW.headerIndexBySlug[slug];
        if (index !== undefined && flatListRef.current) {
            flatListRef.current.scrollToIndex({
                index,
                animated: true,
                viewPosition: 0,
            });
        }
        scrollToCategoryInHeader(slug);
    }

    const renderCategoryTab = ({ item }: { item: EmojiCategory }) => {
        const IconComponent = categoryIcons[item.slug] || AntDesign;
        const iconName = categoryIconNames[item.slug] || 'smile';
        const isActive = selectedCategory === item.slug;

        return (
            <TouchableOpacity
                onPress={() => handleCategorySelect(item.slug)}
                style={[styles.catTab, isActive && styles.catTabActive]}
            >
                <IconComponent
                    name={iconName}
                    size={18}
                    color={isActive ? '#fff' : '#707579'}
                />
            </TouchableOpacity>
        );
    };

    // Позиционирование попапа
    let left = position.x;
    let top = position.y - 10;

    if (left + POPUP_WIDTH > SCREEN_WIDTH - 10) {
        left = SCREEN_WIDTH - POPUP_WIDTH - 10;
    }
    if (left < 10) {
        left = 10;
    }
    if (top + POPUP_HEIGHT > SCREEN_HEIGHT - 20) {
        top = SCREEN_HEIGHT - POPUP_HEIGHT - 20;
    }
    if (top < 20) {
        top = 20;
    }

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType='fade'
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback onPress={e => e.stopPropagation()}>
                        <View style={[styles.container, {
                            width: POPUP_WIDTH,
                            height: POPUP_HEIGHT,
                            left,
                            top,
                        }]}>
                            {/* Треугольник */}
                            <View style={styles.triangle} />

                            {/* Шапка с категориями */}
                            <ScrollView
                                ref={categoryScrollRef}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={styles.categoriesWrapper}
                                contentContainerStyle={styles.categoriesContent}
                            >
                                {categories.map(cat => (
                                    <React.Fragment key={cat.slug}>
                                        {renderCategoryTab({ item: cat })}
                                    </React.Fragment>
                                ))}
                            </ScrollView>

                            {/* Виртуализированный список эмодзи */}
                            <FlatList
                                ref={flatListRef}
                                data={rows}
                                renderItem={renderRowRef.current as any}
                                keyExtractor={compactRowKeyExtractor}
                                showsVerticalScrollIndicator={false}
                                style={styles.listView}
                                contentContainerStyle={styles.list}
                                getItemLayout={compactGetItemLayout}
                                onViewableItemsChanged={onViewableRef.current as any}
                                viewabilityConfig={{
                                    itemVisiblePercentThreshold: 30,
                                    minimumViewTime: 100,
                                }}
                                onScrollToIndexFailed={() => {
                                    setTimeout(() => {
                                        flatListRef.current?.scrollToIndex({
                                            index: 0,
                                            animated: true,
                                        });
                                    }, 100);
                                }}
                                bounces={false}
                                nestedScrollEnabled={true}
                                initialNumToRender={Math.min(rows.length, 24)}
                                maxToRenderPerBatch={16}
                                windowSize={3}
                            />
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    container: {
        position: 'absolute',
        backgroundColor: '#17212b',
        borderRadius: 14,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 12,
        borderWidth: 0.5,
        borderColor: 'rgba(255,255,255,0.05)',
    },
    triangle: {
        position: 'absolute',
        top: -6,
        left: 24,
        width: 0,
        height: 0,
        borderLeftWidth: 6,
        borderRightWidth: 6,
        borderBottomWidth: 6,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: '#17212b',
        zIndex: 1,
    },
    categoriesWrapper: {
        maxHeight: 44,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255,255,255,0.06)',
        backgroundColor: '#17212b',
        flexGrow: 0,
    },
    categoriesContent: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        alignItems: 'center',
    },
    catTab: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
        marginHorizontal: 3,
    },
    catTabActive: {
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderWidth: 1.5,
        borderColor: '#FFD93D',
    },
    listView: {
        flex: 1,
    },
    // Вертикальные отступы учитываются в EMOJI_ROW_LAYOUTS (getItemLayout) —
    // здесь только горизонтальные, чтобы расчёт совпадал с раскладкой.
    list: {
        paddingLeft: 8,
        paddingRight: 8,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 4,
        paddingBottom: 4,
        marginLeft: 2,
    },
    sectionTitle: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    gridRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        gap: EMOJI_GAP,
    },
    emojiBtn: {
        width: EMOJI_SIZE,
        height: EMOJI_SIZE,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 6,
        margin: 1,
    },
    emojiText: {
        fontSize: 20,
    },
    lottie: {
        width: 26,
        height: 26,
    },
});
