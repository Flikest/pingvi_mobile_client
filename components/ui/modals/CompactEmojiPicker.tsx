// CompactEmojiPicker.tsx - с моментальным переключением и правильными иконками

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
import emojiManifest from "../../../emojis/manifest.json";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ПРАВИЛЬНЫЕ иконки для категорий
const categoryIcons: Record<string, any> = {
    "smileys": AntDesign,
    "people": Ionicons,
    "animals": MaterialCommunityIcons,
    "food": MaterialCommunityIcons,
    "activities": MaterialCommunityIcons,
    "travel": Ionicons,
    "objects": MaterialCommunityIcons,
    "symbols": MaterialCommunityIcons,
    "flags": FontAwesome6,
};

const categoryIconNames: Record<string, string> = {
    "smileys": "smile",
    "people": "people",
    "animals": "paw",
    "food": "food",
    "activities": "run",
    "travel": "location",
    "objects": "shape",
    "symbols": "alpha",
    "flags": "flag",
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
    const [selectedCategory, setSelectedCategory] = useState<string>("");
    const flatListRef = useRef<FlatList<any>>(null);
    const categoryScrollRef = useRef<ScrollView>(null);
    const [categoryPositions, setCategoryPositions] = useState<{ [key: string]: number }>({});
    
    const emojis = emojiManifest as EmojiCategory[];
    const allCategories = emojis.filter(cat => cat.emojis && cat.emojis.length > 0);

    // Устанавливаем первую категорию
    useEffect(() => {
        if (allCategories.length > 0 && !selectedCategory) {
            setSelectedCategory(allCategories[0].slug);
        }
    }, [allCategories]);

    if (!visible) return null;

    const handleEmojiSelect = (emoji: Emoji) => {
        onSelect(emoji.emoji);
        onClose();
    };

    const hasLottie = (item: Emoji): boolean => {
        return item.lottie_url !== null && item.lottie_url !== undefined;
    };

    const renderEmojiItem = ({ item }: { item: Emoji }) => (
        <TouchableOpacity
            onPress={() => handleEmojiSelect(item)}
            style={styles.emojiBtn}
            activeOpacity={0.7}
        >
            {hasLottie(item) ? (
                <LottieView
                    source={{ uri: item.lottie_url! }}
                    style={styles.lottie}
                    autoPlay
                    loop
                />
            ) : (
                <Text style={styles.emojiText}>{item.emoji}</Text>
            )}
        </TouchableOpacity>
    );

    // Рендер категории с сохранением позиции
    const renderCategorySection = ({ item, index }: { item: EmojiCategory; index: number }) => {
        if (!item.emojis || item.emojis.length === 0) return null;

        return (
            <View 
                style={styles.section}
                onLayout={(event) => {
                    const layout = event.nativeEvent.layout;
                    // Сохраняем позицию категории
                    setCategoryPositions(prev => ({
                        ...prev,
                        [item.slug]: layout.y,
                    }));
                }}
            >
                <Text style={styles.sectionTitle}>{item.name}</Text>
                <View style={styles.grid}>
                    {item.emojis.map((emoji, idx) => (
                        <React.Fragment key={`${item.slug}-${idx}-${emoji.code}`}>
                            {renderEmojiItem({ item: emoji })}
                        </React.Fragment>
                    ))}
                </View>
            </View>
        );
    };

    // МОМЕНТАЛЬНОЕ переключение при скролле
    const handleScroll = (event: any) => {
        const scrollY = event.nativeEvent.contentOffset.y;
        
        // Находим текущую категорию по позиции скролла
        let currentCategory = allCategories[0]?.slug || "";
        let minDistance = Infinity;

        Object.keys(categoryPositions).forEach((slug) => {
            const offset = categoryPositions[slug];
            if (offset !== undefined) {
                const distance = Math.abs(scrollY - offset);
                if (distance < minDistance) {
                    minDistance = distance;
                    currentCategory = slug;
                }
            }
        });

        // Моментально меняем выбранную категорию
        if (currentCategory && currentCategory !== selectedCategory) {
            setSelectedCategory(currentCategory);
            // Прокручиваем шапку к выбранной категории
            scrollToCategoryInHeader(currentCategory);
        }
    };

    // Прокрутка шапки
    const scrollToCategoryInHeader = (categorySlug: string) => {
        const index = allCategories.findIndex(cat => cat.slug === categorySlug);
        if (index !== -1 && categoryScrollRef.current) {
            const buttonWidth = 36;
            const gap = 6;
            const padding = 12;
            const offset = index * (buttonWidth + gap) - padding + 10;
            categoryScrollRef.current.scrollTo({ 
                x: Math.max(0, offset), 
                animated: true 
            });
        }
    };

    // Выбор категории по тапу
    const handleCategorySelect = (slug: string) => {
        setSelectedCategory(slug);
        const index = allCategories.findIndex(cat => cat.slug === slug);
        if (index !== -1 && flatListRef.current) {
            flatListRef.current.scrollToIndex({ 
                index, 
                animated: true,
                viewPosition: 0,
            });
        }
        scrollToCategoryInHeader(slug);
    };

    const renderCategoryTab = ({ item }: { item: EmojiCategory }) => {
        const IconComponent = categoryIcons[item.slug] || AntDesign;
        const iconName = categoryIconNames[item.slug] || "smile";
        const isActive = selectedCategory === item.slug;

        return (
            <TouchableOpacity
                onPress={() => handleCategorySelect(item.slug)}
                style={[styles.catTab, isActive && styles.catTabActive]}
            >
                <IconComponent 
                    name={iconName} 
                    size={18} 
                    color={isActive ? "#fff" : "#707579"} 
                />
            </TouchableOpacity>
        );
    };

    // Фиксированная ширина и высота
    const popupWidth = 260;
    const popupHeight = 320;
    
    // Позиционирование
    let left = position.x;
    let top = position.y - 10;

    if (left + popupWidth > SCREEN_WIDTH - 10) {
        left = SCREEN_WIDTH - popupWidth - 10;
    }
    if (left < 10) {
        left = 10;
    }
    if (top + popupHeight > SCREEN_HEIGHT - 20) {
        top = SCREEN_HEIGHT - popupHeight - 20;
    }
    if (top < 20) {
        top = 20;
    }

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                        <View 
                            style={[styles.container, { 
                                width: popupWidth, 
                                height: popupHeight, 
                                left, 
                                top 
                            }]}
                        >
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
                                {allCategories.map((cat) => (
                                    <React.Fragment key={cat.slug}>
                                        {renderCategoryTab({ item: cat })}
                                    </React.Fragment>
                                ))}
                            </ScrollView>

                            {/* Список эмодзи с отслеживанием скролла */}
                            <FlatList
                                ref={flatListRef}
                                data={allCategories}
                                renderItem={renderCategorySection}
                                keyExtractor={(item) => item.slug}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.list}
                                onScroll={handleScroll}
                                scrollEventThrottle={16}
                                onScrollToIndexFailed={() => {
                                    setTimeout(() => {
                                        flatListRef.current?.scrollToIndex({ index: 0, animated: true });
                                    }, 100);
                                }}
                                bounces={false}
                                nestedScrollEnabled={true}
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
    list: {
        paddingHorizontal: 8,
        paddingBottom: 12,
        paddingTop: 4,
    },
    section: {
        marginVertical: 4,
    },
    sectionTitle: {
        color: 'rgba(255,255,255,0.4)',
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 2,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-start',
    },
    emojiBtn: {
        width: 34,
        height: 34,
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
