import { createChannel } from "@/api/channels";
import { GetStartMyChats, getCachedStartСommunitiesSnapshot, setCachedStartСommunitiesSnapshot } from "@/api/chats";
import { createGroup } from "@/api/groups";
import { ActionModal, modalType } from "@/components/ui/modals/ActionModal";
import { WebSocketMessengerProvider } from "@/context/WebSocketMessengerContext";
import { Channel, CreateChannelRequest } from "@/dto/channels";
import { CreateGroup, Group } from "@/dto/group";
import { useMessengerSubscription } from "@/hooks/useMessengerSubscription";
import '@/polyfills';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFonts } from "expo-font";
import { linkTo } from "expo-router/build/global-state/routing";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useState } from "react";
import { Platform, Text, View } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-get-random-values';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import SystemNavigationBar from 'react-native-system-navigation-bar';
import { ChatView } from "../components/ui/chatView/ChatView";
import { CommunitiesList } from "../components/ui/communities/communities";
import { Header } from "../components/ui/header/header";
import { Home } from "../components/ui/home/home";
import { InflationMap } from "../components/ui/inflationMap/inflationMap";
import { RecomendedAssets } from "../components/ui/recomendedAssets/recomendedAssets";
import { StartСommunitiesData } from "../dto/chats";
import { getChatId, useStartMyChatsStore } from "../store/useStartMyChatsStore";

SplashScreen.preventAutoHideAsync().catch(() => {});

export enum TapBarType {
    HOME,
    RECOMENDED_ASSETS,
    COUNTRY_INFO
}

export const TapBarTypeConfig: Record<TapBarType, {chapter: () => React.ReactNode}> = {
    [TapBarType.HOME]: {chapter: Home},
    [TapBarType.RECOMENDED_ASSETS]: { chapter: RecomendedAssets },
    [TapBarType.COUNTRY_INFO]: { chapter: InflationMap },
};

const GlobalMessengerSubscriber = () => {
  const applyIncomingMessage = useStartMyChatsStore((s) => s.applyIncomingMessage);

  useMessengerSubscription((_raw, parsed) => {
    if (!parsed) return;

    if (
      parsed.operation !== "send" &&
      parsed.operation !== "update" &&
      parsed.operation !== "delete"
    ) {
      return;
    }

    const msg = parsed.message;
    if (!msg) return;

    const channelId = (msg as { channel_id?: string }).channel_id ?? null;
    const topicId = msg.chat_id ?? null;
    if (!channelId && !topicId) return;

    // Ключ поиска в сторе: канал — по channel_id, группы/ЛС — по chat_id
    const searchKey = channelId ?? topicId!;

    if (parsed.operation === "delete") {
      applyIncomingMessage(searchKey, {
        last_message: null,
        sended_at: msg.created_at,
        incrementUnread: false,
        channelId,
        topicId: topicId ?? undefined,
        isSystem: msg.is_system,
        senderId: msg.sender_id,
        isMy: msg.is_my,
      });
      return;
    }

    if (!msg.message) return;

    applyIncomingMessage(searchKey, {
      last_message: msg.message,
      sended_at: msg.created_at,
      incrementUnread: !msg.is_my && !msg.is_system,
      channelId,
      topicId: topicId ?? undefined,
      isSystem: msg.is_system,
      senderId: msg.sender_id,
      isMy: msg.is_my,
    });
  });

  return null;
};

const App = () => {
  const [fontsLoaded, fontError] = useFonts({
    "MyCustomFont": require("@/assets/fonts/Eitai.otf")
  });

  const { chats, loading, setChats, setLoading, setError, updateChat, setActiveChatId } = useStartMyChatsStore();
  const [currentChatId, setCurrentChatId] = useState<string>("main");
  const [currentChatData, setCurrentChatData] = useState<StartСommunitiesData | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);

  const chatsMap = useMemo<Record<string, StartСommunitiesData>>(() => {
    return chats.reduce((acc, chat) => {
      acc[getChatId(chat)] = chat;
      return acc;
    }, {} as Record<string, StartСommunitiesData>);
  }, [chats]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      SystemNavigationBar.stickyImmersive().catch(() => {});
    }
  }, [])

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      try {
        const local = await getCachedStartСommunitiesSnapshot();

        if (local && isMounted) {
          setChats(local);
          console.log("✅ Кэш загружен, отображаем данные без запроса");
        }

        setLoading(true);
        try {
          const communities = await GetStartMyChats();
          if (communities === null) {
            setChats([]);
          } else {
            setChats(communities);
            if (isMounted) {
              setCachedStartСommunitiesSnapshot(communities);
            }
          }
        } catch (error) {
          console.error(error);

          const redirectTo = (error as { redirectTo?: string })?.redirectTo;
          if (redirectTo) {
            linkTo('/login');
            return;
          }

          setError(String(error));
        } finally {
          if (isMounted) {
            setLoading(false);
          }
        }
      } finally {
        if (isMounted) {
          console.log("🚀 init done");
        }
      }
    }

    init();

    return () => {
      isMounted = false;
    };
  }, []);

  const createChannelCommunity = (body: CreateChannelRequest): Promise<Channel> => {
    return createChannel(body)
  }

  const createGroupCommunity = (body: CreateGroup): Promise<Group> => {
    return createGroup(body)
  }

  const handleCommunityClick = (community: StartСommunitiesData) => {
    const id = getChatId(community);
    updateChat(id, { unread_messages: 0 });
    setActiveChatId(id);
    setCurrentChatData(community);
    setCurrentChatId(community.communities.id);
  };

  const handleBack = () => {
    setActiveChatId(null);
    setCurrentChatId("main");
    setCurrentChatData(null);
  };

  if (!fontsLoaded && !fontError) {
    return null;
  }

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0a0c10', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: '#ffffff', fontFamily: 'MyCustomFont' }}>Loading chats...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaProvider>
      <WebSocketMessengerProvider>
        <GlobalMessengerSubscriber />
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0a0c10' }}>
          <View style={{ flex: 1, backgroundColor: '#0a0c10' }}>

            {currentChatId === "main" && <Header/>}

            <View style={{ flex: 1 }}>
              {currentChatId !== "main" && currentChatData ? (
                <ChatView
                  type={currentChatData.type}
                  community={currentChatData.communities}
                  onBack={handleBack}
                />
              ) : (
                <CommunitiesList
                  communities={chatsMap}
                  onClick={handleCommunityClick}
                  createChannel={createChannelCommunity}
                  createGroup={createGroupCommunity}
                />
              )}
              <ActionModal type={modalType.high} icon={<FontAwesome name="linux" size={24} color="black" />} message={"You got kicked out of the wankers channel"} visible={showActionModal} onClose={() => setShowActionModal(false)} onOk={() => setShowActionModal(false)}/>
            </View>
          </View>
        </GestureHandlerRootView>
      </WebSocketMessengerProvider>

    </SafeAreaProvider>
  );
};

export default App;
