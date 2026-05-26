import { Image, Pressable, StyleSheet, Text, View } from "react-native";


export function TapBarInInvestingBagPage(props: {setState: (state: number) => void}) {
    return(
        <View style={styles.floatingContainer}>
            <View style={styles.container}>
                <Pressable onPress={() => props.setState(0)}>
                    <Image style={styles.image} source={{uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRkiDeqIxe9R2vPMrK1a9kzbm5ecCxeeqS2Fg&s"}}/>
                    <Text style={styles.text}>assets</Text>
                </Pressable>
                <Pressable onPress={() => props.setState(1)}>
                    <Image style={styles.image} source={{uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQGubpGqNa8ZsX7tLdnOO0w-m_iuO5Abw7Pg&s"}}/>
                    <Text style={styles.text}>history</Text>
                </Pressable>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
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
    floatingContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
    },
    image:{
        width: 40,
        height: 40,
        alignSelf: "center",
    },
    text: {
        color: "#FFFF",
        fontFamily: "MyCustomFont",
        fontSize: 11
    },
})
