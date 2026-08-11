import { create } from 'zustand';
import { ChannelMember, GroupMember, Role } from '../dto/messenger';

type ChannelMembersState = {
    channelMembers: Map<string, ChannelMember | GroupMember>;
    roles: Map<string, Role>;
    initChannelMembers: (members: ChannelMember[] | GroupMember[]) => void;
    initRoles: (roles: Role[]) => void;
    setChannelMember: (member: ChannelMember | GroupMember) => void;
    setRole: (role: Role) => void;
    removeChannelMember: (memberId: string) => void;
    removeRole: (roleId: string) => void;
    getMemberRole: (memberId: string) => Role | undefined;
};

export const useChannelMembers = create<ChannelMembersState>((set, get) => ({
    channelMembers: new Map(),
    roles: new Map(),

    initChannelMembers: (members: ChannelMember[] | GroupMember[]) => 
        set(() => ({
            channelMembers: new Map(members.map(member => [member.user_id, member]))
        })),

    initRoles: (roles: Role[]) => 
        set(() => ({
            roles: new Map(roles.map(role => [role.id, role]))
        })),

    setChannelMember: (member: ChannelMember | GroupMember) => 
        set((state) => {
            const newMap = new Map(state.channelMembers);
            newMap.set(member.user_id, member);
            return { channelMembers: newMap };
        }),

    setRole: (role: Role) => 
        set((state) => {
            const newMap = new Map(state.roles);
            newMap.set(role.id, role);
            return { roles: newMap };
        }),

    removeChannelMember: (memberId: string) => 
        set((state) => {
            const newMap = new Map(state.channelMembers);
            newMap.delete(memberId);
            return { channelMembers: newMap };
        }),

    removeRole: (roleId: string) => 
        set((state) => {
            const newMap = new Map(state.roles);
            newMap.delete(roleId);
            return { roles: newMap };
        }),

    getMemberRole: (memberId: string) => {
        const state = get();
        const member = state.channelMembers.get(memberId);
        if (!member || !('role_id' in member)) return undefined;
        return state.roles.get(member.role_id);
    },
}));