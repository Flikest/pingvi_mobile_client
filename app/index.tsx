import { Header } from "@/components/ui/header/header";
import { InflationMap } from "@/components/ui/inflationMap/inflationMap";
import { RecomendedAssets } from "@/components/ui/recomendedAssets/recomendedAssets";
import { RecomendedAsset } from "@/dto/dto";
import { useFonts } from "expo-font";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from "react";
import { ScrollView } from "react-native";


SplashScreen.preventAutoHideAsync();

//TODO: заменить на вызов к api
const recomendedAssetsResponse: RecomendedAsset[] = [
  {
    asset: {
      name: "hamster combat bombat huembatewrqwerqewreqwreqwrqewrqwer",
      logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
      price_now: 2001.935,
      api_url: "апи байбита например"
    },
    forecast: 58
  },
  {
    asset: {
      name: "btc",
      logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
      price_now: 2001.935,
      api_url: "апи байбита например"
    },
    forecast: 58
  },
  {
    asset: {
      name: "btc",
      logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
      price_now: 2001.935,
      api_url: "апи байбита например"
    },
    forecast: -58
  },
  {
    asset: {
      name: "btc",
      logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
      price_now: 2001.935,
      api_url: "апи байбита например"
    },
    forecast: 58
  },
]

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

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
      <ScrollView style={{backgroundColor: "#0a0c10"}}>
        <Header/>
        <InflationMap />
        <RecomendedAssets data={recomendedAssetsResponse}/>
      </ScrollView>
  )
}

export default App;
