import { ChatView } from "@/components/ui/chatView/chatView";
import { СommunitiesList } from "@/components/ui/communities/communities";
import { mockCommunitiesData } from "@/components/ui/communities/mockData";
import { Header } from "@/components/ui/header/header";
import { Home } from "@/components/ui/home/home";
import { InflationMap } from "@/components/ui/inflationMap/inflationMap";
import { RecomendedAssets } from "@/components/ui/recomendedAssets/recomendedAssets";
import { StartСommunitiesData } from "@/dto/messenger";
import { useFonts } from "expo-font";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";

SplashScreen.preventAutoHideAsync();

export enum TapBarType {
    HOME,
    RECOMENDED_ASSETS,
    COUNTRY_INFO
};

export const TapBarTypeConfig: Record<TapBarType, {chapter: () => React.ReactNode}> = {
    [TapBarType.HOME]: {chapter: Home},
    [TapBarType.RECOMENDED_ASSETS]: { chapter: RecomendedAssets },
    [TapBarType.COUNTRY_INFO]: { chapter: InflationMap },
};

const App = () => {
  const [fontsLoaded, fontError] = useFonts({
    "MyCustomFont": require("@/assets/fonts/Eitai.otf") 
  })

  const [communities, setСommunities] = useState<StartСommunitiesData[]>([]);
  const [loading, setLoading] = useState(true);
  const [chapter, setChapter] = useState(TapBarType.HOME); 
  const [currentChatId, setCurrentChatId] = useState<string>("main");


  useEffect(() => {
    fetchChats();
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      setTimeout(() => {
        SplashScreen.hideAsync();
      }, 3000)
    }
  }, [fontsLoaded, fontError]);

  const fetchChats = async () => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      setСommunities(mockCommunitiesData);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load chats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0a0c10', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: '#ffffff', fontFamily: 'MyCustomFont' }}>Loading chats...</Text>
      </View>
    );
  }

  if (!fontsLoaded && !fontError) {
    return null;
  }
  
  return (
  <View style={{ flex: 1, backgroundColor: "#0a0c10", position: "relative" }}>
    {currentChatId === "main" && <Header />}

    <View style={{ flex: 1 }}>
      {currentChatId !== "main" ? (
        <ChatView 
          
        />
      ) : (
        <СommunitiesList 
          communities={communities}
          onClick={(community: StartСommunitiesData) => {
            console.log('Selected community:', {
              type: community.type,
              id: community.communities.id,
              last_message: community.last_message
            });
          }}
        />
      )}
    </View>
  </View>
)

}


export default App;
