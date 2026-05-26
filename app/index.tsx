import { Header } from "@/components/ui/header/header";
import { Home } from "@/components/ui/home/home";
import { InflationMap } from "@/components/ui/inflationMap/inflationMap";
import { RecomendedAssets } from "@/components/ui/recomendedAssets/recomendedAssets";
import { TapBarInHomePage } from "@/components/ui/tabBars/tabBarInHomePage";
import { useFonts } from "expo-font";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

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

  useEffect(() => {
    if (fontsLoaded || fontError) {
      setTimeout(() => {
        SplashScreen.hideAsync();
      }, 3000)
    }
  }, [fontsLoaded, fontError]);

  const [chapter, setChapter] = useState(TapBarType.HOME)
  
  if (!fontsLoaded && !fontError) {
    return null;
  }

  
  
  return (
    <View style={{ flex: 1, backgroundColor: "#0a0c10", position: "relative" }}>
      <Header/>
      <ScrollView style={{ marginTop: 138, flex: 1 }}>
        {TapBarTypeConfig[chapter].chapter()}
      </ScrollView>
      <TapBarInHomePage setChapter={setChapter}/>
    </View>
  )
}

export default App;
