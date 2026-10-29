import { create } from 'zustand';
import type { Statuses } from '@/dto/messages';

type UserPresenceState = {
    presences: Map<string, Statuses>;
    onlineUsers: Set<string>;
    setPresence: (userID: string, presence: Statuses) => void;
    setPresenties: (presences: Map<string, Statuses>) => void;
    updateOnlineUsers: (userIDs: string[], isOnline: boolean) => void;
    setOnlineUsers: (userIDs: string[]) => void;
    getPresence: (userID: string) => Statuses | undefined;
    getOnlineUserIDs: () => string[];
};

export const useUserPresence = create<UserPresenceState>((set, get) => ({
    presences: new Map(),
    onlineUsers: new Set(),

    setPresence: (userID, presence) =>
        set((state) => {
            const next = new Map(state.presences);
            next.set(userID, presence);
            return { presences: next };
        }),

    setPresenties: (presences) => set({ presences }),

    updateOnlineUsers: (userIDs, isOnline) =>
        set((state) => {
            const nextOnline = new Set(state.onlineUsers);
            userIDs.forEach((userID) => {
                if (isOnline) {
                    nextOnline.add(userID);
                } else {
                    nextOnline.delete(userID);
                }
            });
            return { onlineUsers: nextOnline };
        }),

    setOnlineUsers: (userIDs) => set({ onlineUsers: new Set(userIDs) }),

    getPresence: (userID) => get().presences.get(userID),

    getOnlineUserIDs: () => Array.from(get().onlineUsers),
}));
