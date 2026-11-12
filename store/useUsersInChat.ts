import { ChannelMember } from '@/dto/channels';
import { GroupMember } from '@/dto/group';
import { PersonalChat } from '@/dto/personalChat';
import { create } from 'zustand';

type MembersInChatState = {
    membersInChat: Map<string, ChannelMember | GroupMember | PersonalChat>;
    initMembers: (member: ChannelMember[] | GroupMember[] | PersonalChat) => void; 
    setMemberInChat: (member: ChannelMember | GroupMember | PersonalChat) => void;
    removeMemberInChat: (memberId: string) => void;
};

export const useUsersInChat = create<MembersInChatState>((set) => ({
    membersInChat: new Map(),

    initMembers: (member: ChannelMember[] | GroupMember[] | PersonalChat) =>
    set(() => ({
        membersInChat: new Map(
            (Array.isArray(member) ? member : [member]).map(m => [m.user_id, m])
        )
    })),

    setMemberInChat: (member: ChannelMember | GroupMember | PersonalChat) => 
        set((state) => {
            const newMap = new Map(state.membersInChat);
            newMap.set(member.user_id, member);
            return { membersInChat: newMap };
        }),

    removeMemberInChat: (memberId: string) => 
        set((state) => {
            const newMap = new Map(state.membersInChat);
            newMap.delete(memberId);
            return { membersInChat: newMap };
        }),
}));
