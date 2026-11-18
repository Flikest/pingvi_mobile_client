import { Ionicons } from '@expo/vector-icons';
import { useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";

export type CommunityType = "channel" | "group" | "personal_chat";

interface MenuItem {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    action: () => void;
}

interface BurgerMenuChatProps {
    communityType: CommunityType;
    onSearch?: () => void;
    onSettings?: () => void;
    onClearChat?: () => void;
    onDeleteChannel?: () => void;
    onBlock?: () => void;
    onDeleteChat?: () => void;
    onClose: () => void; // Добавляем onClose
}

export const BurgerMenuChat = ({
    communityType,
    onSearch,
    onSettings,
    onClearChat,
    onDeleteChannel,
    onBlock,
    onDeleteChat,
    onClose,
}: BurgerMenuChatProps) => {
    const [modalVisible, setModalVisible] = useState(true);

    const getMenuItems = (): MenuItem[] => {
        switch (communityType) {
            case "channel":
                return [
                    { icon: "search-outline", label: "Search", action: onSearch || (() => {}) },
                    { icon: "settings-outline", label: "Settings", action: onSettings || (() => {}) },
                    { icon: "trash-outline", label: "Clear Chat", action: onClearChat || (() => {}) },
                    { icon: "close-circle-outline", label: "Delete Channel", action: onDeleteChannel || (() => {}) },
                ];
            case "group":
                return [
                    { icon: "search-outline", label: "Search", action: onSearch || (() => {}) },
                    { icon: "settings-outline", label: "Settings", action: onSettings || (() => {}) },
                    { icon: "trash-outline", label: "Clear Chat", action: onClearChat || (() => {}) },
                ];
            case "personal_chat":
                return [
                    { icon: "search-outline", label: "Search", action: onSearch || (() => {}) },
                    { icon: "ban-outline", label: "Block", action: onBlock || (() => {}) },
                    { icon: "trash-outline", label: "Delete Chat", action: onDeleteChat || (() => {}) },
                ];
            default:
                return [];
        }
    };

    const menuItems = getMenuItems();

    const handleClose = () => {
        setModalVisible(false);
        onClose();
    };

    return (
        <Modal
            transparent
            visible={modalVisible}
            animationType="fade"
            onRequestClose={handleClose}
        >
            <TouchableWithoutFeedback onPress={handleClose}>
                <View style={styles.overlay}>
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContainer}>
                            <View style={styles.menuList}>
                                {menuItems.map((item, index) => (
                                    <TouchableOpacity
                                        key={index}
                                        style={[
                                            styles.menuItem,
                                            index === menuItems.length - 1 && styles.lastMenuItem
                                        ]}
                                        onPress={() => {
                                            item.action();
                                            handleClose();
                                        }}
                                    >
                                        <Ionicons name={item.icon} size={20} color="#e1e8f0" />
                                        <Text style={styles.menuItemText}>{item.label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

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
        minWidth: 200,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    menuList: {
        paddingVertical: 4,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#2a323d',
    },
    lastMenuItem: {
        borderBottomWidth: 0,
    },
    menuItemText: {
        fontSize: 15,
        color: '#e1e8f0',
        fontWeight: '500',
    },
});
