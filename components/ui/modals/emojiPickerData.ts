/**
 * emojiPickerData.ts
 * Общие данные и утилиты для пикеров эмодзи (EmojiPicker, CompactEmojiPicker).
 *
 * Манифест эмодзи (375 КБ, ~1900 эмодзи) импортируется и раскладывается в «плоские»
 * строки ТОЛЬКО здесь, причём один раз (мемоизация). Пикеры рендерят эти строки
 * виртуализированным FlatList'ом: вместо ~1900 ячеек одновременно монтируется лишь
 * небольшое окно (заголовки/ряды рядом с видимой областью).
 */
import { Dimensions } from 'react-native';
import { Emoji, EmojiCategory, Sticker, StickerCategory } from '@/dto/emojiPicker';
import emojiManifest from '../../../emojis/manifest.json';

/** Максимальный размер ячейки эмодзи/стикера (px). */
export const MAX_EMOJI_ITEM_SIZE = 45;
/** Высота строки-заголовка категории (px). */
export const CATEGORY_HEADER_HEIGHT = 26;
/** Отступ перед заголовком секции (px). */
export const CATEGORY_SECTION_TOP_GAP = 6;
/** Отступ после последнего ряда категории (px). */
export const CATEGORY_SECTION_BOTTOM_GAP = 8;

/** Строка-заголовок категории. */
export interface HeaderRow {
    type: 'header';
    slug: string;
    name: string;
    color: string;
}

/** Строка-ряд эмодзи (до columnsCount штук в ряд). */
export interface EmojiRow {
    type: 'row';
    slug: string;
    items: Emoji[];
}

/** Строка-ряд стикеров. */
export interface StickerRow {
    type: 'row';
    slug: string;
    items: Sticker[];
}

export type EmojiPickerRow = HeaderRow | EmojiRow;
export type PickerRowItem = HeaderRow | EmojiRow | StickerRow;

export interface EmojiPickerView {
    categories: EmojiCategory[];
    rows: EmojiPickerRow[];
    headerIndexBySlug: Record<string, number>;
}

export interface StickerPickerView {
    categories: StickerCategory[];
    rows: (HeaderRow | StickerRow)[];
    headerIndexBySlug: Record<string, number>;
}

/** Длина и смещение строки — используются в getItemLayout (точный скролл/окно). */
export interface RowLayout {
    length: number;
    offset: number;
}
// Цвета и русские названия категорий. Ключи манифеста (smileys_emotion и т.п.)
// и старые короткие ключи (smileys и т.п.) — на случай стикер-паков с сервера.
export const CATEGORY_COLORS: Record<string, string> = {
    smileys_emotion: '#FF6B6B',
    smileys: '#FF6B6B',
    people_body: '#4ECDC4',
    people: '#4ECDC4',
    animals_nature: '#45B7D1',
    animals: '#45B7D1',
    food_drink: '#FF9F43',
    food: '#FF9F43',
    travel_places: '#2ECC71',
    travel: '#2ECC71',
    activities: '#A29BFE',
    objects: '#F39C12',
    symbols: '#E74C8B',
    flags: '#3498DB',
};

export const DEFAULT_CATEGORY_COLOR = '#95A5A6';

export const CATEGORY_NAMES: Record<string, string> = {
    smileys_emotion: 'Смайлы',
    smileys: 'Смайлы',
    people_body: 'Люди',
    people: 'Люди',
    animals_nature: 'Животные',
    animals: 'Животные',
    food_drink: 'Еда',
    food: 'Еда',
    travel_places: 'Путешествия',
    travel: 'Путешествия',
    activities: 'Активности',
    objects: 'Объекты',
    symbols: 'Символы',
    flags: 'Флаги',
};

/** Индекс категории в массиве по её slug (замена Array.prototype.findIndex). */
export function indexOfCategory(items: readonly { slug: string }[], slug: string): number {
    for (let i = 0; i < items.length; i++) {
        if (items[i].slug === slug) return i;
    }
    return -1;
}
let emojiViewCache: { columnsCount: number; view: EmojiPickerView } | null = null;

/**
 * «Плоский» вид эмодзи-манифеста: заголовок + ряды эмодзи для каждой категории.
 * Мемоизирован по числу колонок — данные статичны и пересобираются один раз.
 */
export function buildEmojiView(columnsCount: number): EmojiPickerView {
    if (emojiViewCache && emojiViewCache.columnsCount === columnsCount) {
        return emojiViewCache.view;
    }

    const categories = (emojiManifest as EmojiCategory[])
        .filter(cat => cat.emojis && cat.emojis.length > 0)
        .map(cat => ({
            ...cat,
            // Дедупликация по code: в манифесте один и тот же эмодзи может
            // встречаться несколько раз, что ломает уникальность key в рендере ряда
            emojis: cat.emojis.filter((e, i, arr) =>
                arr.findIndex(x => x.code === e.code) === i),
        }));

    const rows: EmojiPickerRow[] = [];
    const headerIndexBySlug: Record<string, number> = {};
    for (const cat of categories) {
        headerIndexBySlug[cat.slug] = rows.length;
        rows.push({
            type: 'header',
            slug: cat.slug,
            name: CATEGORY_NAMES[cat.slug] || cat.name || cat.slug,
            color: CATEGORY_COLORS[cat.slug] || DEFAULT_CATEGORY_COLOR,
        });
        for (let i = 0; i < cat.emojis.length; i += columnsCount) {
            rows.push({
                type: 'row',
                slug: cat.slug,
                items: cat.emojis.slice(i, i + columnsCount),
            });
        }
    }

    emojiViewCache = { columnsCount, view: { categories, rows, headerIndexBySlug } };
    return emojiViewCache.view;
}

let stickerViewCache: {
    packs: StickerCategory[];
    columnsCount: number;
    view: StickerPickerView;
} | null = null;

/**
 * «Плоский» вид стикер-паков пользователя. Мемоизирован по ссылке на массив паков
 * (в zustand паки иммутабельны — новая ссылка при изменении) и числу колонок.
 */
export function buildStickerView(
    packs: StickerCategory[],
    columnsCount: number,
): StickerPickerView {
    if (
        stickerViewCache &&
        stickerViewCache.packs === packs &&
        stickerViewCache.columnsCount === columnsCount
    ) {
        return stickerViewCache.view;
    }

    const categories = packs.filter(cat => cat.stickers && cat.stickers.length > 0);

    const rows: (HeaderRow | StickerRow)[] = [];
    const headerIndexBySlug: Record<string, number> = {};
    for (const cat of categories) {
        headerIndexBySlug[cat.slug] = rows.length;
        rows.push({
            type: 'header',
            slug: cat.slug,
            name: CATEGORY_NAMES[cat.slug] || cat.name || cat.slug,
            color: CATEGORY_COLORS[cat.slug] || DEFAULT_CATEGORY_COLOR,
        });
        for (let i = 0; i < cat.stickers.length; i += columnsCount) {
            rows.push({
                type: 'row',
                slug: cat.slug,
                items: cat.stickers.slice(i, i + columnsCount),
            });
        }
    }

    stickerViewCache = { packs, columnsCount, view: { categories, rows, headerIndexBySlug } };
    return stickerViewCache.view;
}

/**
 * Длины/смещения строк «плоского» списка. Используются в getItemLayout FlatList'а,
 * поэтому scrollToIndex работает точно даже за пределами отрендеренного окна.
 */
export function buildRowLayouts(rows: PickerRowItem[], itemSize: number): RowLayout[] {
    const layouts: RowLayout[] = [];
    let offset = 0;
    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (row.type === 'header') {
            const length = CATEGORY_SECTION_TOP_GAP + CATEGORY_HEADER_HEIGHT;
            layouts.push({ length, offset });
            offset += length;
        } else {
            const isLastOfSection = i + 1 >= rows.length || rows[i + 1].type === 'header';
            const length = itemSize + (isLastOfSection ? CATEGORY_SECTION_BOTTOM_GAP : 0);
            layouts.push({ length, offset });
            offset += length;
        }
    }
    return layouts;
}

let itemSizeCache: Record<string, number> = {};

/**
 * Размер ячейки эмодзи под заданное число колонок и ширину экрана
 * (та же формула, что была в EmojiPicker). Мемоизировано по параметрам.
 */
export function computeEmojiItemSize(
    columnsCount: number,
    maxSize: number = MAX_EMOJI_ITEM_SIZE,
): number {
    const screenWidth = Dimensions.get('window').width;
    const key = `${screenWidth}|${columnsCount}|${maxSize}`;
    const cached = itemSizeCache[key];
    if (cached !== undefined) return cached;

    const padding = 4;
    const gap = 2;
    const availableWidth = screenWidth - padding - (columnsCount - 1) * gap;
    const size = Math.max(1, Math.min(Math.floor(availableWidth / columnsCount), maxSize));

    itemSizeCache[key] = size;
    return size;
}