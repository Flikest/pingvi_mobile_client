import { Group } from "@/dto/group";
import { GroupMember } from "@/dto/group";
import { getAllGroupMembers } from "@/api/groups";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Alert,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from "react-native";
import AntDesign from "@expo/vector-icons/AntDesign";
import Feather from "@expo/vector-icons/Feather";
import { ImageView } from "../imageView/imageView";

type SettingsSection = 'general' | 'members' | 'admin';

export function GroupSettings(props: {
    visible: boolean;
    onClose: () => void;
    group: Group;
    permission?: string;
}) {
    const { visible, onClose, group, permission = '' } = props;

    const [activeSection, setActiveSection] = useState<SettingsSection>('general');
    const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
    const [groupName, setGroupName] = useState(group.name);
    const [groupDescription, setGroupDescription] = useState('');
    const [groupAvatar, setGroupAvatar] = useState<string | null>(group.avatar_links ? (Array.isArray(group.avatar_links) ? group.avatar_links[0] : group.avatar_links) : null);
    const [isLoadingMembers, setIsLoadingMembers] = useState(false);

    const canManageChannel = useMemo(() => {
        if (!permission) return false;
        return (parseInt(permission, 10) & (1 << 2)) === (1 << 2);
    }, [permission]);

    const canKickMember = useMemo(() => {
        if (!permission) return false;
        return (parseInt(permission, 10) & (1 << 0)) === (1 << 0);
    }, [permission]);

    const loadMembers = useCallback(async () => {
        if (isLoadingMembers) return;
        setIsLoadingMembers(true);
        try {
            const members = await getAllGroupMembers(group.id);
            setGroupMembers(members);
        } catch (e) {
            console.error('[GroupSettings] load members error', e);
        } finally {
            setIsLoadingMembers(false);
        }
    }, [group.id, isLoadingMembers]);

    useEffect(() => {
        if (visible) {
            loadMembers();
        }
    }, [visible, loadMembers]);

    const renderGeneral = () => (
        <View style={styles.sectionContent}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Общая информация</Text>
            </View>

            <View style={styles.listItem}>
                <View style={styles.listItemLeft}>
                    <View style={styles.itemIconWrapper}>
                        <Feather name='user' size={18} color='#4ecdc4' />
                    </View>
                    <View style={styles.itemInfo}>
                        <Text style={styles.itemTitle}>Имя группы</Text>
                        <Text style={[styles.itemHint, { marginTop: 4 }]}>
                            {groupName || 'Группа не имеет имени'}
                        </Text>
                    </View>
                </View>
            </View>

            {canManageChannel && (
                <>
                    <View style={[styles.listItem, { marginTop: 12 }]}>
                        <View style={styles.listItemLeft}>
                            <View style={styles.itemIconWrapper}>
                                <Feather name='edit' size={18} color='#4ecdc4' />
                            </View>
                            <View style={styles.itemInfo}>
                                <Text style={styles.itemTitle}>Изменить имя</Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={groupName}
                                    onChangeText={setGroupName}
                                    placeholder='Новое имя группы'
                                />
                            </View>
                        </View>
                    </View>

                    <View style={[styles.listItem, { marginTop: 12 }]}>
                        <View style={styles.listItemLeft}>
                            <View style={styles.itemIconWrapper}>
                                <Feather name='image' size={18} color='#4ecdc4' />
                            </View>
                            <View style={styles.itemInfo}>
                                <Text style={styles.itemTitle}>Аватар</Text>
                                <TextInput
                                    style={[styles.textInput, { flex: 1 }]}
                                    value={groupAvatar || ''}
                                    onChangeText={setGroupAvatar}
                                    placeholder='Ссылка на аватар'
                                />
                            </View>
                        </View>
                    </View>
                </>
            )}
        </View>
    );

    const renderMembers = () => (
        <View style={styles.sectionContent}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Участники</Text>
            </View>

            {isLoadingMembers ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>Загрузка участников...</Text>
                </View>
            ) : groupMembers.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>Участники не найдены</Text>
                </View>
            ) : (
                <ScrollView
                    style={styles.membersList}
                    contentContainerStyle={styles.membersListContent}
                    showsVerticalScrollIndicator={false}
                >
                    {groupMembers.map((member) => (
                        <View key={member.user_id} style={styles.memberItem}>
                            <Image
                                source={{ uri: member.avatar || '' }}
                                style={styles.memberAvatar}
                            />
                            <View style={styles.memberInfo}>
                                <Text style={styles.memberName}>{member.name}</Text>
                                <View style={styles.memberBadges}>
                                    {member.is_admin && <Text style={styles.memberBadge}>Админ</Text>}
                                    {member.is_muted && <Text style={[styles.memberBadge, styles.memberBadgeDisabled]}>Заблокирован</Text>}
                                </View>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}
        </View>
    );

    const renderAdmin = () => (
        <View style={styles.sectionContent}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Администрирование</Text>
            </View>

            {!canManageChannel && (
                <Text style={styles.hintText}>У вас нет прав для управления этой группой.</Text>
            )}

            {canManageChannel ? (
                <>
                    <TouchableOpacity
                        style={[styles.listItem, styles.actionButton]}
                        onPress={() => Alert.alert('Управление', 'Открыть управление группой')}
                    >
                        <Feather name='settings' size={16} color='#0a0c10' />
                        <Text style={styles.actionButtonText}>Управление группой</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.listItem, styles.actionButton]}
                        onPress={() => Alert.alert('Удалить', 'Удалить группу')}
                    >
                        <Feather name='trash-2' size={16} color='#0a0c10' />
                        <Text style={styles.actionButtonText}>Удалить группу</Text>
                    </TouchableOpacity>
                </>
            ) : (
                <>
                    <TouchableOpacity
                        style={[styles.listItem, styles.actionButton]}
                        onPress={() => Alert.alert('Выйти', 'Выйти из группы')}
                    >
                        <Feather name='log-out' size={16} color='#0a0c10' />
                        <Text style={styles.actionButtonText}>Выйти из группы</Text>
                    </TouchableOpacity>
                </>
            )}
        </View>
    );

    const renderContent = () => {
        switch (activeSection) {
            case 'general':
                return renderGeneral();
            case 'members':
                return renderMembers();
            case 'admin':
                return renderAdmin();
            default:
                return renderGeneral();
        }
    };

    if (!visible) return null;

    return (
        <Modal
            transparent
            visible={visible}
            animationType='fade'
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContainer}>
                            <View style={styles.header}>
                                <Text style={styles.title}>Настройки группы</Text>
                                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                    <AntDesign name='close' size={20} color='#ffffff' />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.tabs}>
                                <TouchableOpacity
                                    style={[styles.tab, activeSection === 'general' && styles.tabActive]}
                                    onPress={() => setActiveSection('general')}
                                >
                                    <Feather name='info' size={16} color={activeSection === 'general' ? '#4ecdc4' : '#8b8f9c'} />
                                    <Text style={[styles.tabText, activeSection === 'general' && styles.tabTextActive]}>Общая</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.tab, activeSection === 'members' && styles.tabActive]}
                                    onPress={() => setActiveSection('members')}
                                >
                                    <Feather name='users' size={16} color={activeSection === 'members' ? '#4ecdc4' : '#8b8f9c'} />
                                    <Text style={[styles.tabText, activeSection === 'members' && styles.tabTextActive]}>Участники</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.tab, activeSection === 'admin' && styles.tabActive]}
                                    onPress={() => setActiveSection('admin')}
                                >
                                    <Feather name='settings' size={16} color={activeSection === 'admin' ? '#4ecdc4' : '#8b8f9c'} />
                                    <Text style={[styles.tabText, activeSection === 'admin' && styles.tabTextActive]}>Админ</Text>
                                </TouchableOpacity>
                            </View>

                            <ScrollView
                                style={styles.contentContainer}
                                contentContainerStyle={styles.membersListContent}
                                showsVerticalScrollIndicator={false}
                            >
                                {renderContent()}
                            </ScrollView>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        paddingTop: 60,
        paddingRight: 16,
    },
    modalContainer: {
        backgroundColor: '#1e252f',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#2a323d',
        width: '100%',
        maxWidth: 520,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#2a323d',
    },
    title: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    closeButton: {
        padding: 6,
    },
    tabs: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 8,
    },
    tab: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    tabActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    tabText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },
    tabTextActive: {
        color: '#4ecdc4',
        fontWeight: '600',
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 28,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    sectionContent: {
        gap: 12,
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
    },
    listItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },
    itemIconWrapper: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    itemInfo: {
        flex: 1,
        minWidth: 0,
    },
    itemTitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    itemHint: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        gap: 10,
    },
    emptyText: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
    },
    textInput: {
        backgroundColor: '#0f1219',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#e1e8f0',
    },
    membersList: {
        flex: 1,
    },
    membersListContent: {
        paddingTop: 4,
    },
    memberItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    memberAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#0f1219',
    },
    memberInfo: {
        flex: 1,
        minWidth: 0,
    },
    memberName: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#e1e8f0',
        fontWeight: '600',
    },
    memberBadges: {
        flexDirection: 'row',
        gap: 6,
        marginTop: 4,
    },
    memberBadge: {
        fontSize: 10,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    memberBadgeDisabled: {
        color: '#ff6b6b',
        backgroundColor: 'rgba(255, 107, 107, 0.15)',
    },
    hintText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        marginBottom: 12,
        lineHeight: 16,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#4ecdc4',
        borderWidth: 1,
        borderColor: '#4ecdc4',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
    },
    actionButtonText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#0a0c10',
        fontWeight: '700',
    },
});
