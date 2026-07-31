
import { create } from 'zustand';
import { Reaction } from '../dto/messenger';

type ReactionsState = {
    reactions: Map<string, Reaction[]>;
    initReactions: (reactions: Reaction[]) => void; 
    setReactionOnMessage: (reaction: Reaction) => void;
    removeReactionOnMessage: (reaction: Reaction) => void;
};

export const useReactionsInChat = create<ReactionsState>((set) => ({
    reactions: new Map(),

    initReactions: (reactionsArray: Reaction[]) => 
        set(() => {
            const newMap = new Map<string, Reaction[]>();
            
            reactionsArray.forEach((reaction) => {
                const msgId = reaction.MessageID;
                if (!newMap.has(msgId)) {
                    newMap.set(msgId, []);
                }
                newMap.get(msgId)!.push(reaction);
            });

            return { reactions: newMap };
    }),



    setReactionOnMessage: (reaction: Reaction) => 
        set((state) => {
            const newMap = new Map(state.reactions);
            const msgId = reaction.MessageID;
            
            const currentReactions = newMap.get(msgId) || [];
            
            const exists = currentReactions.some(r => r.id === reaction.id);
            
            let updatedReactions;
            if (exists) {
                updatedReactions = currentReactions.map(r => r.id === reaction.id ? reaction : r);
            } else {
                updatedReactions = [...currentReactions, reaction];
            }
            
            newMap.set(msgId, updatedReactions);
            return { reactions: newMap };
        }),

    removeReactionOnMessage: (reaction: Reaction) => 
        set((state) => {
            const msgId = reaction.MessageID;
            if (!state.reactions.has(msgId)) return {};

            const newMap = new Map(state.reactions);
            const currentReactions = newMap.get(msgId) || [];
            
            const updatedReactions = currentReactions.filter(r => r.id !== reaction.id);
            
            if (updatedReactions.length === 0) {
                newMap.delete(msgId);
            } else {
                newMap.set(msgId, updatedReactions);
            }
            
            return { reactions: newMap };
        }),
}));
