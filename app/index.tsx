import { ActionModal, modalType } from "@/components/ui/modals/ActionModal";
import '@/polyfills';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFonts } from "expo-font";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from "react";
import { Alert, Platform, Text, View } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-get-random-values';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import SystemNavigationBar from 'react-native-system-navigation-bar';
import { ChatView } from "../components/ui/chatView/ChatView";
import { CommunitiesList } from "../components/ui/communities/communities";
import { mockCommunitiesData } from "../components/ui/communities/mockData";
import { Header } from "../components/ui/header/header";
import { Home } from "../components/ui/home/home";
import { InflationMap } from "../components/ui/inflationMap/inflationMap";
import { RecomendedAssets } from "../components/ui/recomendedAssets/recomendedAssets";
import { StartСommunitiesData } from "../dto/chats";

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

  const [communities, setCommunities] = useState<StartСommunitiesData[]>([]);
  const [loading, setLoading] = useState(true);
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
      await new Promise(resolve => setTimeout(resolve, 1000));
      setCommunities(mockCommunitiesData);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load chats');
    } finally {
      setLoading(false);
    }
  };

  const handleCommunityClick = (community: StartСommunitiesData) => {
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
                communities={communities} 
                onClick={handleCommunityClick} 
              />
            )}
            <ActionModal type={modalType.high} icon={<FontAwesome name="linux" size={24} color="black" />} message={"You got kicked out of the wankers channel"} visible={showActionModal} onClose={() => setShowActionModal(false)} onOk={() => setShowActionModal(false)}/>
          </View>
        </View>
      </GestureHandlerRootView>

    </SafeAreaProvider>
  );
};

export default App;
