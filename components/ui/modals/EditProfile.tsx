// @/components/ui/editProfileModal/editProfileModal.tsx
import { uploadToFileStorage } from "@/api/fileStorage";
import { UserProfile } from "@/dto/dto";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Easing,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";

type EditProfileModalProps = {
    visible: boolean;
    onClose: () => void;
    user: UserProfile;
    onSave?: (data: UserProfile) => Promise<void>;
    onChangePassword?: (oldPassword: string, newPassword: string) => void;
    onDisableSession?: (sessionId: string) => void;
    sessions?: {
        id: string;
        device: string;
        locale: string;
        time: string;
    }[];
};

type Tab = "profile" | "security" | "sessions";

const TAB_CONFIG: {
    key: Tab;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconActive: keyof typeof Ionicons.glyphMap;
}[] = [
    {
        key: "profile",
        label: "Profile",
        icon: "person-outline",
        iconActive: "person",
    },
    {
        key: "security",
        label: "Security",
        icon: "shield-checkmark-outline",
        iconActive: "shield-checkmark",
    },
    {
        key: "sessions",
        label: "Sessions",
        icon: "time-outline",
        iconActive: "time",
    },
];

export function EditProfileModal({
    visible,
    onClose,
    user,
    onSave,
    onChangePassword,
    onDisableSession,
    sessions = [],
}: EditProfileModalProps) {
    if (!user) {
        return null;
    }

    const { height: screenHeight } = useWindowDimensions();
    const sheetHeight = screenHeight * 0.92;

    const [activeTab, setActiveTab] = useState<Tab>("profile");

    const [form, setForm] = useState<UserProfile>({
        id: user.id,
        name: user.name,
        email: user.email,
        is_my: user.is_my,
        description: user.description ?? "",
        risk_profile: user.risk_profile ?? 33,
        is_private: user.is_private ?? false,
        two_factor_enabled: user.two_factor_enabled ?? false,
        avatar: user.avatar ?? [],
        created_at: user.created_at,
        updated_at: user.updated_at,
    });

    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    const [avatarFileName, setAvatarFileName] = useState<string>()
    const [fileType, setFileType] = useState<string>()
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    const handlePickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setAvatarUri(result.assets[0].uri);
            setAvatarFileName(result.assets[0].fileName as string)
            setFileType(result.assets[0].mimeType as string || result.assets[0].type as string)
        }
    };

    const handleUploadAvatar = async () => {
        if (!avatarUri) return;
        setUploadingAvatar(true);
        try {
            const file = {
                uri: avatarUri,
                name: avatarFileName,
                type: "image/jpeg",
            } as any;

            const uploaded = await uploadToFileStorage([file], "avatar");
            const dimlename = uploaded.files[0]?.url;
            if (!dimlename) {
                throw new Error("Storage did not return a file path" + dimlename);
            }

            console.info(uploaded)

            setAvatarUri(uploaded.files[0].url);
            setForm((prev) => ({
                ...prev,
                avatar: [dimlename],
            }));
        } catch (error) {
            console.error("Avatar upload failed:", error);
            Alert.alert("Ошибка", "Не удалось загрузить аватарку" + error);
        } finally {
            setUploadingAvatar(false);
        }
    };

    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");

    const translateY = useRef(new Animated.Value(sheetHeight)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;
    // Отдельное значение для плавного появления контента (fade + чуть-чуть scale)
    const contentOpacity = useRef(new Animated.Value(0)).current;
    const contentScale = useRef(new Animated.Value(0.98)).current;

    useEffect(() => {
        if (visible) {
            translateY.setValue(sheetHeight);
            backdropOpacity.setValue(0);
            contentOpacity.setValue(0);
            contentScale.setValue(0.98);

            const raf = requestAnimationFrame(() => {
                // Backdrop — быстрый фейд
                Animated.timing(backdropOpacity, {
                    toValue: 1,
                    duration: 260,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }).start();

                // Шторка — пружина: мягкий вход без резких стопов
                Animated.spring(translateY, {
                    toValue: 0,
                    damping: 22, // больше = меньше колебаний
                    stiffness: 180, // упругость
                    mass: 0.9,
                    useNativeDriver: true,
                }).start();

                // Контент внутри — плавное проявление с лёгким «подъёмом»
                Animated.parallel([
                    Animated.timing(contentOpacity, {
                        toValue: 1,
                        duration: 320,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                    Animated.timing(contentScale, {
                        toValue: 1,
                        duration: 320,
                        easing: Easing.out(Easing.cubic),
                        useNativeDriver: true,
                    }),
                ]).start();
            });

            return () => cancelAnimationFrame(raf);
        } else {
            Animated.parallel([
                Animated.timing(translateY, {
                    toValue: sheetHeight,
                    duration: 260,
                    easing: Easing.in(Easing.cubic),
                    useNativeDriver: true,
                }),
                Animated.timing(backdropOpacity, {
                    toValue: 0,
                    duration: 220,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [
        visible,
        sheetHeight,
        translateY,
        backdropOpacity,
        contentOpacity,
        contentScale,
    ]);

    const handleSave = () => {
        onSave?.(form);
    };

    const handleChangePassword = () => {
        setPasswordError("");

        if (!oldPassword || !newPassword) {
            setPasswordError("Please fill in all fields");
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError("Passwords do not match");
            return;
        }

        if (newPassword.length < 8) {
            setPasswordError("Password must be at least 8 characters");
            return;
        }

        onChangePassword?.(oldPassword, newPassword);
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent
            hardwareAccelerated
        >
            <Animated.View
                style={[styles.backdrop, { opacity: backdropOpacity }]}
            >
                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    activeOpacity={1}
                    onPress={onClose}
                />
            </Animated.View>

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={styles.keyboardWrap}
                pointerEvents="box-none"
            >
                <Animated.View
                    style={[
                        styles.sheet,
                        {
                            height: sheetHeight,
                            transform: [{ translateY }],
                        },
                    ]}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerTextWrap}>
                            <Text style={styles.headerTitle}>Edit Profile</Text>
                            <Text style={styles.headerSubtitle}>
                                Manage your account settings
                            </Text>
                        </View>
                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeButton}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="close" size={18} color="#9ca3af" />
                        </TouchableOpacity>
                    </View>

                    {/* Tabs */}
                    <View style={styles.tabs}>
                        {TAB_CONFIG.map((tab) => {
                            const active = activeTab === tab.key;
                            return (
                                <TouchableOpacity
                                    key={tab.key}
                                    style={styles.tab}
                                    onPress={() => setActiveTab(tab.key)}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons
                                        name={active ? tab.iconActive : tab.icon}
                                        size={18}
                                        color={active ? "#3b82f6" : "#6b7280"}
                                        style={styles.tabIcon}
                                    />
                                    <Text
                                        style={[
                                            styles.tabText,
                                            active && styles.tabTextActive,
                                        ]}
                                    >
                                        {tab.label}
                                    </Text>
                                    {active && (
                                        <View style={styles.tabIndicator} />
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {/* Content — с fade/scale при открытии */}
                    <Animated.View
                        style={[
                            styles.contentWrap,
                            {
                                opacity: contentOpacity,
                                transform: [{ scale: contentScale }],
                            },
                        ]}
                    >
                        <ScrollView
                            style={styles.content}
                            contentContainerStyle={styles.contentContainer}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                        >
                            {activeTab === "profile" && (
                                <>
                                    <Card>
                                        <CardTitle>Avatar</CardTitle>
                                        <View style={styles.avatarSection}>
                                            <TouchableOpacity
                                                style={styles.avatarContainer}
                                                onPress={handlePickImage}
                                            >
                                                {avatarUri ? (
                                                    <Image
                                                        source={{ uri: avatarUri }}
                                                        style={styles.avatarImage}
                                                    />
                                                ) : form.avatar && form.avatar.length > 0 ? (
                                                    <Image
                                                        source={{ uri: form.avatar[0] }}
                                                        style={styles.avatarImage}
                                                    />
                                                ) : (
                                                    <View style={styles.avatarPlaceholder}>
                                                        <Text style={styles.avatarPlaceholderText}>+</Text>
                                                    </View>
                                                )}
                                                <View style={styles.cameraBadge} />
                                            </TouchableOpacity>
                                            {uploadingAvatar && (
                                                <Text style={styles.uploadingText}>
                                                    Загрузка аватарки...
                                                </Text>
                                            )}
                                            <TouchableOpacity
                                                style={styles.changeButton}
                                                onPress={handleUploadAvatar}
                                                disabled={!avatarUri || uploadingAvatar}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={styles.changeButtonText}>
                                                    Сохранить аватарку
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </Card>

                                    <Card>
                                        <CardTitle>Personal Information</CardTitle>
                                        <Field label="Full Name">
                                            <TextInput
                                                style={styles.input}
                                                value={form.name}
                                                onChangeText={(v) =>
                                                    setForm({ ...form, name: v })
                                                }
                                                placeholder="Enter your name"
                                                placeholderTextColor="#5a5f6a"
                                            />
                                        </Field>

                                        <Field label="Email">
                                            <TextInput
                                                style={styles.input}
                                                value={form.email}
                                                onChangeText={(v) =>
                                                    setForm({ ...form, email: v })
                                                }
                                                placeholder="email@example.com"
                                                placeholderTextColor="#5a5f6a"
                                                keyboardType="email-address"
                                                autoCapitalize="none"
                                            />
                                        </Field>

                                        <Field label="Bio">
                                            <TextInput
                                                style={[
                                                    styles.input,
                                                    styles.textArea,
                                                ]}
                                                value={form.description}
                                                onChangeText={(v) =>
                                                    setForm({
                                                        ...form,
                                                        description: v,
                                                    })
                                                }
                                                placeholder="Tell us about yourself"
                                                placeholderTextColor="#5a5f6a"
                                                multiline
                                                numberOfLines={4}
                                            />
                                        </Field>
                                    </Card>

                                    <Card>
                                        <CardTitle>Preferences</CardTitle>
                                        <Field label="Risk Profile (0–100)">
                                            <TextInput
                                                style={styles.input}
                                                value={String(form.risk_profile)}
                                                onChangeText={(v) =>
                                                    setForm({
                                                        ...form,
                                                        risk_profile: user.risk_profile
                                                    })
                                                }
                                                keyboardType="numeric"
                                                placeholder="33"
                                                placeholderTextColor="#5a5f6a"
                                            />
                                        </Field>
                                    </Card>
                                </>
                            )}

                            {activeTab === "security" && (
                                <>
                                    <Card>
                                        <CardTitle>Change Password</CardTitle>
                                        <Field label="Current Password">
                                            <TextInput
                                                style={styles.input}
                                                value={oldPassword}
                                                onChangeText={setOldPassword}
                                                placeholder="Enter current password"
                                                placeholderTextColor="#5a5f6a"
                                                secureTextEntry
                                            />
                                        </Field>

                                        <Field label="New Password">
                                            <TextInput
                                                style={styles.input}
                                                value={newPassword}
                                                onChangeText={setNewPassword}
                                                placeholder="Enter new password"
                                                placeholderTextColor="#5a5f6a"
                                                secureTextEntry
                                            />
                                        </Field>

                                        <Field label="Confirm New Password">
                                            <TextInput
                                                style={styles.input}
                                                value={confirmPassword}
                                                onChangeText={setConfirmPassword}
                                                placeholder="Repeat new password"
                                                placeholderTextColor="#5a5f6a"
                                                secureTextEntry
                                            />
                                        </Field>

                                        {passwordError ? (
                                            <View style={styles.errorBox}>
                                                <Text style={styles.errorText}>
                                                    {passwordError}
                                                </Text>
                                            </View>
                                        ) : null}

                                        <TouchableOpacity
                                            style={styles.primaryButton}
                                            onPress={handleChangePassword}
                                            activeOpacity={0.8}
                                        >
                                            <Text
                                                style={styles.primaryButtonText}
                                            >
                                                Update Password
                                            </Text>
                                        </TouchableOpacity>
                                    </Card>

                                    <Card>
                                        <CardTitle>
                                            Privacy & Protection
                                        </CardTitle>
                                        <ToggleRow
                                            label="Private Profile"
                                            description="Only approved users can see your profile"
                                            value={form.is_private}
                                            onValueChange={(v) =>
                                                setForm({
                                                    ...form,
                                                    is_private: v,
                                                })
                                            }
                                        />

                                        <ToggleRow
                                            label="Two-Factor Authentication"
                                            description="Add an extra layer of security"
                                            value={form.two_factor_enabled}
                                            onValueChange={(v) =>
                                                setForm({
                                                    ...form,
                                                    two_factor_enabled: v,
                                                })
                                            }
                                            last
                                        />
                                    </Card>
                                </>
                            )}

                            {activeTab === "sessions" && (
                                <Card>
                                    <CardTitle>Active Sessions</CardTitle>
                                    {sessions.length === 0 ? (
                                        <View style={styles.emptyBox}>
                                            <Ionicons
                                                name="desktop-outline"
                                                size={28}
                                                color="#374151"
                                            />
                                            <Text style={styles.emptyText}>
                                                No active sessions
                                            </Text>
                                        </View>
                                    ) : (
                                        sessions.reverse().map((session) => (
                                            <View
                                                key={session.id}
                                                style={styles.sessionCard}
                                            >
                                                <View
                                                    style={styles.sessionInfo}
                                                >
                                                    <Text
                                                        style={
                                                            styles.sessionDevice
                                                        }
                                                    >
                                                        {session.device}
                                                    </Text>
                                                    <Text
                                                        style={
                                                            styles.sessionMeta
                                                        }
                                                    >
                                                        {session.locale}
                                                    </Text>
                                                    <Text
                                                        style={
                                                            styles.sessionTime
                                                        }
                                                    >
                                                        {new Date(
                                                            session.time
                                                        ).toLocaleString()}
                                                    </Text>
                                                </View>
                                                <TouchableOpacity
                                                    style={styles.dangerButton}
                                                    onPress={() =>
                                                        onDisableSession?.(
                                                            session.id
                                                        )
                                                    }
                                                    activeOpacity={0.8}
                                                >
                                                    <Text
                                                        style={
                                                            styles.dangerButtonText
                                                        }
                                                    >
                                                        Revoke
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>
                                        ))
                                    )}
                                </Card>
                            )}
                        </ScrollView>
                    </Animated.View>

                    {/* Footer */}
                    {activeTab === "profile" && (
                        <View style={styles.footer}>
                            <TouchableOpacity
                                style={[styles.button, styles.cancelButton]}
                                onPress={onClose}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.cancelButtonText}>
                                    Cancel
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.button,
                                    styles.primaryButton,
                                    styles.footerPrimary,
                                ]}
                                onPress={handleSave}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.primaryButtonText}>
                                    Save Changes
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </Animated.View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

/* ---------- Helpers ---------- */

function Card({ children }: { children: React.ReactNode }) {
    return <View style={styles.card}>{children}</View>;
}

function CardTitle({ children }: { children: React.ReactNode }) {
    return <Text style={styles.cardTitle}>{children}</Text>;
}

function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            {children}
        </View>
    );
}

function ToggleRow({
    label,
    description,
    value,
    onValueChange,
    last,
}: {
    label: string;
    description?: string;
    value: boolean;
    onValueChange: (v: boolean) => void;
    last?: boolean;
}) {
    return (
        <View style={[styles.toggleRow, last && styles.toggleRowLast]}>
            <View style={styles.toggleTextWrap}>
                <Text style={styles.toggleLabel}>{label}</Text>
                {description ? (
                    <Text style={styles.toggleDescription}>
                        {description}
                    </Text>
                ) : null}
            </View>
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{ false: "#2a2e38", true: "#3b82f6" }}
                thumbColor="#fff"
            />
        </View>
    );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0, 0, 0, 0.78)",
    },
    keyboardWrap: {
        flex: 1,
        justifyContent: "flex-end",
    },
    sheet: {
        width: "100%",
        backgroundColor: "#0f1218",
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: "#222732",
        overflow: "hidden",
    },

    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 24,
        paddingTop: 24,
        paddingBottom: 20,
    },
    headerTextWrap: {
        flex: 1,
    },
    headerTitle: {
        color: "#fff",
        fontSize: 22,
        fontWeight: "700",
        letterSpacing: 0.2,
    },
    headerSubtitle: {
        color: "#6b7280",
        fontSize: 13,
        marginTop: 4,
    },
    closeButton: {
        width: 36,
        height: 36,
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 12,
        backgroundColor: "#151820",
        borderWidth: 1,
        borderColor: "#222732",
    },

    tabs: {
        flexDirection: "row",
        paddingHorizontal: 20,
        gap: 4,
        borderBottomWidth: 1,
        borderBottomColor: "#1a1e26",
    },
    tab: {
        flex: 1,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 8,
        paddingVertical: 14,
        position: "relative",
    },
    tabIcon: {
        marginTop: -1,
    },
    tabText: {
        color: "#6b7280",
        fontSize: 14,
        fontWeight: "600",
        letterSpacing: 0.2,
    },
    tabTextActive: {
        color: "#fff",
    },
    tabIndicator: {
        position: "absolute",
        bottom: -1,
        left: 16,
        right: 16,
        height: 2,
        borderRadius: 2,
        backgroundColor: "#3b82f6",
    },

    contentWrap: {
        flex: 1,
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: 20,
        paddingBottom: 32,
        gap: 14,
    },

    card: {
        backgroundColor: "#131720",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#1e222b",
        padding: 20,
    },
    cardTitle: {
        color: "#fff",
        fontSize: 15,
        fontWeight: "700",
        marginBottom: 18,
        letterSpacing: 0.2,
    },

    field: {
        marginBottom: 14,
    },
    label: {
        color: "#9ca3af",
        fontSize: 12,
        fontWeight: "600",
        marginBottom: 8,
        letterSpacing: 0.3,
        textTransform: "uppercase",
    },
    input: {
        backgroundColor: "#0f1218",
        borderWidth: 1,
        borderColor: "#222732",
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        color: "#fff",
        fontSize: 14,
    },
    textArea: {
        minHeight: 88,
        textAlignVertical: "top",
        paddingTop: 12,
    },

    toggleRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: "#1a1e26",
    },
    toggleRowLast: {
        borderBottomWidth: 0,
        paddingBottom: 0,
    },
    toggleTextWrap: {
        flex: 1,
        paddingRight: 16,
    },
    toggleLabel: {
        color: "#e5e7eb",
        fontSize: 14,
        fontWeight: "600",
    },
    toggleDescription: {
        color: "#6b7280",
        fontSize: 12,
        marginTop: 4,
        lineHeight: 16,
    },

    primaryButton: {
        backgroundColor: "#3b82f6",
        borderRadius: 10,
        paddingVertical: 13,
        alignItems: "center",
        marginTop: 20,
    },
    primaryButtonText: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "700",
        letterSpacing: 0.3,
    },
    cancelButton: {
        backgroundColor: "#151820",
        borderWidth: 1,
        borderColor: "#222732",
    },
    cancelButtonText: {
        color: "#9ca3af",
        fontSize: 14,
        fontWeight: "600",
    },
    button: {
        flex: 1,
        borderRadius: 10,
        paddingVertical: 13,
        alignItems: "center",
    },
    footerPrimary: {
        marginTop: 0,
    },
    footer: {
        flexDirection: "row",
        padding: 20,
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: "#1a1e26",
        backgroundColor: "#0d1015",
    },

    errorBox: {
        backgroundColor: "#1c1013",
        borderWidth: 1,
        borderColor: "#3f1d21",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginTop: 4,
    },
    errorText: {
        color: "#ef4444",
        fontSize: 13,
        fontWeight: "500",
    },

    emptyBox: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 40,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#1a1e26",
        borderStyle: "dashed",
        gap: 10,
    },
    emptyText: {
        color: "#6b7280",
        fontSize: 14,
    },

    sessionCard: {
        backgroundColor: "#0f1218",
        borderRadius: 12,
        padding: 16,
        marginBottom: 10,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#222732",
    },
    sessionInfo: {
        flex: 1,
        paddingRight: 12,
    },
    sessionDevice: {
        color: "#fff",
        fontSize: 14,
        fontWeight: "700",
        marginBottom: 6,
    },
    sessionMeta: {
        color: "#6b7280",
        fontSize: 12,
        marginTop: 2,
    },
    sessionTime: {
        color: "#4ecdc4",
        fontSize: 14,
        fontWeight: "700",
        marginTop: 4,
    },
    dangerButton: {
        backgroundColor: "#1c1013",
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderWidth: 1,
        borderColor: "#3f1d21",
    },
    dangerButtonText: {
        color: "#ef4444",
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 0.3,
    },

    avatarSection: {
        alignItems: "center",
        paddingVertical: 16,
    },
    avatarContainer: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: "#14181f",
        borderWidth: 2,
        borderColor: "rgba(194, 165, 33, 0.3)",
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 10,
    },
    avatarImage: {
        width: "100%",
        height: "100%",
        resizeMode: "cover",
    },
    avatarPlaceholder: {
        width: "100%",
        height: "100%",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(255, 255, 255, 0.05)",
    },
    avatarPlaceholderText: {
        color: "#6b7280",
        fontSize: 32,
    },
    cameraBadge: {
        position: "absolute",
        bottom: 4,
        right: 4,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: "#3b82f6",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 2,
        borderColor: "#0a0c10",
    },
    uploadingText: {
        color: "#9ca3af",
        fontSize: 12,
        marginBottom: 8,
    },
    changeButton: {
        backgroundColor: "#151820",
        borderWidth: 1,
        borderColor: "#222732",
        borderRadius: 8,
        paddingVertical: 8,
        paddingHorizontal: 16,
        minWidth: 120,
        alignItems: "center",
    },
    changeButtonText: {
        color: "#9ca3af",
        fontSize: 12,
        fontWeight: "600",
    },
});
