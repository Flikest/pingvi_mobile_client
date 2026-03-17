import { SharedValue } from "react-native-reanimated";



export function PriceBar(
    props: {
        data: number[]
        world: SharedValue<number>
    }
) {
    const sum = props.data.reduce((accumulator, currentValue) => accumulator + currentValue, 0)
    



    

}
