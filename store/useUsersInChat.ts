import { UserProfile } from '@/dto/dto';
import { create } from 'zustand';

type UserInChatState = {
    usersInChat: Map<string, UserProfile>;
    initUsers: (users: UserProfile[]) => void; 
    setUserInChat: (user: UserProfile) => void;
    removeUserInChat: (userId: string) => void;
};

export const useUsersInChat = create<UserInChatState>((set) => ({
    usersInChat: new Map(),

    initUsers: (users: UserProfile[]) => 
        set(() => ({
            usersInChat: new Map(users.map(user => [user.id, user]))
    })),

    setUserInChat: (user: UserProfile) => 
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
