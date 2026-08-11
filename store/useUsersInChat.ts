import { create } from 'zustand';
import { User } from '../dto/messenger';

type UsersInChatState = {
    usersInChat: Map<string, User>;
    initUsers: (users: User[]) => void; 
    setUserInChat: (user: User) => void;
    removeUserInChat: (userId: string) => void;
};

export const useUsersInChat = create<UsersInChatState>((set) => ({
    usersInChat: new Map(),

    initUsers: (users: User[]) => 
        set(() => ({
            usersInChat: new Map(users.map(user => [user.id, user]))
    })),

    setUserInChat: (user: User) => 
        set((state) => {
            const newMap = new Map(state.usersInChat);
            newMap.set(user.id, user);
            return { usersInChat: newMap };
        }),

    removeUserInChat: (userId: string) => 
        set((state) => {
            const newMap = new Map(state.usersInChat);
            newMap.delete(userId);
            return { usersInChat: newMap };
        }),
}));
