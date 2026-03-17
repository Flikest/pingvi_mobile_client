import { Header } from "@/components/ui/header/header";
import { YourAssets } from "@/components/ui/yourAssets/yourAssets";
import { useFonts } from "expo-font";
import { View } from "react-native";

const App = () => {
  const [fontLoaded] = useFonts({
        "MyCustomFont": require("@/assets/fonts/Eitai.otf") 
    })

  return (
      <View>
        <Header/>
        <YourAssets/>
      </View>
  )
}

export default App;
