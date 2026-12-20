import { ChannelMember } from '@/dto/channels';
import { GroupMember } from '@/dto/group';
import { Role } from '@/dto/roles';
import { create } from 'zustand';

type membersState = {
    members: Map<string, ChannelMember | GroupMember>;
    roles: Map<string, Role>;
    initChannelMembers: (members: ChannelMember[] | GroupMember[]) => void;
    initRoles: (roles: Role[]) => void;
    setChannelMember: (member: ChannelMember | GroupMember) => void;
    setRole: (role: Role) => void;
    removeChannelMember: (memberId: string) => void;
    removeRole: (roleId: string) => void;
    getMemberRole: (memberId: string) => Role | undefined;
};

export const useChannelMembers = create<membersState>((set, get) => ({
    members: new Map(),
    roles: new Map(),

    initChannelMembers: (members: ChannelMember[] | GroupMember[]) => 
        set(() => ({
            members: new Map(members.map(member => [member.user_id, member]))
        })),

    initRoles: (roles: Role[]) => 
        set(() => ({
            roles: new Map(roles.map(role => [role.id, role]))
        })),

    setChannelMember: (member: ChannelMember | GroupMember) => 
        set((state) => {
            const newMap = new Map(state.members);
            newMap.set(member.user_id, member);
            return { members: newMap };
        }),

    setRole: (role: Role) => 
        set((state) => {
            const newMap = new Map(state.roles);
            newMap.set(role.id, role);
            return { roles: newMap };
        }),

    removeChannelMember: (memberId: string) => 
        set((state) => {
            const newMap = new Map(state.members);
            newMap.delete(memberId);
            return { members: newMap };
        }),

    removeRole: (roleId: string) => 
        set((state) => {
            const newMap = new Map(state.roles);
            newMap.delete(roleId);
            return { roles: newMap };
        }),

    getMemberRole: (memberId: string) => {
        const state = get();
        const member = state.members.get(memberId);
        if (!member || !('role_id' in member)) return undefined;
        return state.roles.get(member.role_id);
    },
}));
