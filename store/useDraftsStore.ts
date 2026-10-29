import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { Block } from '../components/ui/chatView/InputFormation';

const STORAGE_KEY = 'pingvi:chat_drafts';
// Небольшая задержка, чтобы не писать в AsyncStorage на каждое нажатие клавиши
const PERSIST_DELAY_MS = 300;

type DraftsState = {
    /** Черновики введённого текста по ключу чата (`${type}:${chatId}`) */
    drafts: Record<string, Block[]>;
    /** Данные из AsyncStorage уже прочитаны */
    hydrated: boolean;
    /** Читает черновики из AsyncStorage (повторный вызов — no-op) */
    ensureHydrated: () => Promise<void>;
    setDraft: (key: string, blocks: Block[]) => void;
    clearDraft: (key: string) => void;
};

/**
 * Единый ключ черновика для чата — используется и инпутом (InputFormation),
 * и карточками списка чатов (CommunitiesCard), чтобы совпадали гарантированно.
 */
export const chatDraftKey = (
    type: string,
    community: { id: string },
): string => `${type}:${community.id}`;

/** Подписи нетекстовых блоков для однострочного превью черновика */
const DRAFT_BLOCK_LABELS: Record<string, string> = {
    image: '📷 Photo',
    video: '🎬 Video',
    ring: '📹 Video message',
    voice: '🎤 Voice message',
    audio: '🎤 Audio',
    sticker: '😀 Sticker',
    file: '📎 File',
    geo: '📍 Location',
    contact: '👤 Contact',
    assets: '💼 Asset',
    'invest chart': '📈 Chart',
    'math chart': '📊 Chart',
};

/**
 * Короткий текст черновика для карточки чата.
 * Возвращает `null`, если черновика нет или он пуст — карточка в этом
 * случае показывает обычное последнее сообщение.
 */
export const draftPreviewText = (blocks?: Block[]): string | null => {
    if (!blocks || blocks.length === 0) return null;

    const parts: string[] = [];
    for (const block of blocks) {
        if (block.type === 'text') {
            const text = String(block.message ?? '').trim();
            if (text) parts.push(text);
            continue;
        }
        parts.push(DRAFT_BLOCK_LABELS[block.type] ?? '📎 Attachment');
    }

    const preview = parts.join(' ');
    return preview.length > 0 ? preview : null;
};

let hydratePromise: Promise<void> | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

// Отложенная запись всего словаря черновиков одним ключом
const persist = (drafts: Record<string, Block[]>) => {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
        persistTimer = null;
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(drafts)).catch((error) => {
            console.error('💾 Failed to persist chat drafts:', error);
        });
    }, PERSIST_DELAY_MS);
};

/**
 * Черновики сообщений: текст, набранный в чате, переживает выход из чата
 * (размонтирование ChatView) и перезапуск приложения.
 *
 * Хранение — в памяти + AsyncStorage, без реактивной подписки: компонент инпута
 * читает значение через getState() и не перерисовывается при чужих изменениях.
 */
export const useDraftsStore = create<DraftsState>((set, get) => ({
    drafts: {},
    hydrated: false,

    ensureHydrated: () => {
        if (get().hydrated) return Promise.resolve();

        if (!hydratePromise) {
            hydratePromise = AsyncStorage.getItem(STORAGE_KEY)
                .then((raw) => {
                    let drafts: Record<string, Block[]> = {};
                    if (raw) {
                        try {
                            const parsed = JSON.parse(raw);
                            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                                drafts = parsed as Record<string, Block[]>;
                            }
                        } catch (error) {
                            console.error('💾 Failed to parse chat drafts:', error);
                        }
                    }
                    set({ drafts, hydrated: true });
                })
                .catch((error) => {
                    console.error('💾 Failed to load chat drafts:', error);
                    set({ hydrated: true });
                })
                .finally(() => {
                    hydratePromise = null;
                });
        }

        return hydratePromise;
    },

    setDraft: (key, blocks) => {
        const drafts = { ...get().drafts, [key]: blocks };
        set({ drafts });
        persist(drafts);
    },

    clearDraft: (key) => {
        if (!(key in get().drafts)) return;
        const drafts = { ...get().drafts };
        delete drafts[key];
        set({ drafts });
        persist(drafts);
    },
}));