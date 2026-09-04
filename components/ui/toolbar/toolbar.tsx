import { StyleSheet, TouchableOpacity, View } from "react-native"
import Svg, { G, Path } from "react-native-svg"
import { TOOLS } from "../tools/tools"

const styles = StyleSheet.create({
    toolBar: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        marginRight: 0,
        backgroundColor: "#0a0c10",
        paddingVertical: 10,
        paddingHorizontal: 5,
        borderRadius: 8,
    },
    button: {
        padding: 8,
        borderRadius: 6,
        marginVertical: 2,
    },
    buttonActive: {
        backgroundColor: "rgba(41, 98, 255, 0.2)",
    },
    icon: {
        opacity: 0.7,
    },
    iconActive: {
        opacity: 1,
    },
})

export function ToolBar(props: {
    cursorVisible: boolean
    setCursorVisable: () => void
}) {
    return(
        <View style={styles.toolBar}>
            <TouchableOpacity 
                style={[styles.button, props.cursorVisible && styles.buttonActive]}
                onPress={props.setCursorVisable}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <G fill={props.cursorVisible ? "#2962FF" : "#DBDBDB"}>
                        <Path d="M18 15h8v-1h-8z" />
                        <Path d="M14 18v8h1v-8zM14 3v8h1v-8zM3 15h8v-1h-8z" />
                    </G>
                </Svg>
            </TouchableOpacity>
            {TOOLS}
        </View>
    )
}
