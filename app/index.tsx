import { Header } from "@/components/ui/header/header";
import { RecomendedAssets } from "@/components/ui/recomendedAssets/recomendedAssets";
import { RecomendedAsset } from "@/dto/dto";
import { useFonts } from "expo-font";
import { useState } from "react";
import { ScrollView } from "react-native";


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
  const [fontLoaded] = useFonts({
    "MyCustomFont": require("@/assets/fonts/Eitai.otf") 
  })

  const [loaded, setLoaded] = useState(true)

  return (
      <ScrollView style={{backgroundColor: "#0a0c10"}}>
        <Header/>

        <RecomendedAssets data={recomendedAssetsResponse}/>
      </ScrollView>
  )
}

export default App;
