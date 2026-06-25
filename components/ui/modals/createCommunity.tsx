import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from "react";
import { Alert, Dimensions, Image, Modal, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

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
    onCreate?: (type: "channel" | "group", data: any) => void;
}) {
    const [selectCommunityType, setSelectCommunityType] = useState<"channel" | "group">("channel")
    const [step, setStep] = useState<"select" | "create">("select")

    const [channelName, setChannelName] = useState("")
    const [channelAbout, setChannelAbout] = useState("")
    const [channelPublick, setChannelPublick] = useState<boolean>(false)
    const [channelAvatar, setChannelAvatar] = useState<string | null>(null)

    const [groupName, setGroupName] = useState("")
    const [groupPublick, setGroupPublick] = useState<boolean>(false)
    const [groupAvatar, setGroupAvatar] = useState<string | null>(null)

    useEffect(() => {
        if (!props.visible) {
            setStep("select")
            setChannelName("")
            setChannelAbout("")
            setChannelPublick(false)
            setChannelAvatar(null)
            setGroupName("")
            setGroupPublick(false)
            setGroupAvatar(null)
        }
    }, [props.visible])

    const handlePickImage = async (type: "channel" | "group") => {
        const imageUri = await OpenGalery();
        if (imageUri) {
            if (type === "channel") {
                setChannelAvatar(imageUri);
            } else {
                setGroupAvatar(imageUri);
            }
        }
    };

    const handleCreateChannel = () => {
    if (!channelName.trim()) {
        Alert.alert("Error", "Please enter channel name");
        return;
    }

    if (!channelAbout.trim()) {
        Alert.alert("Error", "Please enter channel description");
        return;
    }
    
    props.onCreate?.("channel", {
        name: channelName,
        description: channelAbout,
        isPublic: channelPublick,
        avatar: channelAvatar
    });
    props.onClose();
};


    const handleCreateGroup = () => {
        if (!groupName.trim()) {
            Alert.alert("Error", "Please enter group name");
            return;
        }
        
        props.onCreate?.("group", {
            name: groupName,
            isPublic: groupPublick,
            avatar: groupAvatar
        });
        props.onClose();
    };

    const handleTypeSelect = (type: "channel" | "group") => {
        setSelectCommunityType(type);
        setStep("create");
    };

    return (
        <Modal
            visible={props.visible}
            transparent={true}
            animationType="slide"
            onRequestClose={props.onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    {step === "select" ? (
                        <>
                            <View style={styles.header}>
                                <Text style={styles.headerTitle}>Create new community</Text>
                                <TouchableOpacity onPress={props.onClose} style={styles.closeButton}>
                                    <Text style={styles.closeButtonText}>✕</Text>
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
                                    <View style={styles.selectIconContainer}>
                                        <Text style={styles.selectIcon}>📢</Text>
                                    </View>
                                    <Text style={styles.selectTitle}>Channel</Text>
                                    <Text style={styles.selectDescription}>
                                        Broadcast messages to a large audience
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity 
                                    style={styles.selectCard}
                                    onPress={() => handleTypeSelect("group")}
                                >
                                    <View style={styles.selectIconContainer}>
                                        <Text style={styles.selectIcon}>👥</Text>
                                    </View>
                                    <Text style={styles.selectTitle}>Group</Text>
                                    <Text style={styles.selectDescription}>
                                        Chat with multiple people
                                    </Text>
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
                                    <Text style={styles.backButtonText}>{"<"}</Text>
                                </TouchableOpacity>
                                <Text style={styles.headerTitle}>
                                    {selectCommunityType === "channel" ? "Create Channel" : "Create Group"}
                                </Text>
                                <TouchableOpacity onPress={() => {
                                    setStep("select");
                                    props.onClose();
                                }} style={styles.closeButton}>
                                    <Text style={styles.closeButtonText}>✕</Text>
                                </TouchableOpacity>
                            </View>

                            <ScrollView 
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={styles.scrollContent}
                            >
                                {selectCommunityType === "channel" ? (
                                    <View>
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Channel name</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Enter channel name"
                                                placeholderTextColor="#6b7280"
                                                value={channelName}
                                                onChangeText={setChannelName}
                                            />
                                        </View>

                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>About the channel</Text>
                                            <TextInput
                                                style={[styles.input, styles.textArea]}
                                                placeholder="Describe what this channel is about"
                                                placeholderTextColor="#6b7280"
                                                multiline
                                                numberOfLines={3}
                                                value={channelAbout}
                                                onChangeText={setChannelAbout}
                                            />
                                        </View>

                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Channel avatar</Text>
                                            <TouchableOpacity 
                                                style={styles.avatarPicker}
                                                onPress={() => handlePickImage("channel")}
                                            >
                                                {channelAvatar ? (
                                                    <Image source={{ uri: channelAvatar }} style={styles.avatarPreview} />
                                                ) : (
                                                    <>
                                                        <Image 
                                                            source={{ uri: "https://cdn-icons-png.flaticon.com/512/2956/2956744.png" }} 
                                                            style={styles.avatarIcon}
                                                        />
                                                        <Text style={styles.avatarPickerText}>Tap to add avatar</Text>
                                                    </>
                                                )}
                                            </TouchableOpacity>
                                        </View>

                                        <View style={styles.switchGroup}>
                                            <View style={styles.switchTextContainer}>
                                                <Text style={styles.label}>Public channel</Text>
                                                <Text style={styles.switchDescription}>Anyone can find and join this channel</Text>
                                            </View>
                                            <Switch
                                                value={channelPublick}
                                                onValueChange={setChannelPublick}
                                                trackColor={{ false: '#2c313a', true: '#4ecdc4' }}
                                                thumbColor={channelPublick ? '#ffffff' : '#f4f3f4'}
                                            />
                                        </View>
                                    </View>
                                ) : (
                                    <View>
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Group name *</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Enter group name"
                                                placeholderTextColor="#6b7280"
                                                value={groupName}
                                                onChangeText={setGroupName}
                                            />
                                        </View>

                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Group avatar</Text>
                                            <TouchableOpacity 
                                                style={styles.avatarPicker}
                                                onPress={() => handlePickImage("group")}
                                            >
                                                {groupAvatar ? (
                                                    <Image source={{ uri: groupAvatar }} style={styles.avatarPreview} />
                                                ) : (
                                                    <>
                                                        <Image 
                                                            source={{ uri: "https://cdn-icons-png.flaticon.com/512/2956/2956744.png" }} 
                                                            style={styles.avatarIcon}
                                                        />
                                                        <Text style={styles.avatarPickerText}>Tap to add avatar</Text>
                                                    </>
                                                )}
                                            </TouchableOpacity>
                                        </View>

                                        <View style={styles.switchGroup}>
                                            <View style={styles.switchTextContainer}>
                                                <Text style={styles.label}>Public group</Text>
                                                <Text style={styles.switchDescription}>Anyone can find and join this group</Text>
                                            </View>
                                            <Switch
                                                value={groupPublick}
                                                onValueChange={setGroupPublick}
                                                trackColor={{ false: '#2c313a', true: '#4ecdc4' }}
                                                thumbColor={groupPublick ? '#ffffff' : '#f4f3f4'}
                                            />
                                        </View>
                                    </View>
                                )}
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
                                        (selectCommunityType === "channel" && (!channelName.trim() || !channelAbout.trim())) ||
                                        (selectCommunityType === "group" && !groupName.trim())
                                            ? styles.createButtonDisabled 
                                            : styles.createButtonActive
                                        ]}
                                    onPress={selectCommunityType === "channel" ? handleCreateChannel : handleCreateGroup}
                                    disabled={(selectCommunityType === "channel" && (!channelName.trim() || !channelAbout.trim())) ||
                                        (selectCommunityType === "group" && !groupName.trim())}
                                    >
                                    <Text style={styles.createButtonText}>Create</Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#14181f',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: SCREEN_HEIGHT * 0.7, // ФИКСИРОВАННАЯ МАКСИМАЛЬНАЯ ВЫСОТА - 70% экрана
        width: '100%',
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
        fontSize: 20,
        fontWeight: '600',
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        flex: 1,
        textAlign: 'center',
    },
    backButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButtonText: {
        fontSize: 20,
        color: '#ffffff',
    },
    closeButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        fontSize: 18,
        color: '#8b8f9c',
        fontWeight: '500',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 30,
    },
    selectCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderRadius: 16,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        alignItems: 'center',
        marginBottom: 16,
    },
    selectIconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#4ecdc4',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    selectIcon: {
        fontSize: 32,
    },
    selectTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#ffffff',
        marginBottom: 8,
    },
    selectDescription: {
        fontSize: 14,
        color: '#8b8f9c',
        textAlign: 'center',
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#e5e7eb',
        marginBottom: 8,
        fontFamily: 'MyCustomFont',
    },
    input: {
        backgroundColor: '#0a0c10',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        color: '#ffffff',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        fontFamily: 'MyCustomFont',
    },
    textArea: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    avatarPicker: {
        backgroundColor: '#0a0c10',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        borderStyle: 'dashed',
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 120,
    },
    avatarPreview: {
        width: 80,
        height: 80,
        borderRadius: 40,
    },
    avatarIcon: {
        width: 48,
        height: 48,
        opacity: 0.5,
        marginBottom: 8,
    },
    avatarPickerText: {
        color: '#6b7280',
        fontSize: 14,
        marginTop: 8,
    },
    switchGroup: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
        marginTop: 8,
    },
    switchTextContainer: {
        flex: 1,
        marginRight: 16,
    },
    switchDescription: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 2,
    },
    footer: {
        flexDirection: 'row',
        gap: 12,
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
    },
    cancelButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    cancelButtonText: {
        color: '#8b8f9c',
        fontSize: 16,
        fontWeight: '500',
    },
    createButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    createButtonActive: {
        backgroundColor: '#4ecdc4',
    },
    createButtonDisabled: {
        backgroundColor: '#2c313a',
        opacity: 0.5,
    },
    createButtonText: {
        color: '#0a0c10',
        fontSize: 16,
        fontWeight: '600',
    },
});
