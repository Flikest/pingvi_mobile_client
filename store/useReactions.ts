import { create } from 'zustand';
import { Reaction } from '../dto/messenger';

export type LocalReaction = Reaction & { _pending?: boolean; _tempId?: string };

type ReactionsState = {
    reactions: Map<string, LocalReaction[]>;
    initReactions: (reactions: Reaction[]) => void;
    setReactionOnMessage: (reaction: LocalReaction) => void;
    removeReactionOnMessage: (reaction: LocalReaction) => void;
    confirmReaction: (tempId: string, serverReaction: Reaction) => void;
    rollbackReaction: (tempId: string) => void;
};

export const useReactionsInChat = create<ReactionsState>((set) => ({
    reactions: new Map(),

    initReactions: (reactionsArray: Reaction[]) =>
        set(() => {
            const safe = Array.isArray(reactionsArray) ? reactionsArray : [];
            const newMap = new Map<string, LocalReaction[]>();
            safe.forEach((reaction) => {
                const msgId = reaction.message_id;
                if (!newMap.has(msgId)) newMap.set(msgId, []);
                newMap.get(msgId)!.push(reaction);
            });
            return { reactions: newMap };
        }),


    setReactionOnMessage: (reaction: LocalReaction) =>
        set((state) => {
            const newMap = new Map(state.reactions);
            const msgId = reaction.message_id;
            const current = newMap.get(msgId) ?? [];

            const exists = current.some((r) => r.id === reaction.id);
            const updated = exists
                ? current.map((r) => (r.id === reaction.id ? reaction : r))
                : [...current, reaction];

            newMap.set(msgId, updated);
            return { reactions: newMap };
        }),

    removeReactionOnMessage: (reaction: LocalReaction) =>
        set((state) => {
            const msgId = reaction.message_id;
            if (!state.reactions.has(msgId)) return {};

            const newMap = new Map(state.reactions);
            const current = newMap.get(msgId) ?? [];
            const updated = current.filter((r) => r.id !== reaction.id);

            if (updated.length === 0) newMap.delete(msgId);
            else newMap.set(msgId, updated);

            return { reactions: newMap };
        }),

    confirmReaction: (tempId, serverReaction) =>
        set((state) => {
            const newMap = new Map(state.reactions);
            for (const [msgId, list] of newMap) {
                const idx = list.findIndex((r) => r._tempId === tempId);
                if (idx !== -1) {
                    const updated = [...list];
                    updated[idx] = { ...serverReaction };
                    newMap.set(msgId, updated);
                    return { reactions: newMap };
                }
            }
            return state;
        }),

    rollbackReaction: (tempId) =>
        set((state) => {
            const newMap = new Map(state.reactions);
            for (const [msgId, list] of newMap) {
                const filtered = list.filter((r) => r._tempId !== tempId);
                if (filtered.length === 0) newMap.delete(msgId);
                else newMap.set(msgId, filtered);
            }
            return { reactions: newMap };
        }),
}));
