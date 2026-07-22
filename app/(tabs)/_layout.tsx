import { Stack } from "expo-router";

export default function RootLayout() {
    return (
      <Stack>
        <Stack.Screen name="investment-bag" options={{
          headerShown: false,
          animation: "slide_from_right",
          autoHideHomeIndicator: true, 
        }}/>
        <Stack.Screen name="coin-page" options={{
            headerShown: false,
            animation: 'slide_from_right',
            autoHideHomeIndicator: true, 
        }}/>
        <Stack.Screen name="user-profile" options={{
          headerShown: false,
          animation: "default",
          autoHideHomeIndicator: true, 
        }}/>
        <Stack.Screen name="register" options={{
          headerShown: false,
          animation: "fade",
          autoHideHomeIndicator: true, 
        }}/>
        <Stack.Screen name="login" options={{
          headerShown: false,
          animation: "fade",
          autoHideHomeIndicator: true, 
        }}/>
        <Stack.Screen name="quiz-page" options={{
          headerShown: false,
          animation: "fade",
          autoHideHomeIndicator: true, 
        }}/>
        <Stack.Screen name="messenger" options={{
          headerShown: false,
          animation: "fade",
          autoHideHomeIndicator: true, 
        }}/>
        <Stack.Screen name="settings" options={{
          headerShown: false,
          animation: "fade",
          autoHideHomeIndicator: true, 
        }}/>
    </Stack>
  );
}
