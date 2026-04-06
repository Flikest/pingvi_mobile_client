import { LoginForm } from "@/components/ui/forms/login";
import { useVideoPlayer, VideoView } from "expo-video";
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";


const BackgroundVideo = (props: { children?: ReactNode }) => {
  const player = useVideoPlayer(require("../assets/videos/login_video.mp4"), player => {
    player.loop = true;
    player.muted = false;
    player.play();
  });

  return (
    <View style={styles.container}>
      <VideoView
        player={player}
        style={styles.backgroundVideo}
        contentFit="cover"
        nativeControls={false}
      />
      {props.children}
    </View>
  );
};

export default function LogIn(){
    return(
        <BackgroundVideo>
            <LoginForm/>
        </BackgroundVideo>
    )   
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundVideo: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
});
