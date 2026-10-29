import { createChannel } from "@/api/channels";
import { GetStartMyChats } from "@/api/chats";
import { createGroup } from "@/api/groups";
import { ActionModal, modalType } from "@/components/ui/modals/ActionModal";
import { Channel, CreateChannelRequest } from "@/dto/channels";
import { CreateGroup, Group } from "@/dto/group";
import '@/polyfills';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFonts } from "expo-font";
import { linkTo } from "expo-router/build/global-state/routing";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-get-random-values';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import SystemNavigationBar from 'react-native-system-navigation-bar';
import { ChatView } from "../components/ui/chatView/ChatView";
import { CommunitiesList } from "../components/ui/communities/communities";
import { WebSocketMessengerProvider } from "@/context/WebSocketMessengerContext";
import { Header } from "../components/ui/header/header";
import { Home } from "../components/ui/home/home";
import { InflationMap } from "../components/ui/inflationMap/inflationMap";
import { RecomendedAssets } from "../components/ui/recomendedAssets/recomendedAssets";
import { StartСommunitiesData } from "../dto/chats";
import { useStartMyChatsStore, getChatId } from "../store/useStartMyChatsStore";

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

const App = () => {
  const [fontsLoaded, fontError] = useFonts({
    "MyCustomFont": require("@/assets/fonts/Eitai.otf") 
  });

  const { chats, loading, setChats, setLoading, setError, updateChat } = useStartMyChatsStore();
  const [currentChatId, setCurrentChatId] = useState<string>("main");
  const [currentChatData, setCurrentChatData] = useState<StartСommunitiesData | null>(null);

  const [showActionModal, setShowActionModal] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'android') {
      // Библиотека может отклонить промис с "current activity is null", если
      // нативный Activity ещё не готов — гасим отклонение, чтобы не было
      // необёрнутого unhandled promise rejection.
      SystemNavigationBar.stickyImmersive().catch(() => {});
    }
  }, [])

  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  const fetchChats = async () => {
    try {
      setLoading(true);
      const communities = await GetStartMyChats();
      if (communities === null) {
        setChats([])
      } else {
        setChats(communities);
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
      setLoading(false);
    }
  };

  const createChannelCommunity = (body: CreateChannelRequest): Promise<Channel> => {
    return createChannel(body)
  }

  const createGroupCommunity = (body: CreateGroup): Promise<Group> => {
    return createGroup(body)
  }
  const handleCommunityClick = (community: StartСommunitiesData) => {
    // Сбрасываем счетчик непрочитанных при открытии чата
    updateChat(getChatId(community), { unread_messages: 0 });
    setCurrentChatData(community);
    setCurrentChatId(community.communities.id);
  };

  const handleBack = () => {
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
                  communities={chats} 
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
