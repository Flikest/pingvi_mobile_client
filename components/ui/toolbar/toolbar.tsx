import { StyleSheet, View } from "react-native"
import Svg, { G, Path } from "react-native-svg"
import { TOOLS } from "../tools/tools"


const styles = StyleSheet.create({
    toolBar: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        marginRight: 5,
        backgroundColor: "#0B0E14",
    },
})

export function ToolBar() {
    return(
        <View style={styles.toolBar}>
            <Svg viewBox="0 0 28 28" width="28" height="28"><G fill="#DBDBDB"><Path d="M18 15h8v-1h-8z" fill="#DBDBDB"></Path><Path d="M14 18v8h1v-8zM14 3v8h1v-8zM3 15h8v-1h-8z" fill="#DBDBDB"></Path></G></Svg>
            {TOOLS}
        </View>
    )
}
