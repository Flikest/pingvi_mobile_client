import { ScrollView, StyleSheet, Text, View } from "react-native";


export function UserSettings() {
    return (
        <ScrollView style={styles.container}>
            <Text>SETTINGS</Text>

            <View>
                <Text>message settigs</Text>

            </View>

            <View>
                <Text>chart settings</Text>
            </View>

            <View>
                
            </View>
        </ScrollView>

    );
}

const styles = StyleSheet.create({
    container: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
    }
})
