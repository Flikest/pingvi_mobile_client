import { StyleSheet, Text, View } from "react-native";
import { WorldMap } from 'react-native-simple-worldmap';


const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    width: "100%",
    height: "100%",
    justifyContent: 'center'
  },

  text: {
    fontFamily: "MyCustomFont",
    textTransform: "uppercase",
    color: "#ffffff",
    fontSize: 20,
    textAlign: "center",
    paddingTop: 20
  },

  map: {
    width: "100%",
    height: 300,
    paddingBottom: 0
  },
});

export function InflationMap(){
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Inflation rate</Text>
            <View style={styles.map}>
                <WorldMap isSelectable={true} selectedColor={"#44a31e"}/>
            </View>
        </View>
    )
}
