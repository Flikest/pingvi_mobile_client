import Svg, { Circle, Path, Polyline, Rect, Text } from "react-native-svg";

export const InvestBack = () => (
    <Svg width="100" height="100" viewBox="0 0 100 100" fill="none" >
        <Rect x="20" y="35" width="60" height="40" rx="5" fill="#8B4513"/>
    
        <Path d="M20 35 L50 20 L80 35" fill="#A0522D"/>
  
        <Path d="M45 20 Q50 15, 55 20" stroke="#5D3A1A" stroke-width="2" fill="none"/>
        
        <Circle cx="35" cy="42" r="3" fill="#FFD700"/>
        <Circle cx="65" cy="42" r="3" fill="#FFD700"/>

        <Polyline points="30,60 40,52 50,55 60,45 70,48" stroke="#4CAF50" stroke-width="2" fill="none"/>
        
        <Circle cx="75" cy="70" r="5" fill="#FFD700"/>
        <Text x="75" y="73" font-size="4" fill="#8B4513" text-anchor="middle">$</Text>
    </Svg>
)
