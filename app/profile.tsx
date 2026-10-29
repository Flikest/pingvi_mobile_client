import { deleteSession, getMeProfile, getUserSessions, updatePassword, updateUser } from "@/api/sso";
import { Header } from "@/components/ui/header/header";
import { EditProfileModal } from "@/components/ui/modals/EditProfile";
import { UserInfo } from "@/components/ui/userInfo/userInfo";
import { UserSessions, type SessionWithStatus } from "@/components/ui/userSession/userSession";
import { UserProfile } from "@/dto/dto";
import { Session, UpdatePasswordRequest, UpdateUserRequest } from "@/dto/sso";
import { useUserPresence } from "@/store/useUserPresence";
import { useEffect, useState } from "react";
import { ScrollView } from "react-native";

function ProfileScreen() {
    const [modalVisible, setModalVisible] = useState(false);

    const [sessions, setSessions] = useState<Session[]>([])
    const [user, setUser] = useState<UserProfile>()

    const userPresence = useUserPresence();

    useEffect(() => {
        (async () => {
            const sessionResponse: Session[] = await getUserSessions()
            setSessions(sessionResponse)

            const userResponse: UserProfile = await getMeProfile();
            setUser(userResponse);
        })()
    }, [])

    const currentUserID = user?.id ?? "";

    const handleSave = async (data: UserProfile) => {
        try {
            console.log("handleSave called with data:", data);
            console.log("currentUserID:", currentUserID);

            const result = await updateUser({
                id: currentUserID,
                name: data.name || user?.name || "",
                avatar: data.avatar || user?.avatar || [],
                email: data.email || user?.email,
                description: data.description ?? user?.description ?? "",
                risk_profile: data.risk_profile ?? user?.risk_profile,
                is_private: data.is_private ?? user?.is_private ?? false,
            } as UpdateUserRequest);

            setUser(result);
            console.log("Profile updated:", result);
            alert("Профиль успешно обновлён.");
        } catch (error) {
            console.error("Failed to update profile:", error);
            alert("Не удалось обновить профиль: " + (error as Error).message);
        } finally {
            setModalVisible(false);
        }
    };

    const handleChangePassword = async (oldPassword: string, newPassword: string) => {
        try {
            await updatePassword({
                user_id: currentUserID,
                old_password: oldPassword,
                new_password: newPassword,
            } as UpdatePasswordRequest);
            alert("Пароль успешно изменён.");
        } catch (error) {
            console.error("Failed to change password:", error);
            alert("Не удалось изменить пароль.");
        }
    };

    const handleDisableSession = async (sessionId: string) => {
        try {
            await deleteSession(sessionId);
            setSessions(prev => prev.filter(s => s.id !== sessionId));
            console.log(`Session ${sessionId} deleted`);
        } catch (error) {
            console.error("Failed to delete session:", error);
            alert("Не удалось завершить сессию.");
        }
    };

    const formattedSessions: SessionWithStatus[] = sessions.map((s) => {
        const presence = userPresence.getPresence(s.id) ?? userPresence.getPresence(currentUserID);
        const isCurrentUser = s.id === currentUserID;
        return {
            id: s.id,
            user_id: s.user_id,
            user_device: s.user_device,
            session_token: s.session_token,
            created_at: s.created_at,
            locale: s.locale,
            locale_img_url: s.locale_img_url,
            status: presence ?? null,
            isCurrentUser,
        };
    });

    if (!user) {
        return null;
    }

    return (
        <ScrollView
            style={{ backgroundColor: "#0a0c10" }}
            showsVerticalScrollIndicator={false}
        >
            <Header />
            <ScrollView
                style={{ marginTop: 0 }}
                showsVerticalScrollIndicator={false}
            >
                <UserInfo user={{
                    id: user?.id as string,
                    name: user?.name as string,
                    is_my: user?.is_my as boolean,
                    avatar: (user?.avatar ?? []) as string[],
                    email: user?.email as string,
                    description: user?.description as string ,
                    risk_profile: user.risk_profile,
                    two_factor_enabled: user?.two_factor_enabled as boolean,
                    is_private: user?.is_private as boolean,
                    created_at: user?.created_at as string,
                    updated_at: user?.updated_at as string,
                }} onEdit={() => setModalVisible(true)} />
                <UserSessions
                    session={formattedSessions.reverse()}
                    currentUserID={currentUserID}
                />
            </ScrollView>

            <EditProfileModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                user={user as UserProfile}
                onSave={handleSave}
                onChangePassword={handleChangePassword}
                onDisableSession={handleDisableSession}
                sessions={sessions.map((s, i) => ({
                    id: String(i),
                    device: s.user_device,
                    locale: s.locale,
                    time: s.created_at,
                }))}
            />
        </ScrollView>
    );
}

export default ProfileScreen;
