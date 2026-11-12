import { issueTemporaryURL, uploadFilesWithProgress } from "@/api/fileStorage";
import { Channel, CreateChannelRequest } from '@/dto/channels';
import { StartСommunitiesData } from '@/dto/chats';
import { CreateGroup, Group } from '@/dto/group';
import { useStartMyChatsStore } from '@/store/useStartMyChatsStore';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

export function OpenGalery() {
    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1,
        });

        if (!result.canceled) {
            return result.assets[0].uri;
        }
        return null;
    };

    return pickImage();
}

export function CreateCommunity(props: {
    visible: boolean;
    onClose: () => void;
    createChannel: (body: CreateChannelRequest) => Promise<Channel>;
    createGroup: (body: CreateGroup) => Promise<Group>;
}) {
    const [selectCommunityType, setSelectCommunityType] = useState<"channel" | "group" | "personal_chat">("channel");
    const [step, setStep] = useState<"select" | "create">("select");

    const [channelName, setChannelName] = useState("");
    const [channelAbout, setChannelAbout] = useState("");
    const [channelPublick, setChannelPublick] = useState<boolean>(false);
    const [channelAvatar, setChannelAvatar] = useState<string | null>(null);

    const [groupName, setGroupName] = useState("");
    const [groupPublick, setGroupPublick] = useState<boolean>(false);
    const [groupAvatar, setGroupAvatar] = useState<string | null>(null);

    const [personalChatName, setPersonalChatName] = useState("");
    const [personalChatUserId, setPersonalChatUserId] = useState("");
    const [personalChatAvatar, setPersonalChatAvatar] = useState<string | null>(null);

    const [isCreatingGroup, setIsCreatingGroup] = useState(false);
    const [isCreatingChannel, setIsCreatingChannel] = useState(false);
    const [isCreatingPersonalChat, setIsCreatingPersonalChat] = useState(false);

    // 'idle' | 'pending' | 'success'
    const [createStatus, setCreateStatus] = useState<'idle' | 'pending' | 'success'>('idle');

    const addChat = useStartMyChatsStore().addChat;

    useEffect(() => {
        if (!props.visible) {
            setStep("select");
            setChannelName("");
            setChannelAbout("");
            setChannelPublick(false);
            setChannelAvatar(null);
            setGroupName("");
            setGroupPublick(false);
            setGroupAvatar(null);
            setPersonalChatName("");
            setPersonalChatUserId("");
            setPersonalChatAvatar(null);
            setCreateStatus('idle');
        }
    }, [props.visible]);

    const handlePickImage = async (type: "channel" | "group" | "personal_chat") => {
        const imageUri = await OpenGalery();
        if (!imageUri) return;

        if (type === "channel") {
            setChannelAvatar(imageUri);
        } else if (type === "group") {
            setGroupAvatar(imageUri);
        } else {
            setPersonalChatAvatar(imageUri);
        }
    };

    /** Загружает файл в S3 и возвращает временный URL (или null, если uri не передан). */
    const uploadAvatar = async (uri: string, name: string): Promise<string | null> => {
        const uploaded = await uploadFilesWithProgress(
            [{ uri, name, type: 'image/jpeg' }],
            { onProgress: () => {} }
        );
        const dimlename = uploaded.files[0]?.filename;
        if (!dimlename) {
            throw new Error('Storage did not return a file path');
        }

        const urlRes = await issueTemporaryURL([dimlename]);
        const results = urlRes?.result;
        const arr = Array.isArray(results) ? results : (results ? [results] : []);
        const url = arr[0]?.temporaryURL ?? null;
        if (!url) {
            throw new Error('Failed to get avatar URL from storage');
        }
        return url;
    };

    const handleCreateChannel = async () => {
        if (!channelName.trim()) {
            Alert.alert("Error", "Please enter channel name");
            return;
        }
        if (!channelAbout.trim()) {
            Alert.alert("Error", "Please enter channel description");
            return;
        }

        setIsCreatingChannel(true);
        setCreateStatus('pending');
        try {
            const iconUrl = channelAvatar
                ? await uploadAvatar(channelAvatar, 'channel-avatar.jpg')
                : null;

            const channel = await props.createChannel({
                name: channelName,
                description: channelAbout,
                icon_urls: iconUrl !== null ? [iconUrl] : [""],
                isPublic: channelPublick,
            });

            const community: StartСommunitiesData = {
                type: "channel",
                communities: channel,
                last_message: "create channel",
                sended_at: Date.now().toString(),
                is_bot: false,
                is_muted: false,
                unread_messages: 1,
            };

            addChat(community);
            setCreateStatus('success');
            props.onClose();
        } catch (error) {
            Alert.alert("Error", `Failed to create channel: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setIsCreatingChannel(false);
            setCreateStatus('idle');
        }
    };

    const handleCreateGroup = async () => {
        if (!groupName.trim()) {
            Alert.alert("Error", "Please enter group name");
            return;
        }

        setIsCreatingGroup(true);
        setCreateStatus('pending');
        try {
            const avatarUrl = groupAvatar
                ? await uploadAvatar(groupAvatar, 'group-avatar.jpg')
                : null;

            const group = await props.createGroup({
                name: groupName,
                avatarLinks: avatarUrl ? [avatarUrl] : [],
                is_public: groupPublick,
            });

            const community: StartСommunitiesData = {
                type: "group",
                communities: group,
                last_message: "create group",
                sended_at: Date.now().toString(),
                is_bot: false,
                is_muted: false,
                unread_messages: 1,
            };

            addChat(community);
            setCreateStatus('success');
            props.onClose();
        } catch (error) {
            Alert.alert("Error", `Failed to create group: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setIsCreatingGroup(false);
            setCreateStatus('idle');
        }
    };

    // Заглушка — замените на реальный вызов API создания личного чата.
    const handleCreatePersonalChat = async () => {
        if (!personalChatName.trim()) {
            Alert.alert("Error", "Please enter chat name");
            return;
        }
        if (!personalChatUserId.trim()) {
            Alert.alert("Error", "Please enter user ID");
            return;
        }

        setIsCreatingPersonalChat(true);
        setCreateStatus('pending');
        try {
            // TODO: реализовать создание личного чата
            // const chat = await props.createPersonalChat({ ... });
            throw new Error("Personal chat creation is not implemented yet");
        } catch (error) {
            Alert.alert("Error", `Failed to create personal chat: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setIsCreatingPersonalChat(false);
            setCreateStatus('idle');
        }
    };

    const handleTypeSelect = (type: "channel" | "group" | "personal_chat") => {
        if (isCreatingChannel || isCreatingGroup || isCreatingPersonalChat) return;
        setSelectCommunityType(type);
        setStep("create");
    };

    const isBusy = isCreatingChannel || isCreatingGroup || isCreatingPersonalChat;

    const isCreateDisabled =
        isBusy ||
        (selectCommunityType === "channel" && (!channelName.trim() || !channelAbout.trim())) ||
        (selectCommunityType === "group" && !groupName.trim()) ||
        (selectCommunityType === "personal_chat" && (!personalChatName.trim() || !personalChatUserId.trim()));

    const createButtonLabel =
        createStatus === 'pending'
            ? (selectCommunityType === "channel"
                ? "Создание channel..."
                : selectCommunityType === "group"
                ? "Создание group..."
                : "Создание personal chat...")
            : (selectCommunityType === "channel"
                ? "Create Channel"
                : selectCommunityType === "group"
                ? "Create Group"
                : "Create Personal Chat");

    const handleCreate = () => {
        if (selectCommunityType === "channel") return handleCreateChannel();
        if (selectCommunityType === "group") return handleCreateGroup();
        return handleCreatePersonalChat();
    };

    return (
        <Modal
            visible={props.visible}
            transparent={true}
            animationType="fade"
            onRequestClose={props.onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    {step === "select" ? (
                        <>
                            <View style={styles.header}>
                                <Text style={styles.headerTitle}>Create Community</Text>
                                <TouchableOpacity onPress={props.onClose} style={styles.closeButton}>
                                    <Feather name="x" size={24} color="#8b8f9c" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.scrollContent}
                            >
                                <TouchableOpacity
                                    style={styles.selectCard}
                                    onPress={() => handleTypeSelect("channel")}
                                >
                                    <View style={[styles.selectIconContainer, styles.channelIcon]}>
                                        <Feather name="radio" size={32} color="#4ecdc4" />
                                    </View>
                                    <View style={styles.selectTextContainer}>
                                        <Text style={styles.selectTitle}>Channel</Text>
                                        <Text style={styles.selectDescription}>
                                            Broadcast messages to your audience
                                        </Text>
                                    </View>
                                    <Feather name="chevron-right" size={22} color="#6b7280" style={styles.chevronIcon} />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.selectCard}
                                    onPress={() => handleTypeSelect("group")}
                                >
                                    <View style={[styles.selectIconContainer, styles.groupIcon]}>
                                        <Feather name="users" size={32} color="#4ecdc4" />
                                    </View>
                                    <View style={styles.selectTextContainer}>
                                        <Text style={styles.selectTitle}>Group</Text>
                                        <Text style={styles.selectDescription}>
                                            Chat with multiple people
                                        </Text>
                                    </View>
                                    <Feather name="chevron-right" size={22} color="#6b7280" style={styles.chevronIcon} />
                                </TouchableOpacity>
                            </ScrollView>
                        </>
                    ) : (
                        <>
                            <View style={styles.header}>
                                <TouchableOpacity
                                    onPress={() => setStep("select")}
                                    style={styles.backButton}
                                >
                                    <Feather name="arrow-left" size={22} color="#e5e7eb" />
                                </TouchableOpacity>
                                <Text style={styles.headerTitle}>
                                    New {
                                        selectCommunityType === "channel"
                                            ? "Channel"
                                            : selectCommunityType === "group"
                                            ? "Group"
                                            : "Personal chat"
                                    }
                                </Text>
                                <TouchableOpacity
                                    onPress={() => {
                                        setStep("select");
                                        props.onClose();
                                    }}
                                    style={styles.closeButton}
                                >
                                    <Feather name="x" size={24} color="#8b8f9c" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.scrollContent}
                            >
                                <View style={styles.createCard}>
                                    {selectCommunityType === "channel" ? (
                                        <View>
                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>Channel Name</Text>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Enter channel name"
                                                    placeholderTextColor="#6b7280"
                                                    value={channelName}
                                                    onChangeText={setChannelName}
                                                />
                                            </View>

                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>Description</Text>
                                                <TextInput
                                                    style={[styles.input, styles.textArea]}
                                                    placeholder="Tell people what your channel is about"
                                                    placeholderTextColor="#6b7280"
                                                    multiline
                                                    numberOfLines={3}
                                                    value={channelAbout}
                                                    onChangeText={setChannelAbout}
                                                />
                                            </View>

                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>Add Photo</Text>
                                                <TouchableOpacity
                                                    style={styles.avatarPicker}
                                                    onPress={() => handlePickImage("channel")}
                                                >
                                                    {channelAvatar ? (
                                                        <Image source={{ uri: channelAvatar }} style={styles.avatarPreview} />
                                                    ) : (
                                                        <>
                                                            <View style={styles.avatarPlaceholder}>
                                                                <Feather name="camera" size={28} color="#4ecdc4" />
                                                            </View>
                                                            <Text style={styles.avatarPickerText}>Choose a photo</Text>
                                                        </>
                                                    )}
                                                </TouchableOpacity>
                                            </View>

                                            <View style={styles.switchGroup}>
                                                <View style={styles.switchTextContainer}>
                                                    <Text style={styles.switchLabel}>Public channel</Text>
                                                    <Text style={styles.switchDescription}>Anyone can find and join</Text>
                                                </View>
                                                <Switch
                                                    value={channelPublick}
                                                    onValueChange={setChannelPublick}
                                                    trackColor={{ false: '#2c313a', true: '#4ecdc4' }}
                                                    thumbColor={channelPublick ? '#ffffff' : '#f4f3f4'}
                                                />
                                            </View>
                                        </View>
                                    ) : selectCommunityType === "group" ? (
                                        <View>
                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>Group Name</Text>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Enter group name"
                                                    placeholderTextColor="#6b7280"
                                                    value={groupName}
                                                    onChangeText={setGroupName}
                                                />
                                            </View>

                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>Add Photo</Text>
                                                <TouchableOpacity
                                                    style={styles.avatarPicker}
                                                    onPress={() => handlePickImage("group")}
                                                >
                                                    {groupAvatar ? (
                                                        <Image source={{ uri: groupAvatar }} style={styles.avatarPreview} />
                                                    ) : (
                                                        <>
                                                            <View style={styles.avatarPlaceholder}>
                                                                <Feather name="camera" size={28} color="#4ecdc4" />
                                                            </View>
                                                            <Text style={styles.avatarPickerText}>Choose a photo</Text>
                                                        </>
                                                    )}
                                                </TouchableOpacity>
                                            </View>

                                            <View style={styles.switchGroup}>
                                                <View style={styles.switchTextContainer}>
                                                    <Text style={styles.switchLabel}>Public group</Text>
                                                    <Text style={styles.switchDescription}>Anyone can find and join</Text>
                                                </View>
                                                <Switch
                                                    value={groupPublick}
                                                    onValueChange={setGroupPublick}
                                                    trackColor={{ false: '#2c313a', true: '#4ecdc4' }}
                                                    thumbColor={groupPublick ? '#ffffff' : '#f4f3f4'}
                                                />
                                            </View>
                                        </View>
                                    ) : (
                                        <View>
                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>Chat Name</Text>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Enter chat name"
                                                    placeholderTextColor="#6b7280"
                                                    value={personalChatName}
                                                    onChangeText={setPersonalChatName}
                                                />
                                            </View>

                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>ID пользователя</Text>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Enter user ID"
                                                    placeholderTextColor="#6b7280"
                                                    value={personalChatUserId}
                                                    onChangeText={setPersonalChatUserId}
                                                />
                                            </View>

                                            <View style={styles.inputGroup}>
                                                <Text style={styles.label}>Add Photo</Text>
                                                <TouchableOpacity
                                                    style={styles.avatarPicker}
                                                    onPress={() => handlePickImage("personal_chat")}
                                                >
                                                    {personalChatAvatar ? (
                                                        <Image source={{ uri: personalChatAvatar }} style={styles.avatarPreview} />
                                                    ) : (
                                                        <>
                                                            <View style={styles.avatarPlaceholder}>
                                                                <Feather name="camera" size={28} color="#4ecdc4" />
                                                            </View>
                                                            <Text style={styles.avatarPickerText}>Choose a photo</Text>
                                                        </>
                                                    )}
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    )}
                                </View>
                            </ScrollView>

                            <View style={styles.footer}>
                                <TouchableOpacity
                                    style={styles.cancelButton}
                                    onPress={() => {
                                        setStep("select");
                                        props.onClose();
                                    }}
                                >
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[
                                        styles.createButton,
                                        isCreateDisabled ? styles.createButtonDisabled : styles.createButtonActive,
                                    ]}
                                    onPress={handleCreate}
                                    disabled={isCreateDisabled}
                                >
                                    {createStatus === 'pending' && (
                                        <ActivityIndicator
                                            size="small"
                                            color="#1a1f26"
                                            style={styles.buttonLoader}
                                        />
                                    )}
                                    <Text
                                        style={styles.createButtonText}
                                        numberOfLines={1}
                                    >
                                        {createButtonLabel}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    modalContainer: {
        backgroundColor: '#1a1f26',
        borderRadius: 20,
        width: Math.min(SCREEN_WIDTH - 40, 400),
        maxHeight: SCREEN_HEIGHT * 0.8,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 12,
        },
        shadowOpacity: 0.6,
        shadowRadius: 40,
        elevation: 20,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    headerTitle: {
        fontSize: 19,
        fontWeight: '600',
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        letterSpacing: 0.3,
        flex: 1,
        textAlign: 'center',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 20,
    },
    selectCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderRadius: 14,
        padding: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
        marginBottom: 12,
        position: 'relative',
    },
    selectIconContainer: {
        width: 52,
        height: 52,
        borderRadius: 26,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    channelIcon: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    groupIcon: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    personalIcon: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    selectTextContainer: {
        flex: 1,
    },
    selectTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        marginBottom: 2,
    },
    selectDescription: {
        fontSize: 13,
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
    },
    chevronIcon: {
        marginLeft: 8,
    },
    createCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.02)',
        borderRadius: 14,
        padding: 4,
    },
    inputGroup: {
        marginBottom: 18,
    },
    label: {
        fontSize: 13,
        fontWeight: '500',
        color: '#d0d4dc',
        fontFamily: 'MyCustomFont',
        marginBottom: 6,
        letterSpacing: 0.2,
    },
    input: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
    },
    textArea: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    avatarPicker: {
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
        borderStyle: 'dashed',
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 100,
        flexDirection: 'row',
        gap: 12,
    },
    avatarPreview: {
        width: 72,
        height: 72,
        borderRadius: 36,
    },
    avatarPlaceholder: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(78, 205, 196, 0.08)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarPickerText: {
        color: '#8b8f9c',
        fontSize: 14,
        fontFamily: 'MyCustomFont',
    },
    switchGroup: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
        marginTop: 6,
    },
    switchTextContainer: {
        flex: 1,
        marginRight: 16,
    },
    switchLabel: {
        fontSize: 15,
        fontWeight: '500',
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        marginBottom: 2,
    },
    switchDescription: {
        fontSize: 12,
        color: '#6b7280',
        fontFamily: 'MyCustomFont',
    },
    footer: {
        flexDirection: 'row',
        gap: 12,
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
        paddingBottom: 20,
    },
    cancelButton: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
    },
    cancelButtonText: {
        color: '#8b8f9c',
        fontSize: 15,
        fontWeight: '100',
        fontFamily: 'MyCustomFont',
    },
    createButton: {
        flex: 1.5,
        paddingVertical: 14,
        paddingHorizontal: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 8,
    },
    createButtonActive: {
        backgroundColor: '#4ecdc4',
    },
    createButtonDisabled: {
        backgroundColor: 'rgba(78, 205, 196, 0.2)',
    },
    createButtonText: {
        color: '#1a1f26',
        fontSize: 15,
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
        letterSpacing: 0.3,
        flexShrink: 1,
    },
    buttonLoader: {
        // небольшой отступ уже задан через gap в createButton
    },
});
