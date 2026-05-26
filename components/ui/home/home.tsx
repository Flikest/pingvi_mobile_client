import { ScrollView, StyleSheet, Text, View } from "react-native";

export function Home() {
    return (
        <ScrollView style={styles.container}>
            <View>
                <Text style={styles.text}>здесь будет прогресс</Text>
                <Text style={styles.text}>здесь будет рейтинг среди друзей и мировой рейтинг</Text>
                <Text style={styles.text}>когда-то в будующем здесь будет спосок какой-то</Text>
            </View>
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    container: {
        display: "flex",
        flexDirection: "column",
    },
    
    text: {
        color: "#FFFF",
        textAlign: "center",
        fontFamily: "MyCustomFont",
        fontSize: 20
    }
})
