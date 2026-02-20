import { RegisterForm } from "@/components/ui/forms/register";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { ReactNode } from 'react';
import { StyleSheet, View } from "react-native";

const BackgroundVideo = (props: { children?: ReactNode }) => {
  const player = useVideoPlayer(require("../assets/videos/register_video.mp4"), player => {
    player.loop = true;
    player.muted = true;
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



export default function Register() {
    return(
        <BackgroundVideo>
            <RegisterForm/>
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
