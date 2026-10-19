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