import { Message, PersonalChat, Topic } from "@/dto/messenger";
import React, { useState } from "react";
import { FlatList, Image, StyleSheet, TextInput, View } from "react-native";

const mockTopics: Topic[] = [
];

const mockChats: PersonalChat[] = [

];

const mockMessages: Message[] = [

];

const CURRENT_USER_ID = "user_1";

enum CurrentMessageTypeImage {
    Message = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQVwehqKlWTS2rHPRs6KEsQXWJMMcW8XjBEbA&s",
    Voice = "https://icons.veryicon.com/png/o/business/time-management-merge-daily-diary/voice-283.png",
    Video = "https://www.iconpacks.net/icons/1/free-video-icon-818-thumb.png",
}

enum typeSelectedCommunity {
    topic = 0,
    group = 1,
    personalChat = 2,
}

function ChooseTopic() {}

export function ChatView() {
    const [comunityType, setComunityType] = useState<number>(typeSelectedCommunity.personalChat)
    const [curentCommunity, setCurentСommunity] = useState<string>("")

    const [mesages, setMessages] = useState<Message[]>([])
    const [message, setMessage] = useState<string>("")
    const [curentMessageType, setCurrentMessageType] = useState<string>(MessageType.Voice)

    const [open, setOpen] = useState<boolean>(false)


    const headerFormation = () => {
        if (comunityType === typeSelectedCommunity.personalChat) {
            return (
                <View>
                    <Image
                    ></Image>
                </View>
            )
        }else if (comunityType === typeSelectedCommunity.group) {
            return (
                <View>

                </View>
            )
        }else {
            return (
                <View>

                </View>
            )
        }
    }

    const messageFormation = ({ item }: { item: Message }) => {    
        const messageBlocks: any[] = JSON.parse(item.message);

        return (
            <View style={CURRENT_USER_ID === item.sender_id ? styles.myMessageContainer : styles.anotherMessageContainer}>
                {messageBlocks.map((block: Message, index: number) => {
                    if (block.message_type === MessageType.Message) {
                         
                    }
                })}
            </View>
        )
    }

    const inputFormation = () => {

    }

    return (
        <View>
            {/* header */}
            <View>
                <Image></Image>
            </View>

            {/* body */}
            <FlatList
                data={mesages}
                renderItem={messageFormation}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
            />

            {/* input */}
            <View>
                <Image
                    source={{ uri: "https://cdn-icons-png.flaticon.com/512/734/734538.png" }}
                    style={styles.sendImage}
                ></Image>
                <Image
                    source={{ uri: "https://cdn-icons-png.flaticon.com/512/266/266074.png" }}
                    style={styles.sendImage}
                ></Image>
                <TextInput 
                    placeholder={"Message"}
                    onChangeText={message => setMessage(message)}
                    value={message}
                    style={styles.inputBody}
                ></TextInput>
                <Image 
                    source={{ uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQVwehqKlWTS2rHPRs6KEsQXWJMMcW8XjBEbA&s" }}
                    style={styles.inputBody}
                ></Image>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
    },
    header: {
        height: 60,
        backgroundColor: '#f5f5f5',
    },
    listContent: {
        padding: 10,
    },
    myMessageContainer: {
        backgroundColor: '#e1f5fe',
        padding: 10,
        borderRadius: 10,
        marginVertical: 5,
        alignSelf: 'flex-end',
        maxWidth: '80%',
    },
    anotherMessageContainer: {
        backgroundColor: '#e1f5fe',
        padding: 10,
        borderRadius: 10,
        marginVertical: 5,
        alignSelf: 'flex-start',
        maxWidth: '80%',
    },
    messageText: {
        fontSize: 16,
        color: '#000',
    },
    attachedImage: {
        width: 200,
        height: 150,
        borderRadius: 8,
        marginTop: 5,
    },
    input: {
        flexDirection: "row",
        alignItems: 'center',
        backgroundColor: "#ffffff",
        borderTopWidth: 1,
        borderTopColor: "#ccc",
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    inputBody: {
        flex: 1, 
        color: "#2c2c2c",
        paddingHorizontal: 10,
        height: 50,
        backgroundColor: "#f0f0f0",
        borderRadius: 20,
        marginHorizontal: 5,
    },
    sendImage: {
        width: 35,
        height: 35,
        marginHorizontal: 2,
    }
})

