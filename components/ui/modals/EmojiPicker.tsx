import { Emoji, EmojiCategory, Sticker, StickerCategory } from "@/dto/emojiPicker";
import AntDesign from '@expo/vector-icons/AntDesign';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from "react";
import { Dimensions, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import emojiManifest from "../../../emojis/manifest.json";

// Карта иконок для категорий
const categoryIcons: Record<string, any> = {
    "smileys": MaterialCommunityIcons,
    "people": MaterialCommunityIcons,
    "animals": MaterialCommunityIcons,
    "food": MaterialCommunityIcons,
    "activities": MaterialCommunityIcons,
    "travel": MaterialIcons,
    "objects": FontAwesome,
    "symbols": MaterialCommunityIcons,
    "flags": FontAwesome6,
};

const categoryIconNames: Record<string, string> = {
    "smileys": "emoticon-happy-outline",
    "people": "account-group-outline",
    "animals": "paw",
    "food": "food-apple",
    "activities": "run-fast",
    "travel": "airplane",
    "objects": "shape-outline",
    "symbols": "alpha-a-box-outline",
    "flags": "flag-outline",
};

const categoryColors: Record<string, string> = {
    "smileys": "#FF6B6B",
    "people": "#4ECDC4",
    "animals": "#45B7D1",
    "food": "#FF9F43",
    "activities": "#A29BFE",
    "travel": "#2ECC71",
    "objects": "#F39C12",
    "symbols": "#E74C8B",
    "flags": "#3498DB",
};

const defaultCategoryColor = "#95A5A6";

// Названия категорий
const categoryNames: Record<string, string> = {
    "smileys": "Смайлы",
    "people": "Люди",
    "animals": "Животные",
    "food": "Еда",
    "activities": "Активности",
    "travel": "Путешествия",
    "objects": "Объекты",
    "symbols": "Символы",
    "flags": "Флаги",
};

interface EmojiPickerProps {
    height: number;
    onEmojiSelect?: (emoji: Emoji) => void;
    onStickerSelect?: (sticker: Sticker) => void;
    userStickerPacks?: StickerCategory[];
    lottieSize?: number;
    columnsCount?: number;
}

function EmojiPicker({ 
    height, 
    onEmojiSelect, 
    onStickerSelect,
    userStickerPacks = [],
    lottieSize = 45,
    columnsCount = 8
}: EmojiPickerProps) {
    const [activeTab, setActiveTab] = useState<"emoji" | "stickers">("emoji");
    const [selectedCategory, setSelectedCategory] = useState<string>("smileys");
    const [visibleCategory, setVisibleCategory] = useState<string>("smileys");
    const [selectedEmoji, setSelectedEmoji] = useState<Emoji | null>(null);
    const [lottieErrors, setLottieErrors] = useState<Set<string>>(new Set());
    const flatListRef = useRef<FlatList>(null);
    const categoryScrollRef = useRef<ScrollView>(null);

    const emojis = emojiManifest as EmojiCategory[];
    const allStickers = userStickerPacks;

    const currentEmojiCategory = emojis.find(cat => cat.slug === selectedCategory);
    const currentEmojis = currentEmojiCategory?.emojis || [];

    const currentStickerCategory = allStickers.find(cat => cat.slug === selectedCategory);
    const currentStickers = currentStickerCategory?.stickers || [];

    const isEmojiTab = activeTab === "emoji";
    const categories = isEmojiTab ? emojis : allStickers;

    useEffect(() => {
        if (categories.length > 0) {
            setSelectedCategory(categories[0].slug);
            setVisibleCategory(categories[0].slug);
        }
    }, [activeTab, categories]);

    const hasLottie = (item: Emoji | Sticker): boolean => {
        return 'lottie_url' in item && item.lottie_url !== null && item.lottie_url !== undefined;
    };

    const getItemSize = (): number => {
        const screenWidth = Dimensions.get('window').width;
        const padding = 4;
        const gap = 2;
        const availableWidth = screenWidth - padding - (columnsCount - 1) * gap;
        return Math.floor(availableWidth / columnsCount);
    };

    const itemSize = Math.min(getItemSize(), 45); // Ограничиваем максимальный размер

    const renderCategoryHeader = (category: EmojiCategory | StickerCategory) => {
        const IconComponent = categoryIcons[category.slug] || MaterialCommunityIcons;
        const iconName = categoryIconNames[category.slug] || "emoticon-happy-outline";
        const isActive = selectedCategory === category.slug;
        const color = categoryColors[category.slug] || defaultCategoryColor;

        return (
            <TouchableOpacity
                key={category.slug}
                style={[
                    styles.categoryTab,
                    isActive && styles.categoryTabActive,
                    { borderColor: isActive ? color : 'transparent' }
                ]}
                onPress={() => {
                    setSelectedCategory(category.slug);
                    const index = categories.findIndex(cat => cat.slug === category.slug);
                    if (index !== -1) {
                        flatListRef.current?.scrollToIndex({
                            index,
                            animated: true,
                            viewPosition: 0.5
                        });
                    }
                }}
            >
                <IconComponent 
                    name={iconName} 
                    size={16} 
                    color={isActive ? color : "#888"} 
                />
            </TouchableOpacity>
        );
    };

    const LottieEmoji = ({ 
        uri, 
        size, 
        onError 
    }: { 
        uri: string; 
        size: number; 
        onError?: (uri: string) => void;
    }) => {
        const [error, setError] = useState(false);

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

    const renderEmojiItem = ({ item }: { item: Emoji }) => {
        const size = itemSize * 0.85;
        
        return (
            <TouchableOpacity
                style={[styles.emojiItem, { width: itemSize, height: itemSize }]}
                onPress={() => {
                    setSelectedEmoji(item);
                    onEmojiSelect?.(item);
                }}
                activeOpacity={0.7}
            >
                {hasLottie(item) ? (
                    <LottieEmoji 
                        uri={item.lottie_url!} 
                        size={size}
                        onError={(uri) => {
                            setLottieErrors(prev => new Set(prev).add(uri));
                        }}
                    />
                ) : (
                    <Text style={[styles.emojiText, { fontSize: size * 0.65 }]}>
                        {item.emoji}
                    </Text>
                )}
            </TouchableOpacity>
        );
    };

    const renderStickerItem = ({ item }: { item: Sticker }) => {
        const size = itemSize * 0.8;

        return (
            <TouchableOpacity
                style={[styles.stickerItem, { width: itemSize, height: itemSize }]}
                onPress={() => {
                    onStickerSelect?.(item);
                }}
                activeOpacity={0.7}
            >
                {item.lottie_url ? (
                    <LottieEmoji 
                        uri={item.lottie_url} 
                        size={size}
                        onError={(uri) => {
                            setLottieErrors(prev => new Set(prev).add(uri));
                        }}
                    />
                ) : (
                    <View style={[styles.stickerPlaceholder, { width: size, height: size }]}>
                        <Text style={styles.stickerPlaceholderText}>📦</Text>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    // Отслеживаем видимую категорию при скролле
    const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
        if (viewableItems.length > 0) {
            const firstVisible = viewableItems[0]?.item;
            if (firstVisible && firstVisible.slug !== visibleCategory) {
                setVisibleCategory(firstVisible.slug);
                setSelectedCategory(firstVisible.slug);
                
                // Прокручиваем категорию в видимую область
                const index = categories.findIndex(cat => cat.slug === firstVisible.slug);
                if (index !== -1) {
                    categoryScrollRef.current?.scrollTo({
                        x: index * 40,
                        animated: true
                    });
                }
            }
        }
    }).current;

    const renderCategory = ({ item }: { item: EmojiCategory | StickerCategory }) => {
        const items = isEmojiTab 
            ? (item as EmojiCategory).emojis 
            : (item as StickerCategory).stickers;

        if (!items || items.length === 0) return null;

        const renderItem = isEmojiTab ? renderEmojiItem : renderStickerItem;
        const categoryName = categoryNames[item.slug] || item.name;

        return (
            <View style={styles.categorySection}>
                <View style={styles.categoryHeader}>
                    <View style={[styles.categoryDot, { backgroundColor: categoryColors[item.slug] || defaultCategoryColor }]} />
                    <Text style={styles.categoryTitle}>
                        {categoryName}
                    </Text>
                </View>
                <FlatList
                    data={items}
                    renderItem={renderItem as any}
                    keyExtractor={(item, index) => {
                        if (isEmojiTab) {
                            const emoji = item as Emoji;
                            return `${item.slug}-${index}-${emoji.code}`;
                        }
                        const sticker = item as Sticker;
                        return `${item.slug}-${index}-${sticker.id}`;
                    }}
                    numColumns={columnsCount}
                    scrollEnabled={false}
                    contentContainerStyle={styles.grid}
                    columnWrapperStyle={styles.gridRow}
                />
            </View>
        );
    };

    const onScrollToIndexFailed = (info: any) => {
        const wait = new Promise(resolve => setTimeout(resolve, 500));
        wait.then(() => {
            flatListRef.current?.scrollToIndex({
                index: info.index,
                animated: true,
            });
        });
    };

    const showCategories = categories.length > 0;

    // Получаем название текущей видимой категории
    const currentCategoryName = categoryNames[visibleCategory] || visibleCategory;
    const currentCategoryColor = categoryColors[visibleCategory] || defaultCategoryColor;

    return (
        <View style={[styles.container, { height }]}>
            {/* Шапка с названием текущей категории */}
            <View style={styles.header}>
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
                            if (allStickers.length === 0) {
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

                {/* Категории с названием текущей */}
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

            {/* Основной контент */}
            <View style={styles.contentContainer}>
                {showCategories ? (
                    <FlatList
                        ref={flatListRef}
                        data={categories}
                        renderItem={renderCategory}
                        keyExtractor={(item) => item.slug}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.listContent}
                        onScrollToIndexFailed={onScrollToIndexFailed}
                        onViewableItemsChanged={onViewableItemsChanged}
                        viewabilityConfig={{
                            itemVisiblePercentThreshold: 30,
                            minimumViewTime: 100,
                        }}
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
    listContent: {
        paddingHorizontal: 2,
        paddingBottom: 12,
        paddingTop: 2,
    },
    categorySection: {
        marginVertical: 2,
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
    grid: {
        paddingHorizontal: 1,
    },
    gridRow: {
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

export default EmojiPicker;
