// @/components/ui/editProfileModal/editProfileModal.tsx
import { useAppAlert } from "@/alert/Alert";
import { uploadToFileStorage } from "@/api/fileStorage";
import {
    deleteSession as apiDeleteSession,
    disableTwoFactorAuth,
    enableTwoFactorAuth,
    getUserSessions,
    updatePassword,
    updateUser,
} from "@/api/sso";
import { UserProfile } from "@/dto/dto";
import { UpdatePasswordRequest, UpdateUserRequest } from "@/dto/sso";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Linking from "expo-linking";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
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
    /** If not provided, updateUser from @/api/sso is used */
    onSave?: (data: UserProfile) => Promise<void>;
    /** If not provided, updatePassword from @/api/sso is used */
    onChangePassword?: (oldPassword: string, newPassword: string) => void | Promise<void>;
    /** If not provided, deleteSession from @/api/sso is used */
    onDisableSession?: (sessionId: string) => void | Promise<void>;
    /** If not provided, the component loads sessions via getUserSessions */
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
    { key: "profile", label: "Profile", icon: "person-outline", iconActive: "person" },
    { key: "security", label: "Security", icon: "shield-checkmark-outline", iconActive: "shield-checkmark" },
    { key: "sessions", label: "Sessions", icon: "time-outline", iconActive: "time" },
];

const RISK_LEVELS = [
    { min: 0, max: 33, label: "Conservative", hint: "Low risk, stable returns" },
    { min: 34, max: 66, label: "Moderate", hint: "Balanced risk and return" },
    { min: 67, max: 100, label: "Aggressive", hint: "High risk, high potential return" },
] as const;

function getRiskLevel(value: number) {
    return RISK_LEVELS.find((l) => value >= l.min && value <= l.max) ?? RISK_LEVELS[1];
}

function extractErrorMessage(error: unknown, fallback: string): string {
    if (!error) return fallback;
    if (typeof error === "string") return error;
    if (error instanceof Error && error.message) return error.message;
    return fallback;
}

/** Picks only the fields expected by UpdateUserRequest. */
function toUpdateUserRequest(form: UserProfile): UpdateUserRequest {
    const body: UpdateUserRequest = {
        name: form.name,
        email: form.email,
        description: form.description ?? "",
        risk_profile: form.risk_profile ?? 33,
        is_private: form.is_private ?? false,
        avatar: form.avatar ?? [],
    } as UpdateUserRequest;
    return body;
}

export function EditProfileModal({
    visible,
    onClose,
    user,
    onSave,
    onChangePassword,
    onDisableSession,
    sessions: sessionsProp,
}: EditProfileModalProps) {
    const appAlert = useAppAlert();

    const { height: screenHeight } = useWindowDimensions();
    const sheetHeight = screenHeight * 0.92;

    const [activeTab, setActiveTab] = useState<Tab>("profile");

    const [form, setForm] = useState<UserProfile>(() => ({
        id: user?.id,
        name: user?.name ?? "",
        email: user?.email ?? "",
        is_my: user?.is_my,
        description: user?.description ?? "",
        risk_profile: user?.risk_profile ?? 33,
        is_private: user?.is_private ?? false,
        two_factor_enabled: user?.two_factor_enabled ?? false,
        avatar: user?.avatar ?? [],
        created_at: user?.created_at,
        updated_at: user?.updated_at,
    }));

    // ---- Sessions: load from API if not passed as prop ----
    const [sessions, setSessions] = useState<NonNullable<EditProfileModalProps["sessions"]>>(
        sessionsProp ?? []
    );
    const [sessionsLoading, setSessionsLoading] = useState(false);
    const [sessionsError, setSessionsError] = useState<string | null>(null);
    const [disablingSessionId, setDisablingSessionId] = useState<string | null>(null);

    const loadSessions = useCallback(async () => {
        setSessionsLoading(true);
        setSessionsError(null);
        try {
            const data = await getUserSessions();
            setSessions(
                data.map((s) => ({
                    id: s.id,
                    device: s.user_device ?? "Device",
                    locale: s.locale ?? "",
                    time: s.created_at,
                }))
            );
        } catch (e) {
            setSessionsError(extractErrorMessage(e, "Failed to load sessions."));
        } finally {
            setSessionsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!visible) return;
        if (sessionsProp) {
            setSessions(sessionsProp);
            return;
        }
        loadSessions();
    }, [visible, sessionsProp, loadSessions]);

    // ---- Reset form on open / user change ----
    useEffect(() => {
        if (!visible || !user) return;
        setForm({
            id: user.id,
            name: user.name ?? "",
            email: user.email ?? "",
            is_my: user.is_my,
            description: user.description ?? "",
            risk_profile: user.risk_profile ?? 33,
            is_private: user.is_private ?? false,
            two_factor_enabled: user.two_factor_enabled ?? false,
            avatar: user.avatar ?? [],
            created_at: user.created_at,
            updated_at: user.updated_at,
        });
        setAvatarUri(null);
        setAvatarFileName(undefined);
        setActiveTab("profile");
        setPasswordError("");
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setSessionsError(null);
    }, [visible, user?.id]);

    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    const [avatarFileName, setAvatarFileName] = useState<string>();
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [changingPassword, setChangingPassword] = useState(false);
    const [showOld, setShowOld] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [saving, setSaving] = useState(false);
    const [toggling2FA, setToggling2FA] = useState(false);

    const riskLevel = useMemo(() => getRiskLevel(form.risk_profile), [form.risk_profile]);

    // ---- Avatar ----
    const launchImagePicker = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setAvatarUri(result.assets[0].uri);
            setAvatarFileName(result.assets[0].fileName ?? undefined);
        }
    };

    const handlePickImage = async () => {
        // On Android the system Photo Picker does not require permission —
        // do not block the call on request().
        if (Platform.OS === "android") {
            return launchImagePicker();
        }

        // iOS: check the current status first, avoid an unnecessary prompt
        const current = await ImagePicker.getMediaLibraryPermissionsAsync();

        // granted = full access, limited = access to selected photos (also OK)
        if (current.granted || current.accessPrivileges === "limited") {
            return launchImagePicker();
        }

        if (current.canAskAgain) {
            const requested = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (requested.granted || requested.accessPrivileges === "limited") {
                return launchImagePicker();
            }
        }

        appAlert.show({
            type: "warning",
            title: "No access to gallery",
            message: "Allow photo access in the app settings to pick an avatar.",
            buttons: [
                { text: "Cancel", variant: "secondary" },
                { text: "Open settings", variant: "primary", onPress: () => Linking.openSettings() },
            ],
        });
    };

    const handleUploadAvatar = async () => {
        if (!avatarUri) return;
        setUploadingAvatar(true);
        try {
            const file = {
                uri: avatarUri,
                name: avatarFileName ?? "avatar.jpg",
                type: "image/jpeg",
            } as any;

            const uploaded = await uploadToFileStorage([file], "avatar");
            const remoteUrl = uploaded.files[0]?.url;
            if (!remoteUrl) throw new Error("Server did not return a file URL");

            setAvatarUri(remoteUrl);
            // Store in form, but do not submit — it will be sent with updateUser on Save
            setForm((prev) => ({ ...prev, avatar: [remoteUrl] }));
            appAlert.show({
                type: "success",
                title: "Photo uploaded",
                message: "Tap Save to apply the new avatar.",
            });
        } catch (error) {
            console.error("Avatar upload failed:", error);
            appAlert.show({
                type: "error",
                title: "Avatar upload failed",
                message: extractErrorMessage(error, "Please try again."),
                details: avatarFileName ? [{ label: "File", value: avatarFileName }] : undefined,
                buttons: [
                    { text: "Close", variant: "secondary" },
                    { text: "Retry", variant: "primary", onPress: handleUploadAvatar },
                ],
            });
        } finally {
            setUploadingAvatar(false);
        }
    };

    // ---- Animation ----
    const translateY = useRef(new Animated.Value(sheetHeight)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;
    const contentOpacity = useRef(new Animated.Value(0)).current;
    const contentScale = useRef(new Animated.Value(0.98)).current;

    useEffect(() => {
        if (visible) {
            translateY.setValue(sheetHeight);
            backdropOpacity.setValue(0);
            contentOpacity.setValue(0);
            contentScale.setValue(0.98);

            const raf = requestAnimationFrame(() => {
                Animated.timing(backdropOpacity, {
                    toValue: 1,
                    duration: 260,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }).start();

                Animated.spring(translateY, {
                    toValue: 0,
                    damping: 22,
                    stiffness: 180,
                    mass: 0.9,
                    useNativeDriver: true,
                }).start();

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
    }, [visible, sheetHeight, translateY, backdropOpacity, contentOpacity, contentScale]);

    // ---- Save profile ----
    const handleSave = async () => {
        if (!form.name.trim()) {
            appAlert.show({
                type: "warning",
                title: "Name is required",
                message: "Please enter your name before saving.",
            });
            return;
        }
        if (!form.email.trim() || !form.email.includes("@")) {
            appAlert.show({
                type: "warning",
                title: "Invalid email",
                message: "Enter a valid email address, e.g. name@example.com.",
            });
            return;
        }

        setSaving(true);
        try {
            if (onSave) {
                await onSave(form);
            } else {
                const updated = await updateUser(toUpdateUserRequest(form));
                setForm((prev) => ({ ...prev, ...updated }));
            }
            appAlert.show({
                type: "success",
                title: "Changes saved",
                message: "Your profile has been updated.",
            });
            onClose();
        } catch (e) {
            appAlert.show({
                type: "error",
                title: "Could not save changes",
                message: extractErrorMessage(e, "Please try again later."),
                buttons: [
                    { text: "Close", variant: "secondary" },
                    { text: "Retry", variant: "primary", onPress: handleSave },
                ],
            });
        } finally {
            setSaving(false);
        }
    };

    // ---- Change password ----
    const handleChangePassword = async () => {
        setPasswordError("");

        if (!oldPassword || !newPassword || !confirmPassword) {
            setPasswordError("Please fill in all fields.");
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError("Passwords do not match.");
            return;
        }
        if (newPassword.length < 8) {
            setPasswordError("Password must be at least 8 characters.");
            return;
        }

        setChangingPassword(true);
        try {
            if (onChangePassword) {
                await onChangePassword(oldPassword, newPassword);
            } else {
                await updatePassword({ old_password: oldPassword, new_password: newPassword } as UpdatePasswordRequest);
            }
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
            appAlert.show({
                type: "success",
                title: "Password updated",
                message: "Use your new password next time you sign in.",
            });
        } catch (e) {
            const msg = extractErrorMessage(e, "Failed to update password.");
            setPasswordError(msg);
            appAlert.show({
                type: "error",
                title: "Could not update password",
                message: msg,
            });
        } finally {
            setChangingPassword(false);
        }
    };

    // ---- 2FA ----
    const handleToggle2FA = async (next: boolean) => {
        if (toggling2FA) return;
        setToggling2FA(true);
        const prev = form.two_factor_enabled;
        setForm((f) => ({ ...f, two_factor_enabled: next })); // optimistic
        try {
            if (next) await enableTwoFactorAuth();
            else await disableTwoFactorAuth();
        } catch (e) {
            setForm((f) => ({ ...f, two_factor_enabled: prev })); // rollback
            appAlert.show({
                type: "error",
                title: "Could not change 2FA",
                message: extractErrorMessage(e, "Please try again."),
                buttons: [
                    { text: "Close", variant: "secondary" },
                    { text: "Retry", variant: "primary", onPress: () => handleToggle2FA(next) },
                ],
            });
        } finally {
            setToggling2FA(false);
        }
    };

    // ---- Revoke session ----
    const handleDisableSession = async (sessionId: string) => {
        setDisablingSessionId(sessionId);
        const snapshot = sessions;
        setSessions((list) => list.filter((s) => s.id !== sessionId)); // optimistic
        try {
            if (onDisableSession) {
                await onDisableSession(sessionId);
            } else {
                await apiDeleteSession(sessionId);
            }
        } catch (e) {
            setSessions(snapshot); // rollback
            appAlert.show({
                type: "error",
                title: "Could not revoke session",
                message: extractErrorMessage(e, "Please try again."),
                buttons: [
                    { text: "Close", variant: "secondary" },
                    { text: "Retry", variant: "primary", onPress: () => handleDisableSession(sessionId) },
                ],
            });
        } finally {
            setDisablingSessionId(null);
        }
    };

    const displayAvatar = avatarUri ?? (form.avatar && form.avatar.length > 0 ? form.avatar[0] : null);
    const canUploadAvatar = !!avatarUri && avatarUri !== form.avatar?.[0] && !uploadingAvatar;

    if (!user) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent
            hardwareAccelerated
        >
            <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    activeOpacity={1}
                    onPress={onClose}
                    accessibilityLabel="Close window"
                />
            </Animated.View>

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={styles.keyboardWrap}
                pointerEvents="box-none"
            >
                <Animated.View style={[styles.sheet, { height: sheetHeight, transform: [{ translateY }] }]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerTextWrap}>
                            <Text style={styles.headerTitle}>Edit Profile</Text>
                            <Text style={styles.headerSubtitle}>Manage your account and security</Text>
                        </View>
                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeButton}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityLabel="Close"
                        >
                            <Ionicons name="close" size={18} color="#9ca3af" />
                        </TouchableOpacity>
                    </View>

                    {/* Tabs */}
                    <View style={styles.tabs} accessibilityRole="tablist">
                        {TAB_CONFIG.map((tab) => {
                            const active = activeTab === tab.key;
                            return (
                                <TouchableOpacity
                                    key={tab.key}
                                    style={styles.tab}
                                    onPress={() => setActiveTab(tab.key)}
                                    activeOpacity={0.7}
                                    accessibilityRole="tab"
                                    accessibilityState={{ selected: active }}
                                    accessibilityLabel={tab.label}
                                >
                                    <Ionicons
                                        name={active ? tab.iconActive : tab.icon}
                                        size={18}
                                        color={active ? "#3b82f6" : "#6b7280"}
                                        style={styles.tabIcon}
                                    />
                                    <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
                                    {active && <View style={styles.tabIndicator} />}
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {/* Content */}
                    <Animated.View
                        style={[styles.contentWrap, { opacity: contentOpacity, transform: [{ scale: contentScale }] }]}
                    >
                        <ScrollView
                            style={styles.content}
                            contentContainerStyle={styles.contentContainer}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            contentInsetAdjustmentBehavior="automatic"
                        >
                            {activeTab === "profile" && (
                                <>
                                    <Card>
                                        <CardTitle>Avatar</CardTitle>
                                        <View style={styles.avatarSection}>
                                            <View style={styles.avatarWrapper}>
                                                <TouchableOpacity
                                                    style={styles.avatarCircle}
                                                    onPress={handlePickImage}
                                                    accessibilityRole="button"
                                                    accessibilityLabel="Pick profile photo"
                                                >
                                                    {displayAvatar ? (
                                                        <Image source={{ uri: displayAvatar }} style={styles.avatarImage} />
                                                    ) : (
                                                        <View style={styles.avatarPlaceholder}>
                                                            <Ionicons name="camera-outline" size={30} color="#6b7280" />
                                                            <Text style={styles.avatarPlaceholderText}>No photo</Text>
                                                        </View>
                                                    )}
                                                </TouchableOpacity>
                                                <View style={styles.cameraBadge} pointerEvents="none">
                                                    <Ionicons name="pencil" size={12} color="#fff" />
                                                </View>
                                            </View>

                                            <View style={styles.avatarActions}>
                                                <TouchableOpacity
                                                    style={styles.secondaryButton}
                                                    onPress={handlePickImage}
                                                    activeOpacity={0.8}
                                                >
                                                    <Ionicons name="images-outline" size={16} color="#e5e7eb" />
                                                    <Text style={styles.secondaryButtonText}>Choose photo</Text>
                                                </TouchableOpacity>

                                                <TouchableOpacity
                                                    style={[styles.secondaryButton, !canUploadAvatar && styles.buttonDisabled]}
                                                    onPress={handleUploadAvatar}
                                                    disabled={!canUploadAvatar}
                                                    activeOpacity={0.8}
                                                >
                                                    {uploadingAvatar ? (
                                                        <ActivityIndicator size="small" color="#3b82f6" />
                                                    ) : (
                                                        <Ionicons name="cloud-upload-outline" size={16} color="#3b82f6" />
                                                    )}
                                                    <Text style={[styles.secondaryButtonText, { color: "#3b82f6" }]}>
                                                        {uploadingAvatar ? "Uploading..." : "Upload"}
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>
                                            <Text style={styles.helpText}>
                                                Square photo, up to 5 MB. Tap the avatar to choose.
                                            </Text>
                                        </View>
                                    </Card>

                                    <Card>
                                        <CardTitle>Personal info</CardTitle>
                                        <Field label="Name">
                                            <TextInput
                                                style={styles.input}
                                                value={form.name}
                                                onChangeText={(v) => setForm({ ...form, name: v })}
                                                placeholder="How should we address you"
                                                placeholderTextColor="#5a5f6a"
                                                autoCapitalize="words"
                                            />
                                        </Field>

                                        <Field label="Email">
                                            <TextInput
                                                style={styles.input}
                                                value={form.email}
                                                onChangeText={(v) => setForm({ ...form, email: v })}
                                                placeholder="email@example.com"
                                                placeholderTextColor="#5a5f6a"
                                                keyboardType="email-address"
                                                autoCapitalize="none"
                                                autoCorrect={false}
                                            />
                                        </Field>

                                        <Field label="About">
                                            <TextInput
                                                style={[styles.input, styles.textArea]}
                                                value={form.description}
                                                onChangeText={(v) => setForm({ ...form, description: v })}
                                                placeholder="A few words about your interests and experience"
                                                placeholderTextColor="#5a5f6a"
                                                multiline
                                                numberOfLines={4}
                                            />
                                        </Field>
                                    </Card>
                                </>
                            )}

                            {activeTab === "security" && (
                                <>
                                    <Card>
                                        <CardTitle>Change password</CardTitle>
                                        <Field label="Current password">
                                            <PasswordInput
                                                value={oldPassword}
                                                onChangeText={setOldPassword}
                                                placeholder="Enter current password"
                                                visible={showOld}
                                                onToggle={() => setShowOld((v) => !v)}
                                            />
                                        </Field>

                                        <Field label="New password">
                                            <PasswordInput
                                                value={newPassword}
                                                onChangeText={setNewPassword}
                                                placeholder="At least 8 characters"
                                                visible={showNew}
                                                onToggle={() => setShowNew((v) => !v)}
                                            />
                                        </Field>

                                        <Field label="Confirm new password">
                                            <PasswordInput
                                                value={confirmPassword}
                                                onChangeText={setConfirmPassword}
                                                placeholder="Repeat password"
                                                visible={showNew}
                                                onToggle={() => setShowNew((v) => !v)}
                                            />
                                        </Field>

                                        {passwordError ? (
                                            <View style={styles.errorBox}>
                                                <Ionicons name="alert-circle" size={16} color="#ef4444" />
                                                <Text style={styles.errorText}>{passwordError}</Text>
                                            </View>
                                        ) : null}

                                        <TouchableOpacity
                                            style={[styles.primaryButton, changingPassword && styles.buttonDisabled]}
                                            onPress={handleChangePassword}
                                            activeOpacity={0.8}
                                            disabled={changingPassword}
                                        >
                                            {changingPassword ? (
                                                <ActivityIndicator size="small" color="#fff" />
                                            ) : (
                                                <Text style={styles.primaryButtonText}>Update password</Text>
                                            )}
                                        </TouchableOpacity>
                                    </Card>

                                    <Card>
                                        <CardTitle>Privacy & protection</CardTitle>
                                        <ToggleRow
                                            label="Private profile"
                                            description="Only approved users can see your profile"
                                            value={form.is_private}
                                            onValueChange={(v) => setForm({ ...form, is_private: v })}
                                        />

                                        <ToggleRow
                                            label="Two-factor authentication"
                                            description="Extra protection when signing in"
                                            value={form.two_factor_enabled}
                                            onValueChange={handleToggle2FA}
                                            loading={toggling2FA}
                                            last
                                        />
                                        <Text style={styles.helpText}>
                                            2FA changes apply immediately. Other settings are applied on Save.
                                        </Text>
                                    </Card>
                                </>
                            )}

                            {activeTab === "sessions" && (
                                <Card>
                                    <CardTitle>Active sessions</CardTitle>

                                    {sessionsLoading ? (
                                        <View style={styles.emptyBox}>
                                            <ActivityIndicator size="small" color="#3b82f6" />
                                            <Text style={styles.emptyText}>Loading sessions…</Text>
                                        </View>
                                    ) : sessionsError ? (
                                        <View style={styles.errorBox}>
                                            <Ionicons name="alert-circle" size={16} color="#ef4444" />
                                            <Text style={styles.errorText}>{sessionsError}</Text>
                                            <TouchableOpacity onPress={loadSessions}>
                                                <Text style={styles.retryText}>Retry</Text>
                                            </TouchableOpacity>
                                        </View>
                                    ) : sessions.length === 0 ? (
                                        <View style={styles.emptyBox}>
                                            <Ionicons name="desktop-outline" size={28} color="#374151" />
                                            <Text style={styles.emptyText}>No active sessions</Text>
                                            <Text style={styles.emptyHint}>
                                                Devices you sign in from will appear here.
                                            </Text>
                                        </View>
                                    ) : (
                                        [...sessions].reverse().map((session) => (
                                            <View key={session.id} style={styles.sessionCard}>
                                                <View style={styles.sessionInfo}>
                                                    <View style={styles.sessionDeviceRow}>
                                                        <Ionicons name="phone-portrait-outline" size={14} color="#9ca3af" />
                                                        <Text style={styles.sessionDevice}>{session.device}</Text>
                                                    </View>
                                                    <Text style={styles.sessionMeta}>{session.locale}</Text>
                                                    <Text style={styles.sessionTime}>
                                                        {new Date(session.time).toLocaleString()}
                                                    </Text>
                                                </View>
                                                <TouchableOpacity
                                                    style={[
                                                        styles.dangerButton,
                                                        disablingSessionId === session.id && styles.buttonDisabled,
                                                    ]}
                                                    onPress={() => handleDisableSession(session.id)}
                                                    disabled={disablingSessionId === session.id}
                                                    activeOpacity={0.8}
                                                    accessibilityRole="button"
                                                    accessibilityLabel={`Revoke session ${session.device}`}
                                                >
                                                    {disablingSessionId === session.id ? (
                                                        <ActivityIndicator size="small" color="#ef4444" />
                                                    ) : (
                                                        <Text style={styles.dangerButtonText}>Revoke</Text>
                                                    )}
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
                                disabled={saving}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.button, styles.primaryButton, styles.footerPrimary, saving && styles.buttonDisabled]}
                                onPress={handleSave}
                                activeOpacity={0.8}
                                disabled={saving}
                            >
                                {saving ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Text style={styles.primaryButtonText}>Save changes</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}
                </Animated.View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

/* ---------- Helper components ---------- */

function Card({ children }: { children: React.ReactNode }) {
    return <View style={styles.card}>{children}</View>;
}

function CardTitle({ children }: { children: React.ReactNode }) {
    return <Text style={styles.cardTitle}>{children}</Text>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            {children}
        </View>
    );
}

function PasswordInput({
    value,
    onChangeText,
    placeholder,
    visible,
    onToggle,
}: {
    value: string;
    onChangeText: (v: string) => void;
    placeholder: string;
    visible: boolean;
    onToggle: () => void;
}) {
    return (
        <View style={styles.passwordWrap}>
            <TextInput
                style={[styles.input, styles.passwordInput]}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#5a5f6a"
                secureTextEntry={!visible}
                autoCapitalize="none"
                autoCorrect={false}
            />
            <TouchableOpacity
                style={styles.eyeButton}
                onPress={onToggle}
                accessibilityRole="button"
                accessibilityLabel={visible ? "Hide password" : "Show password"}
            >
                <Ionicons name={visible ? "eye-off-outline" : "eye-outline"} size={18} color="#6b7280" />
            </TouchableOpacity>
        </View>
    );
}

function ToggleRow({
    label,
    description,
    value,
    onValueChange,
    last,
    loading,
}: {
    label: string;
    description?: string;
    value: boolean;
    onValueChange: (v: boolean) => void;
    last?: boolean;
    loading?: boolean;
}) {
    return (
        <View style={[styles.toggleRow, last && styles.toggleRowLast]}>
            <View style={styles.toggleTextWrap}>
                <Text style={styles.toggleLabel}>{label}</Text>
                {description ? <Text style={styles.toggleDescription}>{description}</Text> : null}
            </View>
            {loading ? (
                <ActivityIndicator size="small" color="#3b82f6" />
            ) : (
                <Switch
                    value={value}
                    onValueChange={onValueChange}
                    trackColor={{ false: "#2a2e38", true: "#3b82f6" }}
                    thumbColor="#fff"
                />
            )}
        </View>
    );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0, 0, 0, 0.78)" },
    keyboardWrap: { flex: 1, justifyContent: "flex-end" },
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
    headerTextWrap: { flex: 1 },
    headerTitle: { color: "#fff", fontSize: 22, fontWeight: "700", letterSpacing: 0.2 },
    headerSubtitle: { color: "#6b7280", fontSize: 13, marginTop: 4 },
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
    tabIcon: { marginTop: -1 },
    tabText: { color: "#6b7280", fontSize: 13, fontWeight: "600", letterSpacing: 0.2 },
    tabTextActive: { color: "#fff" },
    tabIndicator: {
        position: "absolute",
        bottom: -1,
        left: 16,
        right: 16,
        height: 2,
        borderRadius: 2,
        backgroundColor: "#3b82f6",
    },

    contentWrap: { flex: 1 },
    content: { flex: 1 },
    contentContainer: { padding: 20, paddingBottom: 40, gap: 14 },

    card: {
        backgroundColor: "#131720",
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#1e222b",
        padding: 20,
    },
    cardTitle: { color: "#fff", fontSize: 15, fontWeight: "700", marginBottom: 16, letterSpacing: 0.2 },

    field: { marginBottom: 14 },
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
    textArea: { minHeight: 88, textAlignVertical: "top", paddingTop: 12 },
    helpText: { color: "#6b7280", fontSize: 12, lineHeight: 17 },

    passwordWrap: { position: "relative" },
    passwordInput: { paddingRight: 44 },
    eyeButton: {
        position: "absolute",
        right: 8,
        top: 0,
        bottom: 0,
        width: 36,
        alignItems: "center",
        justifyContent: "center",
    },

    toggleRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: "#1a1e26",
    },
    toggleRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
    toggleTextWrap: { flex: 1, paddingRight: 16 },
    toggleLabel: { color: "#e5e7eb", fontSize: 14, fontWeight: "600" },
    toggleDescription: { color: "#6b7280", fontSize: 12, marginTop: 4, lineHeight: 16 },

    primaryButton: {
        backgroundColor: "#3b82f6",
        borderRadius: 10,
        paddingVertical: 13,
        alignItems: "center",
        marginTop: 20,
        minHeight: 46,
        justifyContent: "center",
    },
    primaryButtonText: { color: "#fff", fontSize: 14, fontWeight: "700", letterSpacing: 0.3 },
    cancelButton: { backgroundColor: "#151820", borderWidth: 1, borderColor: "#222732" },
    cancelButtonText: { color: "#9ca3af", fontSize: 14, fontWeight: "600" },
    button: {
        flex: 1,
        borderRadius: 10,
        paddingVertical: 13,
        alignItems: "center",
        justifyContent: "center",
        minHeight: 46,
    },
    footerPrimary: { marginTop: 0 },
    buttonDisabled: { opacity: 0.5 },
    footer: {
        flexDirection: "row",
        padding: 20,
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: "#1a1e26",
        backgroundColor: "#0d1015",
    },

    errorBox: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: "#1c1013",
        borderWidth: 1,
        borderColor: "#3f1d21",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginTop: 4,
    },
    errorText: { color: "#ef4444", fontSize: 13, fontWeight: "500", flex: 1 },
    retryText: { color: "#3b82f6", fontSize: 13, fontWeight: "700" },

    emptyBox: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 40,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#1a1e26",
        borderStyle: "dashed",
        gap: 10,
        paddingHorizontal: 20,
    },
    emptyText: { color: "#9ca3af", fontSize: 14, fontWeight: "600" },
    emptyHint: { color: "#6b7280", fontSize: 12, textAlign: "center", lineHeight: 17 },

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
    sessionInfo: { flex: 1, paddingRight: 12 },
    sessionDeviceRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
    sessionDevice: { color: "#fff", fontSize: 14, fontWeight: "700" },
    sessionMeta: { color: "#6b7280", fontSize: 12, marginTop: 2 },
    sessionTime: { color: "#4ecdc4", fontSize: 13, fontWeight: "700", marginTop: 4 },
    dangerButton: {
        backgroundColor: "#1c1013",
        borderRadius: 8,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderWidth: 1,
        borderColor: "#3f1d21",
        minHeight: 36,
        minWidth: 88,
        alignItems: "center",
        justifyContent: "center",
    },
    dangerButtonText: { color: "#ef4444", fontSize: 12, fontWeight: "700", letterSpacing: 0.3 },

    avatarSection: { alignItems: "center", paddingVertical: 8 },
    avatarWrapper: {
        width: 110,
        height: 110,
        marginBottom: 14,
        position: "relative",
    },
    avatarCircle: {
        width: "100%",
        height: "100%",
        borderRadius: 55,
        backgroundColor: "#14181f",
        borderWidth: 2,
        borderColor: "rgba(59, 130, 246, 0.35)",
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
    },
    avatarImage: { width: "100%", height: "100%", resizeMode: "cover" },
    avatarPlaceholder: {
        width: "100%",
        height: "100%",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        gap: 4,
    },
    avatarPlaceholderText: { color: "#6b7280", fontSize: 12 },
    cameraBadge: {
        position: "absolute",
        right: -2,
        bottom: -2,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#3b82f6",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 2,
        borderColor: "#0a0c10",
    },
    avatarActions: {
        flexDirection: "row",
        gap: 10,
        marginBottom: 10,
        flexWrap: "wrap",
        justifyContent: "center",
    },
    secondaryButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#151820",
        borderWidth: 1,
        borderColor: "#222732",
        borderRadius: 8,
        paddingVertical: 9,
        paddingHorizontal: 14,
        minHeight: 40,
    },
    secondaryButtonText: { color: "#e5e7eb", fontSize: 13, fontWeight: "600" },

    riskValueRow: { flexDirection: "row", alignItems: "baseline", gap: 4, marginTop: 12, marginBottom: 8 },
    riskValue: { color: "#fff", fontSize: 28, fontWeight: "800" },
    riskValueOf: { color: "#6b7280", fontSize: 13, fontWeight: "600" },
    riskBar: { flexDirection: "row", gap: 6, marginBottom: 8 },
    riskSegment: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        backgroundColor: "#0f1218",
        borderWidth: 1,
        borderColor: "#222732",
        alignItems: "center",
    },
    riskSegmentActive: { backgroundColor: "rgba(59, 130, 246, 0.15)", borderColor: "#3b82f6" },
    riskSegmentText: { color: "#9ca3af", fontSize: 11, fontWeight: "700", textAlign: "center" },
    riskSegmentTextActive: { color: "#3b82f6" },
    riskHint: { color: "#6b7280", fontSize: 12, marginBottom: 12, lineHeight: 17 },
    riskSliderRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16 },
    stepButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#151820",
        borderWidth: 1,
        borderColor: "#222732",
        alignItems: "center",
        justifyContent: "center",
    },
    stepValue: { color: "#fff", fontSize: 16, fontWeight: "700", minWidth: 40, textAlign: "center" },
});
