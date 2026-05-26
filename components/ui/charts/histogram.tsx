import { Canvas, Line, useFont } from "@shopify/react-native-skia";

export function Histograms(props: {columns: string[], values: number[], canvasWidth: number, canvasHeight: number}) {
    const fontSize = 10
    const font = useFont("MyCustomFont", fontSize)

    const maxValues = Math.max(...props.values);
    const minValues = Math.min(...props.values);

    const roundedAverage = Math.round((maxValues + minValues)/2)

    const formatValues: number[] = props.values.map((_, index) => index*roundedAverage)

    for (let i = 0; i < maxValues + roundedAverage; i++) {
        formatValues.push(i*roundedAverage)
    }

    const leftPadding = String(formatValues[formatValues.length - 1]).length + fontSize;

    return (
        <Canvas style={{width: props.canvasWidth, height: props.canvasHeight}}>
            <Line 
                style="stroke" 
                strokeWidth={2} 
                color={"#ffff"} 
                p1={{x:leftPadding, y: props.canvasHeight - fontSize}} 
                p2={{x:props.canvasWidth, y:props.canvasHeight - fontSize}}
            ></Line>
            <Line 
                style="stroke" 
                strokeWidth={2} 
                color={"#ffff"} 
                p1={{x: leftPadding, y: 0}} 
                p2={{x: leftPadding, y: props.canvasHeight - fontSize}}
            ></Line>
        </Canvas>
    )
}
