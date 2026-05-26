import { TapBarType } from '@/app';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

export function TapBarInHomePage(props: {setChapter: (bar: TapBarType) => void}) {

    return (
        <View style={style.floatingContainer}>
            <View style={style.container}>
                {/* home */}
                <Pressable onPress={() => props.setChapter(0)}>
                    <Image style={style.image}source={{uri: "https://cdn-icons-png.flaticon.com/512/106/106959.png"}}/>
                    <Text style={style.text}>Home</Text>
                </Pressable>

                {/* recomended assets */}
                <Pressable onPress={() => props.setChapter(1)}>
                    <Image style={style.image} source={{uri: "https://cdn-icons-png.flaticon.com/512/4453/4453311.png"}}/>
                    <Text style={style.text}>Recomended Assets</Text>
                </Pressable>

                {/* Country info */}
                <Pressable onPress={() => props.setChapter(2)}>
                    <Image style={style.image} source={{uri: "https://img.icons8.com/parakeet-line/1200/country.jpg"}}/>
                    <Text style={style.text}>Country info</Text>
                </Pressable>
            </View>
        </View>
  );
}

const style = StyleSheet.create({
    floatingContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
    },

    container: {
        display: "flex",
        flexDirection: "row",
        backgroundColor: "#14181f",
        padding: 10,
        width: "95%",
        borderRadius: 50,
        justifyContent: "space-around",
        alignSelf: "center",
        alignItems: "center",
        marginBottom: 40
    },

    image:{
        width: 40,
        height: 40,
        alignSelf: "center"
    }, 

    text: {
        color: "#FFFF",
        fontFamily: "MyCustomFont",
        fontSize: 11
    },
})
