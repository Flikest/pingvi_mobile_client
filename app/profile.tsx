// ProfileScreen.tsx
import { AppAlertProvider, useAppAlert } from '@/alert/Alert';
import { deleteSession, getMeProfile, getUserSessions, updatePassword, updateUser } from '@/api/sso';
import { Header } from '@/components/ui/header/header';
import { EditProfileModal } from '@/components/ui/modals/EditProfile';
import { UserInfo } from '@/components/ui/userInfo/userInfo';
import { UserSessions, type SessionWithStatus } from '@/components/ui/userSession/userSession';
import { UserProfile } from '@/dto/dto';
import { Session, UpdatePasswordRequest, UpdateUserRequest } from '@/dto/sso';
import { useUserPresence } from '@/store/useUserPresence';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

function ProfileScreenInner() {
  const appAlert = useAppAlert();

  const [modalVisible, setModalVisible] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [user, setUser] = useState<UserProfile>();

  const userPresence = useUserPresence();

  useEffect(() => {
    (async () => {
      const sessionResponse: Session[] = await getUserSessions();
      setSessions(sessionResponse);

      const userResponse: UserProfile = await getMeProfile();
      setUser(userResponse);
    })();
  }, []);

  const currentUserID = user?.id ?? '';

  const handleSave = async (data: UserProfile) => {
    try {
      const result = await updateUser({
        id: currentUserID,
        name: data.name || user?.name || '',
        avatar: data.avatar || user?.avatar || [],
        email: data.email || user?.email,
        description: data.description ?? user?.description ?? '',
        risk_profile: data.risk_profile ?? user?.risk_profile,
        is_private: data.is_private ?? user?.is_private ?? false,
      } as UpdateUserRequest);

      setUser(result);
      appAlert.show({
        type: 'success',
        title: 'Profile updated',
        message: 'Your changes have been saved.',
      });
    } catch (error) {
      console.error('Failed to update profile:', error);
      appAlert.show({
        type: 'error',
        title: 'Could not update profile',
        message: (error as Error).message,
      });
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
      appAlert.show({
        type: 'success',
        title: 'Password changed',
        message: 'Use your new password next time you sign in.',
      });
    } catch (error) {
      console.error('Failed to change password:', error);
      appAlert.show({
        type: 'error',
        title: 'Could not change password',
        message: 'Please try again.',
      });
    }
  };

  const handleDisableSession = async (sessionId: string) => {
    try {
      await deleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (error) {
      console.error('Failed to delete session:', error);
      appAlert.show({
        type: 'error',
        title: 'Could not revoke session',
        message: 'Please try again.',
      });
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

  if (!user) return null;

  return (
    <ScrollView style={{ backgroundColor: '#0a0c10' }} showsVerticalScrollIndicator={false}>
      <Header />
      <UserInfo user={user} onEdit={() => setModalVisible(true)} />
      <UserSessions session={formattedSessions.reverse()} currentUserID={currentUserID} />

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

function ProfileScreen() {
  return (
    <AppAlertProvider>
      <ProfileScreenInner />
    </AppAlertProvider>
  );
}

export default ProfileScreen;
