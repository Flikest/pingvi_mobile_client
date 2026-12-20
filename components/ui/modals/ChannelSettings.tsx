import { useAppAlert } from "@/alert/Alert";
import {
    deleteChannel,
    kickChannelMember,
    leaveFromChannel,
    updateChannelMember,
    updateChannels
} from "@/api/channels";
import { createDirectory, deleteDirectory, updateDirectory } from "@/api/directory";
import { uploadToFileStorage } from "@/api/fileStorage";
import {
    createRole,
    deleteRole,
    updateRole,
} from "@/api/roles";
import {
    createTopic,
    deleteTopic,
    updateTopic,
} from "@/api/topics";
import { PERMISSION_LABELS } from "@/constants/permissions";
import { ChannelMember } from "@/dto/channels";
import { Directory } from "@/dto/directories";
import type { Role } from "@/dto/roles";
import { Topic } from "@/dto/topics";
import { useChannelMembers } from "@/store/useChannelMembers";
import Feather from '@expo/vector-icons/Feather';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import {
    Gesture,
    GestureDetector,
    GestureHandlerRootView,
    ScrollView,
} from "react-native-gesture-handler";
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
} from "react-native-reanimated";

const PERM = {
    MANAGE_MEMBERS: 0,
    MANAGE_ROLES: 1,
    MANAGE_CHANNEL: 2,
    SEND_MESSAGES: 3,
    MANAGE_ROLES_HIERARCHY: 4,
    MANAGE_TOPICS: 5,
    PARTICIPATE_TOPICS: 6,
} as const;

const hasPermission = (mask: string | number, bitIndex: number): boolean => {
    if (typeof mask === 'string' && /^[01]+$/.test(mask)) {
        const fromRight = mask.length - 1 - bitIndex;
        return fromRight >= 0 && mask[fromRight] === '1';
    }
    const n = typeof mask === 'string' ? parseInt(mask, 10) : mask;
    if (Number.isNaN(n)) return false;
    const bit = 1 << bitIndex;
    return (n & bit) === bit;
};

type PermBit = {
    bit: number;
    label: string;
    description: string;
};

const ROLE_PERM_BITS: PermBit[] = [
    { bit: PERM.MANAGE_MEMBERS,         label: 'Members',         description: 'Add / kick members' },
    { bit: PERM.MANAGE_ROLES,           label: 'Roles',           description: 'Assign / revoke roles' },
    { bit: PERM.MANAGE_CHANNEL,         label: 'Channel',         description: 'Update / delete channel' },
    { bit: PERM.SEND_MESSAGES,          label: 'Messages',        description: 'Send messages' },
    { bit: PERM.MANAGE_ROLES_HIERARCHY, label: 'Roles hierarchy', description: 'Create / update / delete roles & nesting' },
    { bit: PERM.MANAGE_TOPICS,          label: 'Topics',          description: 'Manage topics' },
    { bit: PERM.PARTICIPATE_TOPICS,     label: 'Participate',     description: 'Participate in topics' },
];

const maskToBits = (mask: string | number | null | undefined): number => {
    if (mask == null) return 0;
    if (typeof mask === 'string' && /^[01]+$/.test(mask)) {
        let n = 0;
        for (let i = 0; i < mask.length; i++) {
            if (mask[mask.length - 1 - i] === '1') n |= (1 << i);
        }
        return n;
    }
    const n = typeof mask === 'string' ? parseInt(mask, 10) : mask;
    return Number.isNaN(n) ? 0 : n;
};

const bitsToMaskString = (bits: number): string => {
    let s = '';
    for (let i = 6; i >= 0; i--) {
        s += (bits & (1 << i)) ? '1' : '0';
    }
    return s;
};

const getRoleName = (role: Role): string => {
    const r = role as any;
    return r.name ?? r.Name ?? '';
};
const getRoleColor = (role: Role): string => {
    const r = role as any;
    return r.color ?? r.Color ?? '#4ecdc4';
};
const getRoleMentionable = (role: Role): boolean => {
    const r = role as any;
    return r.is_mentionable ?? r.IsMentionable ?? true;
};
const getRoleDefault = (role: Role): boolean => {
    const r = role as any;
    return r.is_default ?? r.IsDefault ?? false;
};
const getRolePermissions = (role: Role): string | number => {
    const r = role as any;
    return r.permissions ?? r.Permissions ?? '0000000';
};

const getMemberRoleId = (member: ChannelMember): string | null => {
    const m = member as any;
    const id = m.role_id ?? m.RoleId ?? m.roleId ?? null;
    return typeof id === 'string' && id.length > 0 ? id : null;
};

const isValidUri = (uri: unknown): uri is string =>
    typeof uri === 'string' && uri.trim().length > 0;

const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const isNilUuid = (v: unknown): boolean =>
    typeof v === 'string' &&
    (v === NIL_UUID || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(v));

const stripDirPrefix = (name: string): string => {
    const slash = name.lastIndexOf('/');
    return slash === -1 ? name : name.slice(slash + 1);
};

const OVERLAY_HALF_HEIGHT = 24;

async function openGallery(): Promise<string | null> {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
        return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
    });

    if (result.canceled || !result.assets?.[0]) return null;
    return result.assets[0].uri;
}

type SettingsTab = 'topics' | 'roles' | 'members' | 'general';

type MenuTarget =
    | { kind: 'topic'; id: string }
    | { kind: 'directory'; id: string }
    | { kind: 'role'; id: string }
    | { kind: 'member'; id: string }
    | null;

type InlineForm =

    | { kind: 'topic'; mode: 'create'; dirId?: string | null }
    | { kind: 'topic'; mode: 'update'; topic: Topic }
    | { kind: 'directory'; mode: 'create' }
    | { kind: 'directory'; mode: 'update'; dir: Directory }
    | { kind: 'role'; mode: 'create' }
    | { kind: 'role'; mode: 'update'; role: Role }
    | { kind: 'member'; mode: 'assign'; member: ChannelMember }
    | null;

type DirLayout = { y: number; height: number };

function findDirAtYWorklet(
    screenY: number,
    scrollTop: number,
    scrollOffset: number,
    layouts: Record<string, DirLayout>,
): string | null | undefined {
    'worklet';
    const contentY = (screenY - scrollTop) + scrollOffset;
    const PAD = 6;

    for (const key in layouts) {
        const layout = layouts[key];
        if (!layout) continue;
        const top = layout.y - PAD;
        const bottom = layout.y + layout.height + PAD;
        if (contentY >= top && contentY <= bottom) {
            return key === 'none' ? null : key;
        }
    }

    return undefined;
}

export function ChannelSettings(props: {
    visible: boolean;
    onClose: () => void;
    avatars: string[];
    topics: Topic[];
    directorys: Directory[];
    members: ChannelMember[];
    roles: Role[];
    permissions: string | number;
    channelName?: string;
    channelDescription?: string;
    channelId: string;
    onChannelDeleted?: () => void;
    onChannelLeft?: () => void;
    onTopicsChanged?: (topics: Topic[]) => void;
    onDirectoriesChanged?: (directories: Directory[]) => void;
}) {
    const {
        visible,
        onClose,
        avatars,
        topics: topicsProp,
        directorys: directorysProp,
        members: membersProp,
        roles: rolesProp,
        permissions,
        channelName = 'Channel',
        channelDescription = '',
        channelId,
        onChannelDeleted,
        onChannelLeft,
        onTopicsChanged,
        onDirectoriesChanged,
    } = props;

    const alert = useAppAlert();

    const [activeTab, setActiveTab] = useState<SettingsTab>('topics');
    const [menuTarget, setMenuTarget] = useState<MenuTarget>(null);
    const [inlineForm, setInlineForm] = useState<InlineForm>(null);
    const [busy, setBusy] = useState<string | null>(null);

    const [topics, setTopics] = useState<Topic[]>(topicsProp);
    const [directorys, setDirectorys] = useState<Directory[]>(directorysProp);
    const [members, setMembers] = useState<ChannelMember[]>(membersProp);

    useEffect(() => setTopics(topicsProp), [topicsProp]);
    useEffect(() => setDirectorys(directorysProp), [directorysProp]);
    useEffect(() => setMembers(membersProp), [membersProp]);


    const initRolesStore = useChannelMembers((s) => s.initRoles);
    const initMembersStore = useChannelMembers((s) => s.initChannelMembers);
    const rolesInChat = useChannelMembers((state) => state.roles);

    const roles: Role[] = useMemo(
        () => Array.from(rolesInChat.values()),
        [rolesInChat],
    );

    const [channelAvatars, setChannelAvatars] = useState<string[]>(avatars);

    useEffect(() => {
        setChannelAvatars(avatars);
    }, [avatars]);

    const [draftName, setDraftName] = useState(channelName);
    const [draftDescription, setDraftDescription] = useState(channelDescription);
    const [draftAvatar, setDraftAvatar] = useState<string | null>(avatars[0] ?? null);

    useEffect(() => {
        setDraftName(channelName);
        setDraftDescription(channelDescription);
        setDraftAvatar(avatars[0] ?? null);
    }, [channelName, channelDescription, avatars]);

    const [formName, setFormName] = useState('');
    const [formDirId, setFormDirId] = useState<string | null>(null);
    const [formTopicType, setFormTopicType] = useState<'text' | 'voice'>('text');
    const [formRoleColor, setFormRoleColor] = useState('#4ecdc4');
    const [formRoleMentionable, setFormRoleMentionable] = useState(true);
    const [formRolePermissions, setFormRolePermissions] = useState<number>(0);
    const [formMemberRoleId, setFormMemberRoleId] = useState<string | null>(null);

    useEffect(() => {
        setMenuTarget(null);
        setInlineForm(null);
    }, [activeTab, visible]);

    const canManageMembers = useMemo(
        () => hasPermission(permissions, PERM.MANAGE_MEMBERS),
        [permissions],
    );
    const canManageRoles = useMemo(
        () =>
            hasPermission(permissions, PERM.MANAGE_ROLES_HIERARCHY) ||
            hasPermission(permissions, PERM.MANAGE_ROLES),
        [permissions],
    );
    const canAssignRoles = useMemo(
        () => canManageRoles || canManageMembers,
        [canManageRoles, canManageMembers],
    );
    const canManageChannel = useMemo(
        () => hasPermission(permissions, PERM.MANAGE_CHANNEL),
        [permissions],
    );
    const canManageTopics = useMemo(
        () => hasPermission(permissions, PERM.MANAGE_TOPICS),
        [permissions],
    );

    const topicsByDir = useMemo(() => {
        const map = new Map<string | null, Topic[]>();
        for (const t of topics) {
            let dirId: string | null =
                (t as { directory_id?: string | null }).directory_id ?? null;

            if (isNilUuid(dirId)) dirId = null;

            if (dirId == null && typeof t.name === 'string') {
                const slash = t.name.lastIndexOf('/');
                if (slash !== -1) {
                    const prefix = t.name.slice(0, slash);
                    const found = directorys.find((d) => d.name === prefix);
                    dirId = found?.id ?? null;
                }
            }

            if (dirId != null && !directorys.some((d) => d.id === dirId)) {
                dirId = null;
            }

            if (!map.has(dirId)) map.set(dirId, []);
            map.get(dirId)!.push(t);
        }
        for (const arr of map.values()) {
            arr.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
        }
        return map;
    }, [topics, directorys]);

    const looseTopics = topicsByDir.get(null) ?? [];

    const scrollViewRef = useRef<ScrollView>(null);
    const scrollContainerRef = useRef<View>(null);

    const dirLayoutsRef = useRef<Record<string, DirLayout>>({});

    const dragY = useSharedValue(0);
    const scrollTopSV = useSharedValue(0);
    const scrollOffsetSV = useSharedValue(0);
    const dirLayoutsSV = useSharedValue<Record<string, DirLayout>>({});
    const dropTargetSV = useSharedValue<string | null | undefined>(undefined);
    const isDraggingSV = useSharedValue(false);

    const [draggingTopic, setDraggingTopic] = useState<Topic | null>(null);
    const draggingTopicRef = useRef<Topic | null>(null);

    const closeMenu = useCallback(() => setMenuTarget(null), []);

    useEffect(() => {
        const validKeys = new Set<string>(directorys.map((d) => d.id));
        if (looseTopics.length > 0) validKeys.add('none');

        let changed = false;
        for (const key of Object.keys(dirLayoutsRef.current)) {
            if (!validKeys.has(key)) {
                delete dirLayoutsRef.current[key];
                changed = true;
            }
        }
        if (changed) {
            dirLayoutsSV.value = { ...dirLayoutsRef.current };
        }
    }, [directorys, looseTopics.length, dirLayoutsSV]);

    const withBusy = useCallback(async (key: string, fn: () => Promise<void>) => {
        setBusy(key);
        try {
            await fn();
        } catch (e) {
            console.error(`[ChannelSettings] ${key} failed`, e);
            alert.show({
                type: 'error',
                title: 'Error',
                message: e instanceof Error ? e.message : String(e),
            });
        } finally {
            setBusy(null);
        }
    }, [alert]);

    const applyTopics = useCallback((next: Topic[]) => {
        setTopics(next);
        onTopicsChanged?.(next);
    }, [onTopicsChanged]);

    const applyDirectories = useCallback((next: Directory[]) => {
        setDirectorys(next);
        onDirectoriesChanged?.(next);
    }, [onDirectoriesChanged]);

    const applyAvatars = useCallback((next: string[]) => {
        setChannelAvatars(next);
    }, []);

    const handleDragStartJS = useCallback((topic: Topic) => {
        if (!canManageTopics) return;
        setMenuTarget(null);
        setInlineForm(null);

        dirLayoutsSV.value = { ...dirLayoutsRef.current };
        scrollContainerRef.current?.measureInWindow((_x, y) => {
            scrollTopSV.value = y;
        });

        draggingTopicRef.current = topic;
        setDraggingTopic(topic);
        dropTargetSV.value = undefined;
        isDraggingSV.value = true;
    }, [canManageTopics, dirLayoutsSV, dropTargetSV, isDraggingSV, scrollTopSV]);



    const handleDragEndJS = useCallback(async (targetDirId: string | null | undefined) => {
        const topic = draggingTopicRef.current;
        draggingTopicRef.current = null;
        setDraggingTopic(null);
        dropTargetSV.value = undefined;
        isDraggingSV.value = false;

        if (!topic) return;
        if (targetDirId === undefined) return;

        let currentDirId: string | null =
            (topic as { directory_id?: string | null }).directory_id ?? null;
        if (isNilUuid(currentDirId)) currentDirId = null;

        if (currentDirId == null && typeof topic.name === 'string') {
            const slash = topic.name.lastIndexOf('/');
            if (slash !== -1) {
                const prefix = topic.name.slice(0, slash);
                const found = directorys.find((d) => d.name === prefix);
                currentDirId = found?.id ?? null;
            }
        }

        if (currentDirId === targetDirId) return;


        const targetDir = targetDirId
            ? directorys.find((d) => d.id === targetDirId)
            : null;

        const baseName = stripDirPrefix(topic.name);
        const fullName = targetDir ? `${targetDir.name}/${baseName}` : baseName;


        await withBusy('topic-move', async () => {
            const updated = await updateTopic({
                id: topic.id,
                channel_id: channelId,
                name: fullName,
                topic_type:
                    ((topic as { topic_type?: string }).topic_type === 'voice'
                        ? 'voice'
                        : 'text'),
                directory_id: targetDirId,
            } as any);

            applyTopics(
                topics.map((t) =>
                    t.id === topic.id
                        ? ({
                            ...t,
                            ...(updated ?? {}),
                            name: fullName,
                            directory_id: targetDirId,
                        } as Topic)
                        : t,
                ),
            );
        });
    }, [directorys, channelId, withBusy, topics, applyTopics, dropTargetSV, isDraggingSV]);

    const openCreateTopic = useCallback((dirId: string | null = null) => {
        setFormName('');
        setFormDirId(dirId);
        setFormTopicType('text');
        setInlineForm({ kind: 'topic', mode: 'create', dirId });
    }, []);
    const openUpdateTopic = useCallback((topic: Topic) => {
        setFormName(stripDirPrefix(topic.name));
        const rawDirId = (topic as { directory_id?: string | null }).directory_id ?? null;
        setFormDirId(isNilUuid(rawDirId) ? null : rawDirId);
        setFormTopicType(
            ((topic as { topic_type?: string }).topic_type as 'text' | 'voice') ?? 'text',
        );
        setInlineForm({ kind: 'topic', mode: 'update', topic });
    }, []);

    const submitTopicForm = useCallback(async () => {
        if (!inlineForm || inlineForm.kind !== 'topic') return;

        if (inlineForm.mode === 'create' || inlineForm.mode === 'update') {
            if (!formName.trim()) {
                alert.show({
                    type: 'warning',
                    title: 'Validation',
                    message: 'Topic name is required.',
                });
                return;
            }
        }

        await withBusy('topic-save', async () => {
            const dir = formDirId ? directorys.find((d) => d.id === formDirId) : null;

            if (inlineForm.mode === 'create') {
                const fullName = dir ? `${dir.name}/${formName.trim()}` : formName.trim();
                const created = await createTopic({
                    channel_id: channelId,
                    name: fullName,
                    topic_type: formTopicType,
                    directory_id: formDirId,
                } as any);
                if (created) {
                    applyTopics([created, ...topics]);
                }
            } else if (inlineForm.mode === 'update') {
                const fullName = dir ? `${dir.name}/${formName.trim()}` : formName.trim();
                const updated = await updateTopic({
                    id: inlineForm.topic.id,
                    channel_id: channelId,
                    name: fullName,
                    topic_type: formTopicType,
                    directory_id: formDirId,
                } as any);

                applyTopics(
                    topics.map((t) =>
                        t.id === inlineForm.topic.id
                            ? ({
                                ...t,
                                ...(updated ?? {}),
                                name: fullName,
                                topic_type: formTopicType,
                                directory_id: formDirId,
                            } as Topic)
                            : t,
                    ),
                );
            }
            setInlineForm(null);
        });
    }, [inlineForm, formName, formDirId, formTopicType, directorys, channelId, withBusy, topics, applyTopics, alert]);

    const handleDeleteTopic = useCallback(async (topic: Topic) => {
        alert.show({
            type: 'confirm',
            title: 'Delete topic',
            message: `Delete "${stripDirPrefix(topic.name)}"?`,
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Delete',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('topic-delete', async () => {
                            await deleteTopic({ id: topic.id, channel_id: channelId } as any);
                            applyTopics(topics.filter((t) => t.id !== topic.id));
                        }),
                },
            ],
        });
        closeMenu();
    }, [channelId, withBusy, topics, applyTopics, closeMenu, alert]);

    const openCreateDirectory = useCallback(() => {
        setFormName('');
        setInlineForm({ kind: 'directory', mode: 'create' });
    }, []);

    const openUpdateDirectory = useCallback((dir: Directory) => {
        setFormName(dir.name);
        setInlineForm({ kind: 'directory', mode: 'update', dir });
    }, []);

    const submitDirectoryForm = useCallback(async () => {
        if (!inlineForm || inlineForm.kind !== 'directory') return;
        if (!formName.trim()) {
            alert.show({
                type: 'warning',
                title: 'Validation',
                message: 'Directory name is required.',
            });
            return;
        }
        await withBusy('dir-save', async () => {
            if (inlineForm.mode === 'create') {
                const created = await createDirectory({
                    channel_id: channelId,
                    name: formName.trim(),
                });
                if (created) applyDirectories([...directorys, created]);
            } else if (inlineForm.mode === 'update') {
                const updated = await updateDirectory({
                    id: inlineForm.dir.id,
                    channel_id: channelId,
                    name: formName.trim(),
                });
                applyDirectories(
                    directorys.map((d) =>
                        d.id === inlineForm.dir.id
                            ? { ...d, ...(updated ?? {}), name: formName.trim() }
                            : d,
                    ),
                );
            }
            setInlineForm(null);
        });
    }, [inlineForm, formName, channelId, withBusy, directorys, applyDirectories, alert]);
    const handleDeleteDirectory = useCallback(async (dir: Directory) => {
        alert.show({
            type: 'confirm',
            title: 'Delete directory',
            message: `Delete "${dir.name}"? Topics inside will become loose.`,
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Delete',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('dir-delete', async () => {
                            await deleteDirectory({ id: dir.id, channel_id: channelId });
                            applyDirectories(directorys.filter((d) => d.id !== dir.id));
                        }),
                },
            ],
        });
        closeMenu();
    }, [channelId, withBusy, directorys, applyDirectories, closeMenu, alert]);

    const openCreateRole = useCallback(() => {
        setFormName('');
        setFormRoleColor('#4ecdc4');
        setFormRoleMentionable(true);
        setFormRolePermissions(0);
        setInlineForm({ kind: 'role', mode: 'create' });
    }, []);

    const openUpdateRole = useCallback((role: Role) => {
        setFormName(getRoleName(role));
        setFormRoleColor(getRoleColor(role));
        setFormRoleMentionable(getRoleMentionable(role));
        setFormRolePermissions(maskToBits(getRolePermissions(role)));
        setInlineForm({ kind: 'role', mode: 'update', role });
    }, []);

    const submitRoleForm = useCallback(async () => {
        if (!inlineForm || inlineForm.kind !== 'role') return;
        if (!formName.trim()) {
            alert.show({
                type: 'warning',
                title: 'Validation',
                message: 'Role name is required.',
            });
            return;
        }
        const permissionsMask = bitsToMaskString(formRolePermissions);

        await withBusy('role-save', async () => {
            if (inlineForm.mode === 'create') {
                const created = await createRole({
                    channel_id: channelId,
                    name: formName.trim(),
                    color: formRoleColor,
                    is_mentionable: formRoleMentionable,
                    permissions: permissionsMask,
                } as any);
                if (created) initRolesStore([...roles, created]);
            } else if (inlineForm.mode === 'update') {
                const updated = await updateRole({
                    id: inlineForm.role.id,
                    channel_id: channelId,
                    name: formName.trim(),
                    color: formRoleColor,
                    is_mentionable: formRoleMentionable,
                    permissions: permissionsMask,
                } as any);
                if (updated) {
                    initRolesStore(roles.map((r) => (r.id === updated.id ? updated : r)));
                }
            }
            setInlineForm(null);
        });
    }, [inlineForm, formName, formRoleColor, formRoleMentionable, formRolePermissions, channelId, withBusy, initRolesStore, roles, alert]);

    const handleDeleteRole = useCallback(async (role: Role) => {
        alert.show({
            type: 'confirm',
            title: 'Delete role',
            message: `Delete "${getRoleName(role) || role.id}"?`,
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Delete',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('role-delete', async () => {
                            await deleteRole({ id: role.id, channel_id: channelId } as any);
                            initRolesStore(roles.filter((r) => r.id !== role.id));
                        }),
                },
            ],
        });
        closeMenu();
    }, [channelId, withBusy, initRolesStore, roles, closeMenu, alert]);

    const openAssignRole = useCallback((member: ChannelMember) => {
        setFormMemberRoleId(getMemberRoleId(member));
        setInlineForm({ kind: 'member', mode: 'assign', member });
    }, []);

    const submitAssignRoleForm = useCallback(async () => {
        if (!inlineForm || inlineForm.kind !== 'member') return;
        const member = inlineForm.member;
        const nextRoleId = formMemberRoleId;
        const currentRoleId = getMemberRoleId(member);

        if (nextRoleId === currentRoleId) {
            setInlineForm(null);
            return;
        }

        await withBusy('member-assign-role', async () => {
            const updated = await updateChannelMember({
                ...member,
                role_id: nextRoleId,
            } as ChannelMember);

            const nextMember: ChannelMember = updated ?? {
                ...member,
                role_id: nextRoleId,
            };

            const next = members.map((m) =>
                m.user_id === member.user_id && m.channel_id === member.channel_id
                    ? nextMember
                    : m,
            );
            setMembers(next);
            initMembersStore(next);
            setInlineForm(null);
        });
    }, [inlineForm, formMemberRoleId, members, initMembersStore, withBusy]);


    const handleKickMember = useCallback(async (member: ChannelMember) => {
        alert.show({
            type: 'confirm',
            title: 'Kick member',
            message: `Remove ${member.nickname ?? member.user_id} from channel?`,
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Kick',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('member-kick', async () => {
                            await kickChannelMember({
                                channel_id: member.channel_id,
                                kicked_member_id: member.user_id,
                            });
                            const next = members.filter((m) => m.user_id !== member.user_id);
                            setMembers(next);
                            initMembersStore(next);
                        }),
                },
            ],
        });
        closeMenu();
    }, [withBusy, initMembersStore, members, closeMenu, alert]);

    const uploadAvatar = useCallback(async (uri: string, name: string): Promise<string | null> => {
        try {
            const uploaded = await uploadToFileStorage(
                [{ uri, name, type: 'image/jpeg' }],
                'avatar',
            );
            const fileUrl = uploaded.files?.[0]?.url;
            if (!fileUrl) {
                throw new Error('Storage did not return a file path');
            }
            return fileUrl;
        } catch (error) {
            console.error('[uploadAvatar] error:', error);
            return null;
        }
    }, []);
    const handlePickAvatar = useCallback(async () => {
        if (!canManageChannel) return;

        const uri = await openGallery();
        if (!uri) return;

        setDraftAvatar(uri);
    }, [canManageChannel]);

    const handleUpdateChannel = useCallback(async () => {
        if (!canManageChannel) return;

        await withBusy('channel-save', async () => {
            let avatarUrl: string | null = draftAvatar;
            const isLocalAvatar =
                isValidUri(draftAvatar) && !/^https?:\/\//i.test(draftAvatar);

            if (isLocalAvatar) {
                avatarUrl = await uploadAvatar(draftAvatar, 'channel-avatar.jpg');
                if (!avatarUrl) {
                    throw new Error('Failed to upload avatar');
                }
            }

            const existing = channelAvatars.filter(isValidUri);
            let nextAvatars: string[];

            if (avatarUrl) {
                nextAvatars = [
                    avatarUrl,
                    ...existing.filter((u) => u !== avatarUrl),
                ];
            } else {
                nextAvatars = [];
            }

            await updateChannels({
                id: channelId,
                name: draftName.trim(),
                description: draftDescription.trim(),
                icon_urls: nextAvatars,
            } as any);

            applyAvatars(nextAvatars);
            setDraftAvatar(nextAvatars[0] ?? null);

            alert.show({
                type: 'success',
                title: 'Saved',
                message: 'Channel updated.',
            });
        });
    }, [
        canManageChannel,
        channelId,
        draftName,
        draftDescription,
        draftAvatar,
        channelAvatars,
        uploadAvatar,
        withBusy,
        alert,
        applyAvatars,
    ]);

    const handleDeleteChannel = useCallback(() => {
        alert.show({
            type: 'confirm',
            title: 'Delete channel',
            message: 'Delete this channel permanently?',
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Delete',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('channel-delete', async () => {
                            await deleteChannel({ id: channelId } as any);
                            onChannelDeleted?.();
                            onClose();
                        }),
                },
            ],
        });
    }, [channelId, withBusy, onChannelDeleted, onClose, alert]);

    const handleLeaveChannel = useCallback(() => {
        alert.show({
            type: 'confirm',
            title: 'Leave channel',
            message: 'Leave this channel?',
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Leave',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('channel-leave', async () => {
                            await leaveFromChannel(channelId);
                            onChannelLeft?.();
                            onClose();
                        }),
                },
            ],
        });
    }, [channelId, withBusy, onChannelLeft, onClose, alert]);

    const resetDrafts = useCallback(() => {
        setDraftName(channelName);
        setDraftDescription(channelDescription);
        setDraftAvatar(channelAvatars[0] ?? null);
    }, [channelName, channelDescription, channelAvatars]);

    const renderTabs = () => {
        const tabs: { key: SettingsTab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
            { key: 'topics', label: 'Topics', icon: 'message-square' },
            { key: 'roles', label: 'Roles', icon: 'shield' },
            { key: 'members', label: 'Members', icon: 'users' },
            { key: 'general', label: 'General', icon: 'settings' },
        ];

        return (
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.tabsScroll}
                contentContainerStyle={styles.tabsContent}
            >
                {tabs.map((tab) => (
                    <TouchableOpacity
                        key={tab.key}
                        style={[styles.tab, activeTab === tab.key && styles.tabActive]}
                        onPress={() => setActiveTab(tab.key)}
                        activeOpacity={0.7}
                    >
                        <Feather
                            name={tab.icon}
                            size={15}
                            color={activeTab === tab.key ? '#4ecdc4' : '#8b8f9c'}
                        />
                        <Text
                            style={[
                                styles.tabText,
                                activeTab === tab.key && styles.tabTextActive,
                            ]}
                        >
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        );
    };
    const renderInlineForm = () => {
        if (!inlineForm) return null;

        const isTopic = inlineForm.kind === 'topic';
        const isDir = inlineForm.kind === 'directory';
        const isRole = inlineForm.kind === 'role';
        const isMemberAssign = inlineForm.kind === 'member';
        const isCreateInsideDir =
            inlineForm.kind === 'topic' &&
            inlineForm.mode === 'create' &&
            (inlineForm.dirId ?? null) !== null;

        const title =
            inlineForm.mode === 'create'
                ? isTopic ? 'New topic' : isDir ? 'New directory' : 'New role'
                : isMemberAssign
                    ? 'Assign role'
                    : isTopic ? 'Update topic' : isDir ? 'Update directory' : 'Update role';

        return (
            <View style={styles.formCard}>
                <View style={styles.formHeader}>
                    <Text style={styles.formTitle}>{title}</Text>
                    <TouchableOpacity onPress={() => setInlineForm(null)}>
                        <Feather name="x" size={18} color="#8b8f9c" />
                    </TouchableOpacity>
                </View>

                {isMemberAssign ? (
                    <>
                        <Text style={styles.editLabel}>
                            Member: {inlineForm.member.nickname ?? inlineForm.member.user_id}
                        </Text>
                        <Text style={[styles.editLabel, { marginTop: 12 }]}>Role</Text>
                        <View style={styles.chipsRow}>
                            <TouchableOpacity
                                style={[
                                    styles.chip,
                                    formMemberRoleId === null && styles.chipActive,
                                ]}
                                onPress={() => setFormMemberRoleId(null)}
                            >
                                <Text
                                    style={[
                                        styles.chipText,
                                        formMemberRoleId === null && styles.chipTextActive,
                                    ]}
                                >
                                    no role
                                </Text>
                            </TouchableOpacity>
                            {roles.map((role) => {
                                const rid = role.id;
                                const active = formMemberRoleId === rid;
                                const color = getRoleColor(role);
                                return (
                                    <TouchableOpacity
                                        key={rid}
                                        style={[
                                            styles.chip,
                                            { flexDirection: 'row', alignItems: 'center', gap: 6 },
                                            active && styles.chipActive,
                                        ]}
                                        onPress={() => setFormMemberRoleId(rid)}
                                    >
                                        <View
                                            style={{
                                                width: 10,
                                                height: 10,
                                                borderRadius: 5,
                                                backgroundColor: color,
                                            }}
                                        />
                                        <Text
                                            style={[
                                                styles.chipText,
                                                active && styles.chipTextActive,
                                            ]}
                                            numberOfLines={1}
                                        >
                                            {getRoleName(role) || 'Unnamed role'}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </>
                ) : (
                    <>
                        <Text style={styles.editLabel}>Name</Text>
                        <TextInput
                            style={styles.textInput}
                            value={formName}
                            onChangeText={setFormName}
                            placeholder={isTopic ? 'Topic name' : isDir ? 'Directory name' : 'Role name'}
                            placeholderTextColor="#4a4f5e"
                            maxLength={64}
                        />

                        {isTopic && inlineForm.mode === 'create' && (
                            <>
                                <Text style={[styles.editLabel, { marginTop: 12 }]}>Type</Text>
                                <View style={styles.chipsRow}>
                                    {(['text', 'voice'] as const).map((t) => (
                                        <TouchableOpacity
                                            key={t}
                                            style={[styles.chip, formTopicType === t && styles.chipActive]}
                                            onPress={() => setFormTopicType(t)}
                                        >
                                            <Text
                                                style={[
                                                    styles.chipText,
                                                    formTopicType === t && styles.chipTextActive,
                                                ]}
                                            >
                                                {t}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                {!isCreateInsideDir && (
                                    <>
                                        <Text style={[styles.editLabel, { marginTop: 12 }]}>Directory</Text>
                                        <View style={styles.chipsRow}>
                                            <TouchableOpacity
                                                style={[styles.chip, formDirId === null && styles.chipActive]}
                                                onPress={() => setFormDirId(null)}
                                            >
                                                <Text
                                                    style={[
                                                        styles.chipText,
                                                        formDirId === null && styles.chipTextActive,
                                                    ]}
                                                >
                                                    none
                                                </Text>
                                            </TouchableOpacity>
                                            {directorys.map((d) => (
                                                <TouchableOpacity
                                                    key={d.id}
                                                    style={[styles.chip, formDirId === d.id && styles.chipActive]}
                                                    onPress={() => setFormDirId(d.id)}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.chipText,
                                                            formDirId === d.id && styles.chipTextActive,
                                                        ]}
                                                        numberOfLines={1}
                                                    >
                                                        {d.name}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </>
                                )}
                            </>
                        )}

                        {isRole && (
                            <>
                                <Text style={[styles.editLabel, { marginTop: 12 }]}>Color</Text>
                                <View style={styles.chipsRow}>
                                    {['#4ecdc4', '#ff6b6b', '#4CAF50', '#2196F3', '#FF9800', '#9C27B0'].map((c) => (
                                        <TouchableOpacity
                                            key={c}
                                            style={[
                                                styles.colorChip,
                                                formRoleColor === c && styles.colorChipActive,
                                            ]}
                                            onPress={() => setFormRoleColor(c)}
                                        >
                                            <View style={[styles.colorChipDot, { backgroundColor: c }]} />
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <TouchableOpacity
                                    style={styles.toggleRow}
                                    onPress={() => setFormRoleMentionable((v) => !v)}
                                >
                                    <Feather
                                        name={formRoleMentionable ? 'check-square' : 'square'}
                                        size={16}
                                        color="#4ecdc4"
                                    />
                                    <Text style={styles.toggleLabel}>Mentionable</Text>
                                </TouchableOpacity>

                                <Text style={[styles.editLabel, { marginTop: 12 }]}>Permissions</Text>
                                <Text style={styles.editHint}>
                                    Bitmask: {bitsToMaskString(formRolePermissions)}
                                </Text>
                                <View style={styles.permissionToggleList}>
                                    {ROLE_PERM_BITS.map(({ bit, label, description }) => {
                                        const checked = (formRolePermissions & (1 << bit)) !== 0;
                                        return (
                                            <TouchableOpacity
                                                key={bit}
                                                style={styles.permissionToggleRow}
                                                onPress={() =>
                                                    setFormRolePermissions((prev) =>
                                                        checked ? (prev & ~(1 << bit)) : (prev | (1 << bit)),
                                                    )
                                                }
                                                activeOpacity={0.7}
                                            >
                                                <Feather
                                                    name={checked ? 'check-square' : 'square'}
                                                    size={16}
                                                    color={checked ? '#4ecdc4' : '#6b7280'}
                                                />
                                                <View style={{ flex: 1, minWidth: 0 }}>
                                                    <Text style={styles.permissionToggleLabel}>{label}</Text>
                                                    <Text style={styles.permissionToggleDesc} numberOfLines={1}>
                                                        {description}
                                                    </Text>
                                                </View>
                                                <Text style={styles.permissionBitIndex}>#{bit + 1}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </>
                        )}
                    </>
                )}

                <View style={styles.formActions}>
                    <TouchableOpacity
                        style={styles.cancelEditButton}
                        onPress={() => setInlineForm(null)}
                    >
                        <Text style={styles.cancelEditText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.saveEditButton}
                        onPress={() => {
                            if (isTopic) void submitTopicForm();
                            else if (isDir) void submitDirectoryForm();
                            else if (isRole) void submitRoleForm();
                            else if (isMemberAssign) void submitAssignRoleForm();
                        }}
                        disabled={busy !== null}
                    >
                        {busy ? (
                            <ActivityIndicator size="small" color="#0a0c10" />
                        ) : (
                            <>
                                <Feather name="check" size={16} color="#0a0c10" />
                                <Text style={styles.saveEditText}>Save</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    const renderTopicRow = (topic: Topic, dirId: string | null) => {
        const isMenuOpen = menuTarget?.kind === 'topic' && menuTarget.id === topic.id;
        const isPrivate = (topic as { is_private?: boolean }).is_private;
        const topicType = (topic as { topic_type?: string }).topic_type ?? 'text';
        const topicName = stripDirPrefix(topic.name);
        const isDragging = draggingTopic?.id === topic.id;

        const iconName: keyof typeof Feather.glyphMap =
            topicType === 'voice' ? 'mic' :
            isPrivate ? 'lock' : 'message-square';

        const panGesture = Gesture.Pan()
            .activateAfterLongPress(350)
            .enabled(canManageTopics)
            .onStart((e) => {
                dragY.value = e.absoluteY;
                runOnJS(handleDragStartJS)(topic);
            })
            .onUpdate((e) => {
                dragY.value = e.absoluteY;
                const target = findDirAtYWorklet(
                    e.absoluteY,
                    scrollTopSV.value,
                    scrollOffsetSV.value,
                    dirLayoutsSV.value,
                );
                dropTargetSV.value = target;
            })
            .onEnd(() => {
                runOnJS(handleDragEndJS)(dropTargetSV.value);
            })
            .onFinalize(() => {
                if (isDraggingSV.value) {
                    runOnJS(handleDragEndJS)(dropTargetSV.value);
                }
            });

        return (
            <GestureDetector key={topic.id} gesture={panGesture}>
                <View
                    style={[
                        styles.topicRowWrap,
                        isDragging && styles.topicRowDragging,
                    ]}
                >
                    <View style={styles.topicRow}>
                        <View style={styles.topicRowLeft}>
                            <View style={styles.topicIconWrapper}>
                                <Feather name={iconName} size={15} color="#4ecdc4" />
                            </View>
                            <View style={styles.itemInfo}>
                                <Text style={styles.itemTitle} numberOfLines={1}>
                                    {topicName}
                                </Text>
                                <Text style={styles.itemSubtitle} numberOfLines={1}>
                                    {topicType}
                                    {isPrivate ? ' · private' : ''}
                                </Text>
                            </View>
                        </View>

                        {canManageTopics && (
                            <TouchableOpacity
                                style={styles.menuTrigger}
                                onPress={() =>
                                    setMenuTarget(isMenuOpen ? null : { kind: 'topic', id: topic.id })
                                }
                            >
                                <Feather name="more-vertical" size={18} color="#8b8f9c" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {isMenuOpen && (
                        <View style={styles.menuPopup}>
                            <TouchableOpacity
                                style={styles.menuItem}
                                onPress={() => {
                                    openUpdateTopic(topic);
                                    closeMenu();
                                }}
                            >
                                <Feather name="edit-2" size={14} color="#ffffff" />
                                <Text style={styles.menuItemText}>Update</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.menuItem}
                                onPress={() => void handleDeleteTopic(topic)}
                            >
                                <Feather name="trash-2" size={14} color="#ff6b6b" />
                                <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                    Delete
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </GestureDetector>
        );
    };

    const DropOutline = ({ dirId }: { dirId: string | null }) => {
        const style = useAnimatedStyle(() => {
            const target = dropTargetSV.value;
            const isActive = target !== undefined && target === dirId;
            return {
                opacity: isActive ? 1 : 0,
            };
        });
        return (
            <Animated.View
                pointerEvents="none"
                style={[styles.dropOutline, style]}
            />
        );
    };

    const renderDirectorySection = (dir: Directory | null) => {
        const dirId = dir?.id ?? null;
        const dirTopics = topicsByDir.get(dirId) ?? [];
        const isMenuOpen =
            dir !== null && menuTarget?.kind === 'directory' && menuTarget.id === dir.id;

        const showCreateTopicForm =
            inlineForm?.kind === 'topic' &&
            inlineForm.mode === 'create' &&
            (inlineForm.dirId ?? null) === dirId;

        return (
            <View
                key={dir?.id ?? 'none'}
                style={styles.dirSection}
                onLayout={(e) => {
                    const { y, height } = e.nativeEvent.layout;
                    const key = dirId ?? 'none';
                    dirLayoutsRef.current[key] = { y, height };
                    dirLayoutsSV.value = { ...dirLayoutsRef.current };
                }}

            >
                <View style={styles.dirHeader}>
                    <View style={styles.dirHeaderLeft}>
                        <Feather
                            name={dir ? 'folder' : 'inbox'}
                            size={15}
                            color="rgba(255,255,255,0.55)"
                        />
                        <Text style={styles.dirTitle} numberOfLines={1}>
                            {dir ? dir.name : 'No directory'}
                        </Text>
                        <View style={styles.dirCountBadge}>
                            <Text style={styles.dirCountText}>{dirTopics.length}</Text>
                        </View>
                    </View>
                    {canManageTopics && (
                        <View style={styles.dirHeaderActions}>
                            <TouchableOpacity
                                style={styles.dirAddButton}
                                onPress={() => openCreateTopic(dirId)}
                                activeOpacity={0.7}
                            >
                                <Feather name="plus" size={15} color="#4ecdc4" />
                            </TouchableOpacity>
                            {dir && (
                                <TouchableOpacity
                                    style={styles.menuTrigger}
                                    onPress={() =>
                                        setMenuTarget(
                                            isMenuOpen
                                                ? null
                                                : { kind: 'directory', id: dir.id },
                                        )
                                    }
                                >
                                    <Feather name="more-vertical" size={18} color="#8b8f9c" />
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </View>

                {dir && isMenuOpen && (
                    <View style={styles.menuPopup}>
                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => {
                                openUpdateDirectory(dir);
                                closeMenu();
                            }}
                        >
                            <Feather name="edit-2" size={14} color="#ffffff" />
                            <Text style={styles.menuItemText}>Update</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => void handleDeleteDirectory(dir)}
                        >
                            <Feather name="trash-2" size={14} color="#ff6b6b" />
                            <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                Delete
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {showCreateTopicForm && (
                    <View style={styles.dirInlineForm}>
                        {renderInlineForm()}
                    </View>
                )}

                {dirTopics.length === 0 ? (
                    !showCreateTopicForm && (
                        <View style={styles.dirEmptyWrap}>
                            <Text style={styles.dirEmptyText}>No topics</Text>
                            {canManageTopics && (
                                <TouchableOpacity
                                    style={styles.dirEmptyCreateButton}
                                    onPress={() => openCreateTopic(dirId)}
                                    activeOpacity={0.7}
                                >
                                    <Feather name="plus" size={13} color="#4ecdc4" />
                                    <Text style={styles.dirEmptyCreateText}>New topic</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )
                ) : (
                    <View style={styles.dirTopicsList}>
                        {dirTopics.map((t) => renderTopicRow(t, dirId))}
                    </View>
                )}

                <DropOutline dirId={dirId} />
            </View>
        );
    };

    const renderTopics = () => {
        const isTopicEditForm =
            inlineForm?.kind === 'topic' && inlineForm.mode === 'update';

        return (
            <View>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Topics</Text>
                    {canManageTopics && (
                        <View style={styles.sectionHeaderActions}>
                            <TouchableOpacity
                                style={styles.secondaryActionButton}
                                onPress={() => openCreateTopic(null)}
                                activeOpacity={0.7}
                            >
                                <Feather name="plus" size={14} color="#4ecdc4" />
                                <Text style={styles.secondaryActionButtonText}>New topic</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={openCreateDirectory}
                                activeOpacity={0.7}
                            >
                                <Feather name="plus" size={16} color="#0a0c10" />
                                <Text style={styles.actionButtonText}>Directory</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {!canManageTopics && (
                    <Text style={styles.hintText}>
                        You dont have permission to manage topics.
                    </Text>
                )}

                {inlineForm?.kind === 'directory' && renderInlineForm()}

                {inlineForm?.kind === 'topic' &&
                    inlineForm.mode === 'create' &&
                    (inlineForm.dirId ?? null) === null &&
                    renderInlineForm()}

                {isTopicEditForm && renderInlineForm()}
                {topics.length === 0 && directorys.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Feather name="folder" size={32} color="#4a4f5e" />
                        <Text style={styles.emptyText}>
                            Create a directory first, then add topics inside it
                        </Text>
                        {canManageTopics && (
                            <View style={styles.emptyActions}>
                                <TouchableOpacity
                                    style={styles.actionButton}
                                    onPress={openCreateDirectory}
                                    activeOpacity={0.7}
                                >
                                    <Feather name="plus" size={16} color="#0a0c10" />
                                    <Text style={styles.actionButtonText}>New directory</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                ) : (
                    <>
                        {directorys.map((dir) => renderDirectorySection(dir))}
                        {looseTopics.length > 0 && renderDirectorySection(null)}
                    </>
                )}
            </View>
        );
    };

    const parsePermissions = (permissions: string): string[] => {
        if (!permissions) return [];
        return permissions
            .split('')
            .map((char, idx) => (char === '1' ? PERMISSION_LABELS[idx + 1] : null))
            .filter(Boolean) as string[];
    };

    const renderRoles = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Roles</Text>
                {canManageRoles && (
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={openCreateRole}
                        activeOpacity={0.7}
                    >
                        <Feather name="plus" size={16} color="#0a0c10" />
                        <Text style={styles.actionButtonText}>New role</Text>
                    </TouchableOpacity>
                )}
            </View>

            {!canManageRoles && (
                <Text style={styles.hintText}>
                    You dont have permission to manage roles.
                </Text>
            )}

            {inlineForm?.kind === 'role' && renderInlineForm()}

            {roles.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Feather name="shield" size={32} color="#4a4f5e" />
                    <Text style={styles.emptyText}>No roles yet</Text>
                </View>
            ) : (
                roles.map((role) => {
                    const isMenuOpen = menuTarget?.kind === 'role' && menuTarget.id === role.id;
                    const roleColor = getRoleColor(role);
                    const isDefault = getRoleDefault(role);
                    const isMentionable = getRoleMentionable(role);
                    const roleName = getRoleName(role) || 'Unnamed role';
                    const permissionList = parsePermissions(bitsToMaskString(maskToBits(getRolePermissions(role))));

                    return (
                        <View key={role.id} style={styles.roleCard}>
                            <View style={[styles.roleAccent, { backgroundColor: roleColor }]} />

                            <View style={styles.roleCardContent}>
                                <View style={styles.roleCardHeader}>
                                    <View style={styles.listItemLeft}>
                                        <View style={[styles.roleColorDot, { backgroundColor: roleColor }]} />
                                        <View style={styles.itemInfo}>
                                            <View style={styles.roleTitleRow}>
                                                <Text style={styles.itemTitle} numberOfLines={1}>
                                                    {roleName}
                                                </Text>
                                                {isDefault && (
                                                    <View style={styles.badge}>
                                                        <Text style={styles.badgeText}>Default</Text>
                                                    </View>
                                                )}
                                                {isMentionable && (
                                                    <View style={[styles.badge, styles.badgeMention]}>
                                                        <Text style={styles.badgeText}>@mention</Text>
                                                    </View>
                                                )}
                                            </View>
                                            <Text style={styles.itemSubtitle}>
                                                {permissionList.length > 0
                                                    ? `${permissionList.length} permission${permissionList.length > 1 ? 's' : ''}`
                                                    : 'No permissions'}
                                            </Text>
                                        </View>
                                    </View>
                                    {canManageRoles && (
                                        <TouchableOpacity
                                            style={styles.menuTrigger}
                                            onPress={() =>
                                                setMenuTarget(
                                                    isMenuOpen ? null : { kind: 'role', id: role.id },
                                                )
                                            }
                                        >
                                            <Feather name="more-vertical" size={18} color="#8b8f9c" />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {permissionList.length > 0 && (
                                    <View style={styles.permissionChips}>
                                        {permissionList.map((perm) => (
                                            <View key={perm} style={styles.permissionChip}>
                                                <Feather name="check" size={10} color="#9aa0b0" />
                                                <Text style={styles.permissionChipText}>
                                                    {perm}
                                                </Text>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </View>

                            {isMenuOpen && (
                                <View style={styles.menuPopup}>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => {
                                            openUpdateRole(role);
                                            closeMenu();
                                        }}
                                    >
                                        <Feather name="edit-2" size={14} color="#ffffff" />
                                        <Text style={styles.menuItemText}>Update</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => void handleDeleteRole(role)}
                                    >
                                        <Feather name="trash-2" size={14} color="#ff6b6b" />
                                        <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                            Delete
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    );
                })
            )}
        </View>
    );
    const renderMembers = () => {
        const assignForm = inlineForm?.kind === 'member' ? inlineForm : null;

        return (
            <View>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                        Members ({members.length})
                    </Text>
                </View>

                {!canManageMembers && (
                    <Text style={styles.hintText}>
                        You dont have permission to manage members.
                    </Text>
                )}

                {assignForm && (
                    <View style={styles.memberAssignFormWrap}>
                        {renderInlineForm()}
                    </View>
                )}

                {members.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <Feather name="users" size={32} color="#4a4f5e" />
                        <Text style={styles.emptyText}>No members yet</Text>
                    </View>
                ) : (
                    members.map((member) => {
                        const role = member.role_id ? rolesInChat.get(member.role_id) : undefined;
                        const roleLabel = role ? (getRoleName(role) || 'Unnamed role') : 'No role';
                        const roleColor = role ? getRoleColor(role) : '#6b7280';
                        const isMenuOpen = menuTarget?.kind === 'member' && menuTarget.id === member.user_id;
                        const isAssignOpen =
                            assignForm?.member.user_id === member.user_id &&
                            assignForm?.member.channel_id === member.channel_id;
                        return (
                            <View
                                key={`${member.channel_id}_${member.user_id}`}
                                style={styles.listItem}
                            >
                                <View style={styles.listItemLeft}>
                                    {isValidUri(member.avatar) ? (
                                        <Image
                                            source={{ uri: member.avatar }}
                                            style={styles.memberAvatar}
                                        />
                                    ) : (
                                        <View style={styles.memberAvatarPlaceholder}>
                                            <Text style={styles.memberAvatarPlaceholderText}>
                                                {member.nickname?.charAt(0).toUpperCase() || '?'}
                                            </Text>
                                        </View>
                                    )}
                                    <View style={styles.itemInfo}>
                                        <View style={styles.memberNameRow}>
                                            <Text style={styles.itemTitle} numberOfLines={1}>
                                                {member.nickname || 'Unknown'}
                                            </Text>
                                            {member.is_bot && (
                                                <View style={styles.botBadge}>
                                                    <Text style={styles.botBadgeText}>BOT</Text>
                                                </View>
                                            )}
                                            {member.is_muted && (
                                                <Feather name="bell-off" size={12} color="#6b7280" />
                                            )}
                                        </View>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <View
                                                style={{
                                                    width: 8,
                                                    height: 8,
                                                    borderRadius: 4,
                                                    backgroundColor: roleColor,
                                                }}
                                            />
                                            <Text style={styles.itemSubtitle} numberOfLines={1}>
                                                {roleLabel}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                                {(canManageMembers || canAssignRoles) && (
                                    <TouchableOpacity
                                        style={styles.menuTrigger}
                                        onPress={() =>
                                            setMenuTarget(
                                                isMenuOpen
                                                    ? null
                                                    : { kind: 'member', id: member.user_id },
                                            )
                                        }
                                    >
                                        <Feather name="more-vertical" size={18} color="#8b8f9c" />
                                    </TouchableOpacity>
                                )}
                                {isMenuOpen && (
                                    <View style={styles.menuPopup}>
                                        {canAssignRoles && (
                                            <TouchableOpacity
                                                style={styles.menuItem}
                                                onPress={() => {
                                                    openAssignRole(member);
                                                    closeMenu();
                                                }}
                                            >
                                                <Feather name="shield" size={14} color="#4ecdc4" />
                                                <Text style={styles.menuItemText}>Assign role</Text>
                                            </TouchableOpacity>
                                        )}
                                        {canManageMembers && (
                                            <TouchableOpacity
                                                style={styles.menuItem}
                                                onPress={() => void handleKickMember(member)}
                                            >
                                                <Feather name="user-x" size={14} color="#ff6b6b" />
                                                <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                                    Kick
                                                </Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                )}
                                {isAssignOpen && (
                                    <View style={styles.memberAssignFormInline}>
                                        {renderInlineForm()}
                                    </View>
                                )}
                            </View>
                        );
                    })
                )}
            </View>
        );
    };

    const renderGeneral = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Channel</Text>
            </View>

            {!canManageChannel && (
                <Text style={styles.hintText}>
                    You dont have permission to manage this channel.
                </Text>
            )}

            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Channel avatar</Text>
                <View style={styles.avatarPickerRow}>
                    <View style={styles.avatarPreviewWrapper}>
                        {isValidUri(draftAvatar) ? (
                            <Image source={{ uri: draftAvatar }} style={styles.avatarPreview} />
                        ) : (
                            <View style={styles.avatarPreviewPlaceholder}>
                                <Feather name="image" size={24} color="#4a4f5e" />
                            </View>
                        )}
                    </View>
                    <View style={styles.avatarActions}>
                        <TouchableOpacity
                            style={styles.avatarActionButton}
                            disabled={!canManageChannel || busy === 'avatar-upload'}
                            onPress={() => void handlePickAvatar()}
                            activeOpacity={0.7}
                        >
                            {busy === 'avatar-upload' ? (
                                <ActivityIndicator size="small" color="#4ecdc4" />
                            ) : (
                                <>
                                    <Feather name="upload" size={14} color="#4ecdc4" />
                                    <Text style={styles.avatarActionText}>Upload</Text>
                                </>
                            )}
                        </TouchableOpacity>
                        {isValidUri(draftAvatar) && (
                            <TouchableOpacity
                                style={styles.avatarActionButton}
                                disabled={!canManageChannel}
                                onPress={() => setDraftAvatar(null)}
                                activeOpacity={0.7}
                            >
                                <Feather name="x" size={14} color="#ff6b6b" />
                                <Text style={[styles.avatarActionText, { color: '#ff6b6b' }]}>
                                    Remove
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
                {channelAvatars.filter(isValidUri).length > 0 && (
                    <>
                        <Text style={styles.editHint}>Or choose from existing:</Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.avatarList}
                        >
                            {channelAvatars.filter(isValidUri).map((uri) => (
                                <TouchableOpacity
                                    key={uri}
                                    onPress={() => setDraftAvatar(uri)}
                                    style={[
                                        styles.avatarOption,
                                        draftAvatar === uri && styles.avatarOptionActive,
                                    ]}
                                    activeOpacity={0.7}
                                >
                                    <Image source={{ uri }} style={styles.avatarOptionImage} />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </>
                )}
            </View>

            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Channel name</Text>
                <TextInput
                    style={styles.textInput}
                    value={draftName}
                    onChangeText={setDraftName}
                    placeholder="Enter channel name"
                    placeholderTextColor="#4a4f5e"
                    maxLength={64}
                    editable={canManageChannel}
                />
                <Text style={styles.inputHint}>{draftName.length}/64</Text>
            </View>

            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Description</Text>
                <TextInput
                    style={[styles.textInput, styles.textArea]}
                    value={draftDescription}
                    onChangeText={setDraftDescription}
                    placeholder="Describe your channel..."
                    placeholderTextColor="#4a4f5e"
                    multiline
                    numberOfLines={4}
                    maxLength={256}
                    editable={canManageChannel}
                />
                <Text style={styles.inputHint}>{draftDescription.length}/256</Text>
            </View>

            {canManageChannel && (
                <View style={styles.editActions}>
                    <TouchableOpacity
                        style={styles.cancelEditButton}
                        onPress={resetDrafts}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.cancelEditText}>Reset</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.saveEditButton}
                        onPress={() => void handleUpdateChannel()}
                        disabled={busy === 'channel-save'}
                        activeOpacity={0.7}
                    >
                        {busy === 'channel-save' ? (
                            <ActivityIndicator size="small" color="#0a0c10" />
                        ) : (
                            <>
                                <Feather name="check" size={16} color="#0a0c10" />
                                <Text style={styles.saveEditText}>Save changes</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            )}

            <View style={styles.dangerZone}>
                <Text style={styles.dangerZoneTitle}>Danger zone</Text>
                <TouchableOpacity
                    style={styles.dangerZoneButton}
                    onPress={handleLeaveChannel}
                    activeOpacity={0.7}
                >
                    <Feather name="log-out" size={16} color="#ff6b6b" />
                    <Text style={styles.dangerZoneButtonText}>Leave channel</Text>
                </TouchableOpacity>
                {canManageChannel && (
                    <TouchableOpacity
                        style={styles.dangerZoneButton}
                        onPress={handleDeleteChannel}
                        activeOpacity={0.7}
                    >
                        <Feather name="trash-2" size={16} color="#ff6b6b" />
                        <Text style={styles.dangerZoneButtonText}>Delete channel</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    const renderContent = () => {
        switch (activeTab) {
            case 'topics':
                return renderTopics();
            case 'roles':
                return renderRoles();
            case 'members':
                return renderMembers();
            case 'general':
                return renderGeneral();
            default:
                return null;
        }
    };

    const dragOverlayStyle = useAnimatedStyle(() => {
        const overlayY = dragY.value - scrollTopSV.value - OVERLAY_HALF_HEIGHT;
        return {
            transform: [{ translateY: overlayY }],
        };
    });

    const renderDragOverlay = () => {
        if (!draggingTopic) return null;
        const topicType = (draggingTopic as { topic_type?: string }).topic_type ?? 'text';
        const isPrivate = (draggingTopic as { is_private?: boolean }).is_private;
        const iconName: keyof typeof Feather.glyphMap =
            topicType === 'voice' ? 'mic' :
            isPrivate ? 'lock' : 'message-square';
        const topicName = stripDirPrefix(draggingTopic.name);

        return (
            <Animated.View
                pointerEvents="none"
                style={[styles.dragOverlay, dragOverlayStyle]}
            >
                <View style={styles.dragOverlayRow}>
                    <View style={styles.topicIconWrapper}>
                        <Feather name={iconName} size={15} color="#4ecdc4" />
                    </View>
                    <View style={styles.itemInfo}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                            {topicName}
                        </Text>
                        <Text style={styles.itemSubtitle} numberOfLines={1}>
                            {topicType}
                            {isPrivate ? ' · private' : ''}
                        </Text>
                    </View>
                </View>
            </Animated.View>
        );
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <GestureHandlerRootView style={{ flex: 1 }}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.header}>
                            <View style={styles.headerLeft}>
                                <Feather name="sliders" size={20} color="#4ecdc4" />
                                <Text style={styles.headerTitle}>Channel settings</Text>
                            </View>
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={onClose}
                                activeOpacity={0.7}
                            >
                                <Feather name="x" size={22} color="#ffffff" />
                            </TouchableOpacity>
                        </View>

                        {renderTabs()}

                        <View
                            ref={scrollContainerRef}
                            style={styles.contentScroll}
                            onLayout={() => {
                                scrollContainerRef.current?.measureInWindow((_x, y) => {
                                    scrollTopSV.value = y;
                                });
                            }}
                        >
                            <ScrollView
                                ref={scrollViewRef}
                                style={styles.contentScroll}
                                contentContainerStyle={styles.contentContainer}
                                scrollEnabled={draggingTopic === null}
                                showsVerticalScrollIndicator={false}
                                keyboardShouldPersistTaps="handled"
                                onScrollBeginDrag={closeMenu}
                                onScroll={(e) => {
                                    scrollOffsetSV.value = e.nativeEvent.contentOffset.y;
                                }}
                                scrollEventThrottle={16}
                            >
                                {renderContent()}
                            </ScrollView>

                            {renderDragOverlay()}
                        </View>
                    </View>
                </View>
            </GestureHandlerRootView>
        </Modal>
    );
}
const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    modalContainer: {
        width: '100%',
        maxWidth: 560,
        height: '92%',
        backgroundColor: '#0a0c10',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    headerTitle: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    closeButton: { padding: 4 },
    tabsScroll: {
        maxHeight: 52,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    tabsContent: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 6,
        alignItems: 'center',
    },
    tab: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    tabActive: { backgroundColor: 'rgba(78, 205, 196, 0.12)' },
    tabText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },
    tabTextActive: { color: '#4ecdc4', fontWeight: '600' },
    contentScroll: { flex: 1 },
    contentContainer: { padding: 16, paddingBottom: 28 },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionHeaderActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    sectionTitle: {
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#4ecdc4',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 10,
    },
    actionButtonText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#0a0c10',
        fontWeight: '700',
    },
    secondaryActionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(78, 205, 196, 0.3)',
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 10,
    },
    secondaryActionButtonText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '600',
    },
    hintText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        marginBottom: 12,
        lineHeight: 16,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        gap: 10,
    },
    emptyActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 8,
    },
    emptyText: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        textAlign: 'center',
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 8,
        position: 'relative',
    },
    listItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },
    itemInfo: { flex: 1, minWidth: 0 },
    itemTitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        marginBottom: 2,
    },
    itemSubtitle: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },
    menuTrigger: { padding: 6, marginLeft: 8 },
    menuPopup: {
        position: 'absolute',
        top: 48,
        right: 12,
        backgroundColor: '#1c2129',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        paddingVertical: 4,
        minWidth: 160,
        zIndex: 100,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 10,
        paddingHorizontal: 12,
    },
    menuItemText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
    },
    menuItemDanger: { color: '#ff6b6b' },
    dirSection: {
        backgroundColor: '#11151b',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.04)',
        borderRadius: 12,
        marginBottom: 10,
        overflow: 'visible',
    },
    dirHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.02)',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.04)',
        position: 'relative',
    },
    dirHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
        minWidth: 0,
    },
    dirHeaderActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    dirAddButton: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dirTitle: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.85)',
        fontWeight: '600',
        letterSpacing: 0.4,
        flexShrink: 1,
    },
    dirCountBadge: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        borderRadius: 8,
        paddingHorizontal: 6,
        paddingVertical: 1,
        marginLeft: 4,
    },
    dirCountText: {
        fontSize: 10,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '700',
    },
    dirTopicsList: { paddingVertical: 4 },
    dirInlineForm: {
        paddingHorizontal: 12,
        paddingTop: 10,
    },
    dirEmptyWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    dirEmptyText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#4a4f5e',
        fontStyle: 'italic',
    },
    dirEmptyCreateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(78, 205, 196, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(78, 205, 196, 0.25)',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 8,
    },
    dirEmptyCreateText: {
        fontSize: 11,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '600',
    },
    topicRowWrap: { position: 'relative' },
    topicRowDragging: {
        opacity: 0.35,
        backgroundColor: 'rgba(78, 205, 196, 0.08)',
        borderRadius: 8,
    },
    topicRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
        paddingHorizontal: 12,
    },
    topicRowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },
    topicIconWrapper: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: 'rgba(78, 205, 196, 0.08)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    formCard: {
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(78, 205, 196, 0.25)',
        borderRadius: 12,
        padding: 14,
        marginBottom: 14,
    },
    formHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    formTitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '700',
    },
    formActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        maxWidth: 160,
    },
    chipActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        borderColor: '#4ecdc4',
    },
    chipText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },
    chipTextActive: { color: '#4ecdc4', fontWeight: '600' },
    colorChip: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    colorChipActive: { borderColor: '#ffffff' },
    colorChipDot: { width: 20, height: 20, borderRadius: 10 },
    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 12,
        paddingVertical: 6,
    },
    toggleLabel: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
    },
    permissionToggleList: {
        gap: 6,
        marginTop: 4,
    },
    permissionToggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 8,
        paddingHorizontal: 10,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
    },
    permissionToggleLabel: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    permissionToggleDesc: {
        fontSize: 11,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        marginTop: 1,
    },
    permissionBitIndex: {
        fontSize: 11,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '700',
    },
    roleColorDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
        marginRight: 12,
        marginLeft: 4,
    },
    memberAvatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        marginRight: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    memberAvatarPlaceholder: {
        width: 38,
        height: 38,
        borderRadius: 19,
        marginRight: 12,
        backgroundColor: '#4ecdc4',
        justifyContent: 'center',
        alignItems: 'center',
    },
    memberAvatarPlaceholderText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0a0c10',
    },
    memberNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 2,
    },
    botBadge: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 1,
    },
    botBadgeText: {
        fontSize: 9,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '700',
    },
    memberAssignFormWrap: {
        marginBottom: 14,
    },
    memberAssignFormInline: {
        marginTop: 10,
        flexBasis: '100%',
    },
    editSection: { marginBottom: 18 },
    editLabel: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        marginBottom: 8,
        fontWeight: '600',
    },
    editHint: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        marginTop: 12,
        marginBottom: 8,
    },
    avatarPickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    avatarPreviewWrapper: {
        width: 72,
        height: 72,
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    avatarPreview: { width: 72, height: 72, borderRadius: 18 },
    avatarPreviewPlaceholder: {
        width: 72,
        height: 72,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarActions: { gap: 8 },
    avatarActionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    avatarActionText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '600',
    },
    avatarList: { gap: 10 },
    avatarOption: {
        width: 48,
        height: 48,
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    avatarOptionActive: { borderColor: '#4ecdc4' },
    avatarOptionImage: { width: 48, height: 48, borderRadius: 10 },
    textInput: {
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
    },
    textArea: { minHeight: 96, textAlignVertical: 'top' },
    inputHint: {
        fontSize: 11,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        textAlign: 'right',
        marginTop: 4,
    },
    editActions: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 24 },
    cancelEditButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    cancelEditText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        fontWeight: '600',
    },
    saveEditButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#4ecdc4',
    },
    saveEditText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#0a0c10',
        fontWeight: '700',
    },
    dangerZone: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
        paddingTop: 16,
        gap: 10,
    },
    dangerZoneTitle: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#ff6b6b',
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    dangerZoneButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 107, 107, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 107, 107, 0.25)',
    },
    dangerZoneButtonText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#ff6b6b',
        fontWeight: '600',
    },
    roleCard: {
        backgroundColor: '#15171c',
        borderRadius: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#242830',
        overflow: 'hidden',
        flexDirection: 'row',
    },
    roleAccent: { width: 4 },
    roleCardContent: { flex: 1, padding: 12 },
    roleCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    roleTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
    },
    badge: {
        backgroundColor: '#2a2f3a',
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    badgeMention: { backgroundColor: '#2d3a4a' },
    badgeText: { color: '#9aa0b0', fontSize: 10, fontWeight: '600' },
    permissionChips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 10,
    },
    permissionChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#1e222a',
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: '#2a2f3a',
    },
    permissionChipText: { color: '#b0b5c4', fontSize: 11 },
    dragOverlay: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        zIndex: 50,
        elevation: 10,
        pointerEvents: 'none',
    },
    dragOverlayRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: '#1c2129',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#4ecdc4',
        marginHorizontal: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
    },
    dropOutline: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#ffffff',
        zIndex: 5,
        pointerEvents: 'none',
    },
});
