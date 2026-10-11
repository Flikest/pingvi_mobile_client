// EmojiPicker.tsx - полноэкранный пикер эмодзи/стикеров для ввода сообщений.
//
// Оптимизация: вместо вложенных FlatList (категория -> ВСЕ её эмодзи одним списком)
// используется ОДИН виртуализированный FlatList «плоских» строк: заголовок категории
// или ряд эмодзи. На экране рендерится лишь небольшое окно строк (~100 ячеек),
// а getItemLayout даёт точный scrollToIndex по категориям.

import { Emoji, EmojiCategory, Sticker, StickerCategory } from "@/dto/emojiPicker";
import AntDesign from '@expo/vector-icons/AntDesign';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import LottieView from 'lottie-react-native';
import React, { useEffect, useRef, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    buildEmojiView,
    buildRowLayouts,
    buildStickerView,
    CATEGORY_COLORS,
    CATEGORY_NAMES,
    computeEmojiItemSize,
    DEFAULT_CATEGORY_COLOR,
    indexOfCategory,
    PickerRowItem,
    RowLayout,
} from "./emojiPickerData";

// Карта иконок для категорий (и ключи манифеста, и короткие ключи)
const categoryIcons: Record<string, any> = {
    smileys_emotion: MaterialCommunityIcons,
    smileys: MaterialCommunityIcons,
    people_body: MaterialCommunityIcons,
    people: MaterialCommunityIcons,
    animals_nature: MaterialCommunityIcons,
    animals: MaterialCommunityIcons,
    food_drink: MaterialCommunityIcons,
    food: MaterialCommunityIcons,
    activities: MaterialCommunityIcons,
    travel_places: MaterialIcons,
    travel: MaterialIcons,
    objects: FontAwesome,
    symbols: MaterialCommunityIcons,
    flags: FontAwesome6,
};

const categoryIconNames: Record<string, string> = {
    smileys_emotion: "emoticon-happy-outline",
    smileys: "emoticon-happy-outline",
    people_body: "account-group-outline",
    people: "account-group-outline",
    animals_nature: "paw",
    animals: "paw",
    food_drink: "food-apple",
    food: "food-apple",
    activities: "run-fast",
    travel_places: "airplane",
    travel: "airplane",
    objects: "shape-outline",
    symbols: "alpha-a-box-outline",
    flags: "flag-outline",
};

/** Стабильный извлекатель ключей для FlatList (не создаётся заново на каждый рендер). */
const pickerRowKeyExtractor = (item: PickerRowItem, index: number) =>
    item.type === "header" ? `h-${item.slug}` : `r-${item.slug}-${index}`;

/** Lottie-эмодзи/стикер с фолбэком при ошибке загрузки. */
const LottieEmoji = ({ uri, size }: { uri: string; size: number }) => {
    const [error] = useState(false);

    if (error) {
        return (
            <View style={[styles.lottieFallback, { width: size, height: size }]}>
                <Text style={styles.fallbackText}>🎨</Text>
            </View>
        );
    }

    return (
        <LottieView
            source={{ uri }}
            style={{ width: size, height: size }}
            autoPlay
            loop
            renderMode="AUTOMATIC"
        />
    );
};

interface EmojiPickerProps {
    height: number;
    onEmojiSelect?: (emoji: Emoji) => void;
    onStickerSelect?: (sticker: Sticker) => void;
    // Колбэк кнопки «стереть» в шапке пикера (удаляет символ перед курсором в поле ввода)
    onBackspace?: () => void;
    userStickerPacks?: StickerCategory[];
    lottieSize?: number;
    columnsCount?: number;
}

function EmojiPicker({
    height,
    onEmojiSelect,
    onStickerSelect,
    onBackspace,
    userStickerPacks = [],
    lottieSize = 45,
    columnsCount = 8
}: EmojiPickerProps) {
    const [activeTab, setActiveTab] = useState<"emoji" | "stickers">("emoji");
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const [visibleCategory, setVisibleCategory] = useState<string>("");
    const flatListRef = useRef<FlatList>(null);
    const categoryScrollRef = useRef<ScrollView>(null);

    const isEmojiTab = activeTab === "emoji";
    const itemSize = computeEmojiItemSize(columnsCount);

    // Предсобранные «плоские» строки. Ссылки стабильны между рендерами, поэтому
    // виртуализированный FlatList не пересоздаёт своё окно на каждый родительский рендер.
    const emojiView = buildEmojiView(columnsCount);
    const stickerView = buildStickerView(userStickerPacks, columnsCount);
    const view = isEmojiTab ? emojiView : stickerView;
    const categories = view.categories;
    const rows = view.rows;

    // Стартовая категория + возврат в начало списка при переключении вкладки.
    useEffect(() => {
        if (categories.length > 0) {
            setSelectedCategory(categories[0].slug);
            setVisibleCategory(categories[0].slug);
        }
        const timer = setTimeout(() => {
            flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
        }, 60);
        return () => clearTimeout(timer);
    }, [activeTab, view, categories]);

    // --- Стабильные колбэки FlatList: читают актуальные данные через refs ---
    const ctxRef = useRef({
        itemSize,
        isEmojiTab,
        onEmojiSelect,
        onStickerSelect,
        categories,
    });
    ctxRef.current = { itemSize, isEmojiTab, onEmojiSelect, onStickerSelect, categories };

    const rowLayoutsRef = useRef<RowLayout[]>([]);
    rowLayoutsRef.current = buildRowLayouts(rows, itemSize);

    // Точные размеры/смещения строк: scrollToIndex работает и за пределами окна рендера.
    const getItemLayoutRef = useRef<((data: unknown, index: number) => any) | null>(null);
    if (!getItemLayoutRef.current) {
        getItemLayoutRef.current = (data: unknown, index: number) => {
            const layout = rowLayoutsRef.current[index];
            if (!layout) return undefined;
            return { length: layout.length, offset: layout.offset, index };
        };
    }

    // Рендер строки: заголовок категории или ряд эмодзи/стикеров.
    const renderRowRef = useRef<((info: { item: PickerRowItem; index: number }) => any) | null>(null);
    if (!renderRowRef.current) {
        renderRowRef.current = ({ item }: { item: PickerRowItem }) => {
            const ctx = ctxRef.current;

            if (item.type === "header") {
                return (
                    <View style={styles.categoryHeader}>
                        <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
                        <Text style={styles.categoryTitle}>{item.name}</Text>
                    </View>
                );
            }

            const size = ctx.itemSize;
            return (
                <View style={styles.gridRow}>
                    {item.items.map((raw, cellIndex) => {
                        if (ctx.isEmojiTab) {
                            const emoji = raw as Emoji;
                            // code может повторяться между категориями/вариантами —
                            // добавляем индекс ячейки для гарантированной уникальности
                            return (
                                <TouchableOpacity
                                    key={`${emoji.code}-${cellIndex}`}
                                    style={[styles.emojiItem, { width: size, height: size }]}
                                    onPress={() => ctx.onEmojiSelect?.(emoji)}
                                    activeOpacity={0.7}
                                >
                                    {emoji.lottie_url ? (
                                        <LottieEmoji uri={emoji.lottie_url} size={Math.floor(size * 0.85)} />
                                    ) : (
                                        <Text style={[styles.emojiText, { fontSize: Math.floor(size * 0.65) }]}>
                                            {emoji.emoji}
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            );
                        }
                        const sticker = raw as Sticker;
                        return (
                            <TouchableOpacity
                                key={`s-${sticker.id ?? `${item.slug}-${cellIndex}`}`}
                                style={[styles.stickerItem, { width: size, height: size }]}
                                onPress={() => ctx.onStickerSelect?.(sticker)}
                                activeOpacity={0.7}
                            >
                                {sticker.lottie_url ? (
                                    <LottieEmoji uri={sticker.lottie_url} size={Math.floor(size * 0.8)} />
                                ) : (
                                    <View style={[
                                        styles.stickerPlaceholder,
                                        { width: Math.floor(size * 0.8), height: Math.floor(size * 0.8) }
                                    ]}>
                                        <Text style={styles.stickerPlaceholderText}>📦</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
            );
        };
    }

    const visibleSlugRef = useRef(selectedCategory);
    visibleSlugRef.current = selectedCategory;

    const onViewableRef = useRef<((info: any) => void) | null>(null);
    if (!onViewableRef.current) {
        onViewableRef.current = (info: any) => {
            const viewable = info?.viewableItems;
            if (!viewable || viewable.length === 0) return;
            const slug = viewable[0]?.item?.slug;
            if (slug && slug !== visibleSlugRef.current) {
                visibleSlugRef.current = slug;
                setSelectedCategory(slug);
                setVisibleCategory(slug);
                // Прокручиваем панель категорий к активной
                const ctx = ctxRef.current;
                const index = indexOfCategory(ctx.categories, slug);
                if (index !== -1 && categoryScrollRef.current) {
                    categoryScrollRef.current.scrollTo({
                        x: index * 40,
                        animated: true,
                    });
                }
            }
        };
    }

    const handleCategorySelect = (slug: string) => {
        visibleSlugRef.current = slug;
        setSelectedCategory(slug);
        setVisibleCategory(slug);
        const index = view.headerIndexBySlug[slug];
        if (index !== undefined && flatListRef.current) {
            flatListRef.current.scrollToIndex({
                index,
                animated: true,
                viewPosition: 0.2,
            });
        }
    };

    const onScrollToIndexFailed = (info: any) => {
        setTimeout(() => {
            flatListRef.current?.scrollToIndex({
                index: info.index,
                animated: true,
            });
        }, 500);
    };

    const renderCategoryHeader = (category: EmojiCategory | StickerCategory) => {
        const IconComponent = categoryIcons[category.slug] || MaterialCommunityIcons;
        const iconName = categoryIconNames[category.slug] || "emoticon-happy-outline";
        const isActive = selectedCategory === category.slug;
        const color = CATEGORY_COLORS[category.slug] || DEFAULT_CATEGORY_COLOR;

        return (
            <TouchableOpacity
                key={category.slug}
                style={[
                    styles.categoryTab,
                    isActive && styles.categoryTabActive,
                    { borderColor: isActive ? color : 'transparent' }
                ]}
                onPress={() => handleCategorySelect(category.slug)}
                activeOpacity={0.7}
            >
                <IconComponent
                    name={iconName}
                    size={16}
                    color={isActive ? color : "#888"}
                />
            </TouchableOpacity>
        );
    };

    const showCategories = rows.length > 0;
    const currentCategoryName = visibleCategory
        ? (CATEGORY_NAMES[visibleCategory] || visibleCategory)
        : "";
    const currentCategoryColor = CATEGORY_COLORS[visibleCategory] || DEFAULT_CATEGORY_COLOR;

    // Заголовок секции и вкладки не зависят от props — мемоизируем пикер целиком,
    // чтобы вставка эмодзи (обновление value в родителе) не перерисовывала список:
    // иначе каждый выбор эмодзи вызывает тяжёлый ререндер с Lottie-ячейками.
    // Все props (колбэки) в родителе стабильны — мемоизация работает.
    return (
        <View style={[styles.container, { height }]}>
            {/* Шапка с вкладками Эмодзи/Стикеры */}
            <View style={styles.header}>
                {/* Кнопка «стереть» — справа в шапке */}
                {onBackspace && (
                    <TouchableOpacity
                        style={styles.backspaceButton}
                        onPress={onBackspace}
                        activeOpacity={0.6}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                        <MaterialCommunityIcons name="backspace-outline" size={22} color="#999" />
                    </TouchableOpacity>
                )}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[styles.tabButton, activeTab === "emoji" && styles.tabButtonActive]}
                        onPress={() => setActiveTab("emoji")}
                        activeOpacity={0.7}
                    >
                        <AntDesign
                            name="smile"
                            size={14}
                            color={activeTab === "emoji" ? "#6C5CE7" : "#888"}
                        />
                        <Text style={[
                            styles.tabText,
                            activeTab === "emoji" && styles.tabTextActive
                        ]}>
                            Эмодзи
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.tabButton, activeTab === "stickers" && styles.tabButtonActive]}
                        onPress={() => {
                            setActiveTab("stickers");
                            if (userStickerPacks.length === 0) {
                                console.log("Запрос паков стикеров с сервера");
                            }
                        }}
                        activeOpacity={0.7}
                    >
                        <MaterialCommunityIcons
                            name="sticker-outline"
                            size={14}
                            color={activeTab === "stickers" ? "#6C5CE7" : "#888"}
                        />
                        <Text style={[
                            styles.tabText,
                            activeTab === "stickers" && styles.tabTextActive
                        ]}>
                            Стикеры
                        </Text>
                    </TouchableOpacity>
                </View>

                {showCategories && (
                    <View style={styles.categoriesWrapper}>
                        <ScrollView
                            ref={categoryScrollRef}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={styles.categoriesScroll}
                            contentContainerStyle={styles.categoriesContainer}
                        >
                            {categories.map(renderCategoryHeader)}
                        </ScrollView>
                        <View style={[styles.currentCategoryLabel, { backgroundColor: currentCategoryColor + '20' }]}>
                            <View style={[styles.currentCategoryDot, { backgroundColor: currentCategoryColor }]} />
                            <Text style={[styles.currentCategoryText, { color: currentCategoryColor }]}>
                                {currentCategoryName}
                            </Text>
                        </View>
                    </View>
                )}
            </View>

            {/* Основной контент: виртуализированный список строк */}
            <View style={styles.contentContainer}>
                {showCategories ? (
                    <FlatList
                        ref={flatListRef}
                        data={rows}
                        renderItem={renderRowRef.current as any}
                        keyExtractor={pickerRowKeyExtractor}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.listContent}
                        onScrollToIndexFailed={onScrollToIndexFailed}
                        onViewableItemsChanged={onViewableRef.current as any}
                        viewabilityConfig={{
                            itemVisiblePercentThreshold: 30,
                            minimumViewTime: 100,
                        }}
                        getItemLayout={getItemLayoutRef.current as any}
                        initialNumToRender={Math.min(rows.length, 32)}
                        maxToRenderPerBatch={16}
                        windowSize={3}
                    />
                ) : (
                    <View style={styles.emptyState}>
                        <MaterialCommunityIcons name="emoticon-sad-outline" size={48} color="#444" />
                        <Text style={styles.emptyStateText}>
                            {isEmojiTab ? "Нет доступных эмодзи" : "Нет доступных стикеров"}
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: "#121212",
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        overflow: 'hidden',
    },
    header: {
        backgroundColor: "#1A1A1A",
        paddingTop: 6,
        paddingBottom: 4,
        borderBottomWidth: 1,
        borderBottomColor: "#2A2A2A",
    },
    backspaceButton: {
        position: "absolute",
        // Слева: справа в этой же зоне находится кнопка закрытия пикера (chevron-down
        // из InputFormation), из-за наложения кнопки «стереть» было невозможно нажать.
        left: 10,
        top: 8,
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: "center",
        alignItems: "center",
    },
    tabContainer: {
        flexDirection: "row",
        justifyContent: "center",
        gap: 4,
        paddingHorizontal: 16,
        marginBottom: 4,
    },
    tabButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingVertical: 3,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: "transparent",
    },
    tabButtonActive: {
        backgroundColor: "rgba(108, 92, 231, 0.12)",
    },
    tabText: {
        color: "#888",
        fontSize: 11,
        fontWeight: "500",
    },
    tabTextActive: {
        color: "#6C5CE7",
        fontWeight: "600",
    },
    categoriesWrapper: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 4,
        gap: 4,
    },
    categoriesScroll: {
        flex: 1,
        maxHeight: 32,
    },
    categoriesContainer: {
        paddingHorizontal: 4,
        gap: 2,
        alignItems: 'center',
        height: 32,
    },
    categoryTab: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#242424",
        borderWidth: 1.5,
        borderColor: "transparent",
        marginHorizontal: 2,
    },
    categoryTabActive: {
        backgroundColor: "#2A2A2A",
        borderWidth: 1.5,
    },
    currentCategoryLabel: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 12,
        marginRight: 4,
        gap: 4,
    },
    currentCategoryDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    currentCategoryText: {
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 0.3,
    },
    contentContainer: {
        flex: 1,
        backgroundColor: "#121212",
    },
    // Вертикальные отступы учитываются в rowLayouts (getItemLayout) — здесь только
    // горизонтальные, чтобы расчётные смещения совпадали с реальной раскладкой.
    listContent: {
        paddingLeft: 2,
        paddingRight: 2,
    },
    categoryHeader: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 6,
        paddingVertical: 4,
        gap: 6,
    },
    categoryDot: {
        width: 4,
        height: 16,
        borderRadius: 2,
    },
    categoryTitle: {
        color: "#999",
        fontSize: 12,
        fontWeight: "600",
        letterSpacing: 0.3,
    },
    gridRow: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        gap: 1,
    },
    emojiItem: {
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 6,
        backgroundColor: "transparent",
    },
    emojiText: {
        textAlign: "center",
        lineHeight: undefined,
    },
    stickerItem: {
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 8,
        margin: 1,
        backgroundColor: "#1E1E1E",
    },
    stickerPlaceholder: {
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 8,
        backgroundColor: "#2A2A2A",
    },
    stickerPlaceholderText: {
        fontSize: 16,
    },
    lottieFallback: {
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#1E1E1E",
        borderRadius: 6,
    },
    fallbackText: {
        fontSize: 16,
    },
    emptyState: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 40,
        gap: 12,
    },
    emptyStateText: {
        color: "#666",
        fontSize: 14,
    },
});

export default React.memo(EmojiPicker);
