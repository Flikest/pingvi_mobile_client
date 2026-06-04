import { Block, Message } from "@/dto/messenger";
import { MessageType } from "@/shared/messenger";
import { ReactElement } from "react";
import { StyleSheet, Text, View } from "react-native";

export function ParseMessage({message}: {message: Message[]}): ReactElement {
    return <View></View>
}

function parseBlock({block}: {block: Block}) {
    switch (block.type) {
        case MessageType.Message:
            return (
                <View style={style.textBlock}>
                    <Text style={style.text}>
                        {block.message}
                    </Text>
                </View>
            )
        case MessageType.Video:
            return (
                <View style={style.voiceBlock}>
                    
                </View>
            )
        case MessageType.Voice:
            return (
            <View style={style.voiceBlock}>

            </View>
        )
        case MessageType.Image:
            return (
                <View style={style.imageBlock}>

                </View>
            )
        case MessageType.Ring:
            return (
                <View style={style.ringBlock}>

                </View>
            )
        default:
            console.error("unknown message type")
    }
}

const style = StyleSheet.create({
    text: {
        fontFamily: "MyCustomFont",
        maxWidth: "70%",
        color: "#001D35"

    },
    voiceBlock: {},
    textBlock: {},
    videoBlock: {},
    imageBlock: {},
    ringBlock: {},
})



