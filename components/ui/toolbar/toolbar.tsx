import { StyleSheet, TouchableOpacity, View } from "react-native"
import Svg, { G, Path } from "react-native-svg"

const styles = StyleSheet.create({
    toolBar: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        marginRight: 0,
        backgroundColor: "#0a0c10",
        paddingVertical: 0,
        paddingHorizontal: 5,
        borderRadius: 8,
        maxHeight: 500,
    },
    button: {
        padding: 0,
        borderRadius: 6,
        marginVertical: 2,
    },
    buttonActive: {
        backgroundColor: "rgba(41, 98, 255, 0.2)",
    },
})

export enum Tools {
    line = "trand line",
    fibonacci = "fibonacci",
    XABCD = "XABCD",
    "long position" = "long position",
    brush = "brush",
    text = "text",
    smiles = "smiles",
    "block objects" = "block objects",
    "hide drawing objects" = "hide drawing objects",
    "delete" = "delete"
}

export function ToolBar(props: {
    tool: Tools | undefined
    cursorVisible: boolean
    /** Все нарисованные элементы скрыты (кнопка «скрыть объекты рисования») — нужен для подсветки кнопки */
    drawingsHidden: boolean
    /** Удаление нарисованных элементов запрещено (кнопка-замок) — нужен для подсветки кнопки */
    drawingsBlocked: boolean
    setCursorVisable: () => void
    setToolBarInstrument: (t: Tools | undefined) => void
}) {
    // Функция для переключения инструмента (вкл/выкл)
    const toggleTool = (tool: Tools) => {
        // Если инструмент уже активен - отключаем его, иначе включаем
        if (props.tool === tool) {
            props.setToolBarInstrument(undefined);
        } else {
            props.setToolBarInstrument(tool);
        }
    };

    return(
        <View
            style={styles.toolBar}
        >
            {/* Cursor - отдельная кнопка для курсора */}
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

            {/* Line - ИСПРАВЛЕНО: проверка на Tools.line */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools.line && styles.buttonActive]}
                onPress={() => toggleTool(Tools.line)}
            >
                <Svg viewBox="0 0 25 25" width="25" height="28">
                    <G fill={props.tool === Tools.line ? "#2962FF" : "#DBDBDB"} fill-rule="nonzero">
                        <Path d="M7.354 21.354l14-14-.707-.707-14 14z" />
                        <Path d="M22.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
                    </G>
                </Svg>
            </TouchableOpacity>

            {/* Fibonacci */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools.fibonacci && styles.buttonActive]}
                onPress={() => toggleTool(Tools.fibonacci)}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <G fill={props.tool === Tools.fibonacci ? "#2962FF" : "#DBDBDB"} fill-rule="nonzero">
                        <Path d="M3 5h22v-1h-22z" />
                        <Path d="M3 17h22v-1h-22z" />
                        <Path d="M3 11h19.5v-1h-19.5z" />
                        <Path d="M5.5 23h19.5v-1h-19.5z" />
                        <Path d="M3.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM24.5 12c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
                    </G>
                </Svg>
            </TouchableOpacity>

            {/* XABCD */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools.XABCD && styles.buttonActive]}
                onPress={() => toggleTool(Tools.XABCD)}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <G fill={props.tool === Tools.XABCD ? "#2962FF" : "#DBDBDB"} fill-rule="nonzero">
                        <Path d="M20.449 8.505l2.103 9.112.974-.225-2.103-9.112zM13.943 14.011l7.631 4.856.537-.844-7.631-4.856zM14.379 11.716l4.812-3.609-.6-.8-4.812 3.609zM10.96 13.828l-4.721 6.744.819.573 4.721-6.744zM6.331 20.67l2.31-13.088-.985-.174-2.31 13.088zM9.041 7.454l1.995 3.492.868-.496-1.995-3.492z" />
                        <Path d="M8.5 7c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM5.5 24c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM12.5 14c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM20.5 8c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5zM23.5 21c.828 0 1.5-.672 1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5 1.5.672 1.5 1.5 1.5zm0 1c-1.381 0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5 1.119 2.5 2.5-1.119 2.5-2.5 2.5z" />
                    </G>
                </Svg>
            </TouchableOpacity>

            {/* Long Position */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools["long position"] && styles.buttonActive]}
                onPress={() => toggleTool(Tools["long position"])}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <G fill={props.tool === Tools["long position"] ? "#2962FF" : "#DBDBDB"} fill-rule="evenodd">
                        <Path d="M4.5 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 6.5A2.5 2.5 0 0 1 6.95 6H24v1H6.95A2.5 2.5 0 0 1 2 6.5zM4.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 16.5a2.5 2.5 0 0 1 4.95-.5h13.1a2.5 2.5 0 1 1 0 1H6.95A2.5 2.5 0 0 1 2 16.5zM22.5 15a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-18 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM2 22.5a2.5 2.5 0 0 1 4.95-.5H24v1H6.95A2.5 2.5 0 0 1 2 22.5z" />
                        <Path d="M22.4 8.94l-1.39.63-.41-.91 1.39-.63.41.91zm-4 1.8l-1.39.63-.41-.91 1.39-.63.41.91zm-4 1.8l-1.4.63-.4-.91 1.39-.63.41.91zm-4 1.8l-1.4.63-.4-.91 1.39-.63.41.91z" />
                    </G>
                </Svg>
            </TouchableOpacity>

            {/* Brush */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools.brush && styles.buttonActive]}
                onPress={() => toggleTool(Tools.brush)}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <G fill={props.tool === Tools.brush ? "#2962FF" : "#DBDBDB"} fill-rule="nonzero">
                        <Path d="M1.789 23l.859-.854.221-.228c.18-.19.38-.409.597-.655.619-.704 1.238-1.478 1.815-2.298.982-1.396 1.738-2.776 2.177-4.081 1.234-3.667 5.957-4.716 8.923-1.263 3.251 3.785-.037 9.38-5.379 9.38h-9.211zm9.211-1c4.544 0 7.272-4.642 4.621-7.728-2.45-2.853-6.225-2.015-7.216.931-.474 1.408-1.273 2.869-2.307 4.337-.599.852-1.241 1.653-1.882 2.383l-.068.078h6.853z" />
                        <Path d="M18.182 6.002l-1.419 1.286c-1.031.935-1.075 2.501-.096 3.48l1.877 1.877c.976.976 2.553.954 3.513-.045l5.65-5.874-.721-.693-5.65 5.874c-.574.596-1.507.609-2.086.031l-1.877-1.877c-.574-.574-.548-1.48.061-2.032l1.419-1.286-.672-.741z" />
                    </G>
                </Svg>
            </TouchableOpacity>

            {/* Text */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools.text && styles.buttonActive]}
                onPress={() => toggleTool(Tools.text)}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <Path fill={props.tool === Tools.text ? "#2962FF" : "#DBDBDB"} d="M8 6.5c0-.28.22-.5.5-.5H14v16h-2v1h5v-1h-2V6h5.5c.28 0 .5.22.5.5V9h1V6.5c0-.83-.67-1.5-1.5-1.5h-12C7.67 5 7 5.67 7 6.5V9h1V6.5Z" />
                </Svg>
            </TouchableOpacity>

            {/* Smiles */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools.smiles && styles.buttonActive]}
                onPress={() => toggleTool(Tools.smiles)}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <Path fill={props.tool === Tools.smiles ? "#2962FF" : "#DBDBDB"} d="M4.05 14a9.95 9.95 0 1 1 19.9 0 9.95 9.95 0 0 1-19.9 0ZM14 3a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm-3 13.03a.5.5 0 0 1 .64.3 2.5 2.5 0 0 0 4.72 0 .5.5 0 0 1 .94.34 3.5 3.5 0 0 1-6.6 0 .5.5 0 0 1 .3-.64Zm.5-4.53a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
                </Svg>
            </TouchableOpacity>

            {/* Block Objects — действие: запрещает удаление нарисованных элементов */}
            <TouchableOpacity 
                style={[styles.button, props.drawingsBlocked && styles.buttonActive]}
                onPress={() => toggleTool(Tools["block objects"])}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <Path fill={props.drawingsBlocked ? "#2962FF" : "#DBDBDB"} fill-rule="evenodd" d="M14 6a3 3 0 0 0-3 3v3h8.5a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 6 21.5v-7A2.5 2.5 0 0 1 8.5 12H10V9a4 4 0 0 1 8 0h-1a3 3 0 0 0-3-3zm-1 11a1 1 0 1 1 2 0v2a1 1 0 1 1-2 0v-2zm-6-2.5c0-.83.67-1.5 1.5-1.5h11c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 7 21.5v-7z" />
                </Svg>
            </TouchableOpacity>

            {/* Hide Drawing Objects — действие: скрывает/показывает все нарисованные элементы */}
            <TouchableOpacity 
                style={[styles.button, props.drawingsHidden && styles.buttonActive]}
                onPress={() => toggleTool(Tools["hide drawing objects"])}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <Path fill={props.drawingsHidden ? "#2962FF" : "#DBDBDB"} fill-rule="evenodd" d="M5 10.76l-.41-.72-.03-.04.03-.04a15 15 0 012.09-2.9c1.47-1.6 3.6-3.12 6.32-3.12 2.73 0 4.85 1.53 6.33 3.12a15.01 15.01 0 012.08 2.9l.03.04-.03.04a15 15 0 01-2.09 2.9c-1.47 1.6-3.6 3.12-6.32 3.12-2.73 0-4.85-1.53-6.33-3.12a15 15 0 01-1.66-2.18zm17.45-.98L22 10l.45.22-.01.02a5.04 5.04 0 01-.15.28 16.01 16.01 0 01-2.23 3.1c-1.56 1.69-3.94 3.44-7.06 3.44-3.12 0-5.5-1.75-7.06-3.44a16 16 0 01-2.38-3.38v-.02h-.01L4 10l-.45-.22.01-.02a5.4 5.4 0 01.15-.28 16 16 0 012.23-3.1C7.5 4.69 9.88 2.94 13 2.94c3.12 0 5.5 1.75 7.06 3.44a16.01 16.01 0 012.38 3.38v.02h.01zM22 10l.45-.22.1.22-.1.22L22 10zM3.55 9.78L4 10l-.45.22-.1-.22.1-.22zm6.8.22A2.6 2.6 0 0113 7.44 2.6 2.6 0 0115.65 10 2.6 2.6 0 0113 12.56 2.6 2.6 0 0110.35 10zM13 6.44A3.6 3.6 0 009.35 10 3.6 3.6 0 0013 13.56c2 0 3.65-1.58 3.65-3.56A3.6 3.6 0 0013 6.44zm7.85 12l.8-.8.7.71-.79.8a.5.5 0 000 .7l.59.59c.2.2.5.2.7 0l1.8-1.8.7.71-1.79 1.8a1.5 1.5 0 01-2.12 0l-.59-.59a1.5 1.5 0 010-2.12zM16.5 21.5l-.35-.35a.5.5 0 00-.07.07l-1 1.5-1 1.5a.5.5 0 00.42.78h4a2.5 2.5 0 001.73-.77A2.5 2.5 0 0021 22.5a2.5 2.5 0 00-.77-1.73A2.5 2.5 0 0018.5 20a3.1 3.1 0 00-1.65.58 5.28 5.28 0 00-.69.55v.01h-.01l.35.36zm.39.32l-.97 1.46-.49.72h3.07c.34 0 .72-.17 1.02-.48.3-.3.48-.68.48-1.02 0-.34-.17-.72-.48-1.02-.3-.3-.68-.48-1.02-.48-.35 0-.75.18-1.1.42a4.27 4.27 0 00-.51.4z" />
                </Svg>
            </TouchableOpacity>

            {/* Delete */}
            <TouchableOpacity 
                style={[styles.button, props.tool === Tools["delete"] && styles.buttonActive]}
                onPress={() => toggleTool(Tools["delete"])}
            >
                <Svg viewBox="0 0 28 28" width="28" height="28">
                    <Path fill={props.tool === Tools["delete"] ? "#2962FF" : "#DBDBDB"} d="M18 7h5v1h-2.01l-1.33 14.64a1.5 1.5 0 0 1-1.5 1.36H9.84a1.5 1.5 0 0 1-1.49-1.36L7.01 8H5V7h5V6c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v1Zm-6-2a1 1 0 0 0-1 1v1h6V6a1 1 0 0 0-1-1h-4ZM8.02 8l1.32 14.54a.5.5 0 0 0 .5.46h8.33a.5.5 0 0 0 .5-.46L19.99 8H8.02Z" />
                </Svg>
            </TouchableOpacity>
        </View>
    )
}
