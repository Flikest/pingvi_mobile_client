import { useState } from "react";
import { View } from "react-native";
import Svg, { G, Path } from "react-native-svg";

export enum Сursor {
    magic="magic",
    eraser="eraser",
    crosshair="crosshair"
}

export function Cursors() {
    const [cursor, setCursor] = useState(Сursor.crosshair)
    const [selectedCursor, setSelectedCursor] = useState(Сursor.crosshair)

    function SelectCursor () {
        return (
            <View>
                <Svg onPress={() => {setCursor(Сursor.crosshair); setSelectedCursor(Сursor.crosshair)}} viewBox="0 0 28 28" width="28" height="28"><G fill="#DBDBDB"><Path d="M18 15h8v-1h-8z" fill="#DBDBDB"></Path><Path d="M14 18v8h1v-8zM14 3v8h1v-8zM3 15h8v-1h-8z" fill="#DBDBDB"></Path></G></Svg>
                <Svg onPress={() => {setCursor(Сursor.magic); setSelectedCursor(Сursor.magic)}} viewBox="0 0 28 28" width="28" height="28"><Path fill="#BBD9FB" d="M19.18 8.06 5.24 21.76a2.38 2.38 0 1 0 3.63 3.05L19.95 8.7l-.77-.64Z"></Path><Path fill="#FFB74D" d="M23.25 2.55a1 1 0 0 1 1.42 1.18l-.72 2.3a1 1 0 0 0 .25 1l1.7 1.69a1 1 0 0 1-.68 1.71l-2.4.03a1 1 0 0 0-.89.55l-1.07 2.15a1 1 0 0 1-1.84-.13l-.77-2.28a1 1 0 0 0-.8-.67l-2.37-.36a1 1 0 0 1-.45-1.79l1.93-1.43a1 1 0 0 0 .4-.96l-.4-2.37a1 1 0 0 1 1.56-.98l1.96 1.39a1 1 0 0 0 1.04.07l2.13-1.1Z"></Path><Path fill="#131722" fill-rule="evenodd" d="M23.71 3.43 23 5.73a2 2 0 0 0 .5 2.02l1.72 1.68-2.4.03a2 2 0 0 0-1.77 1.1l-1.08 2.15-.76-2.28a2 2 0 0 0-1.6-1.34l-2.37-.36 1.93-1.43a2 2 0 0 0 .78-1.93L17.54 3l1.96 1.4a2 2 0 0 0 2.08.14l2.13-1.1Zm-.46-.88a1 1 0 0 1 1.42 1.18l-.72 2.3a1 1 0 0 0 .25 1l1.7 1.69a1 1 0 0 1-.68 1.71l-2.4.03a1 1 0 0 0-.89.55l-1.07 2.15a1 1 0 0 1-1.84-.13l-.48-1.41-9.26 13.47A2.88 2.88 0 1 1 4.9 21.4L16.55 9.95l-1.47-.23a1 1 0 0 1-.45-1.79l1.93-1.43a1 1 0 0 0 .4-.96l-.4-2.37a1 1 0 0 1 1.56-.98l1.96 1.39a1 1 0 0 0 1.04.07l2.13-1.1Zm-5.5 7.62L5.58 22.12a1.88 1.88 0 1 0 2.87 2.4l9.65-14.04a1 1 0 0 0-.37-.3Z"></Path></Svg>
                <Svg onPress={() => {setCursor(Сursor.eraser); setSelectedCursor(Сursor.eraser)}} viewBox="0 0 29 31" width="29" height="31"><G fill="#DBDBDB" fill-rule="nonzero"><Path d="M15.3 22l8.187-8.187c.394-.394.395-1.028.004-1.418l-4.243-4.243c-.394-.394-1.019-.395-1.407-.006l-11.325 11.325c-.383.383-.383 1.018.007 1.407l1.121 1.121h7.656zm-9.484-.414c-.781-.781-.779-2.049-.007-2.821l11.325-11.325c.777-.777 2.035-.78 2.821.006l4.243 4.243c.781.781.78 2.048-.004 2.832l-8.48 8.48h-8.484l-1.414-1.414z" fill="#DBDBDB"></Path><Path d="M13.011 22.999h7.999v-1h-7.999zM13.501 11.294l6.717 6.717.707-.707-6.717-6.717z" fill="#DBDBDB"></Path></G></Svg>
            </View>
        )
    }


    if (cursor === Сursor.crosshair) {
        return(
            <View>
                <Svg viewBox="0 0 28 28" width="28" height="28"><G fill="#DBDBDB"><Path d="M18 15h8v-1h-8z" fill="#DBDBDB"></Path><Path d="M14 18v8h1v-8zM14 3v8h1v-8zM3 15h8v-1h-8z" fill="#DBDBDB"></Path></G></Svg>
                <SelectCursor />
            </View>
        )
    }else if (cursor === Сursor.magic) {
        return(
            <View>
                <Svg viewBox="0 0 28 28" width="28" height="28"><Path fill="#BBD9FB" d="M19.18 8.06 5.24 21.76a2.38 2.38 0 1 0 3.63 3.05L19.95 8.7l-.77-.64Z"></Path><Path fill="#FFB74D" d="M23.25 2.55a1 1 0 0 1 1.42 1.18l-.72 2.3a1 1 0 0 0 .25 1l1.7 1.69a1 1 0 0 1-.68 1.71l-2.4.03a1 1 0 0 0-.89.55l-1.07 2.15a1 1 0 0 1-1.84-.13l-.77-2.28a1 1 0 0 0-.8-.67l-2.37-.36a1 1 0 0 1-.45-1.79l1.93-1.43a1 1 0 0 0 .4-.96l-.4-2.37a1 1 0 0 1 1.56-.98l1.96 1.39a1 1 0 0 0 1.04.07l2.13-1.1Z"></Path><Path fill="#131722" fill-rule="evenodd" d="M23.71 3.43 23 5.73a2 2 0 0 0 .5 2.02l1.72 1.68-2.4.03a2 2 0 0 0-1.77 1.1l-1.08 2.15-.76-2.28a2 2 0 0 0-1.6-1.34l-2.37-.36 1.93-1.43a2 2 0 0 0 .78-1.93L17.54 3l1.96 1.4a2 2 0 0 0 2.08.14l2.13-1.1Zm-.46-.88a1 1 0 0 1 1.42 1.18l-.72 2.3a1 1 0 0 0 .25 1l1.7 1.69a1 1 0 0 1-.68 1.71l-2.4.03a1 1 0 0 0-.89.55l-1.07 2.15a1 1 0 0 1-1.84-.13l-.48-1.41-9.26 13.47A2.88 2.88 0 1 1 4.9 21.4L16.55 9.95l-1.47-.23a1 1 0 0 1-.45-1.79l1.93-1.43a1 1 0 0 0 .4-.96l-.4-2.37a1 1 0 0 1 1.56-.98l1.96 1.39a1 1 0 0 0 1.04.07l2.13-1.1Zm-5.5 7.62L5.58 22.12a1.88 1.88 0 1 0 2.87 2.4l9.65-14.04a1 1 0 0 0-.37-.3Z"></Path></Svg>,
            </View>
        )
    }else{
        return(
            <View>
                <Svg viewBox="0 0 29 31" width="29" height="31"><G fill="#DBDBDB" fill-rule="nonzero"><Path d="M15.3 22l8.187-8.187c.394-.394.395-1.028.004-1.418l-4.243-4.243c-.394-.394-1.019-.395-1.407-.006l-11.325 11.325c-.383.383-.383 1.018.007 1.407l1.121 1.121h7.656zm-9.484-.414c-.781-.781-.779-2.049-.007-2.821l11.325-11.325c.777-.777 2.035-.78 2.821.006l4.243 4.243c.781.781.78 2.048-.004 2.832l-8.48 8.48h-8.484l-1.414-1.414z" fill="#DBDBDB"></Path><Path d="M13.011 22.999h7.999v-1h-7.999zM13.501 11.294l6.717 6.717.707-.707-6.717-6.717z" fill="#DBDBDB"></Path></G></Svg>,
            </View>
        )
    }

}
