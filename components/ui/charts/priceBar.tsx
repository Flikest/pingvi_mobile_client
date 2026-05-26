import { CandleDataset } from "@/dto/dto";
import { DashPathEffect, Group, Line, Rect, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { SharedValue, useDerivedValue, useSharedValue } from "react-native-reanimated";

type PriceBarValues = {
    price: number,
    index: number,
    y: number
}

export function PriceBar(props: {
    data: CandleDataset[]
    topPoint: SharedValue<number>;
    lowPoint: SharedValue<number>;
    canvasHeight: number;
    canvasWidth: number;
    priceMin: number;
    priceMax: number;
    colorBullishCandle: string;
    scaleY: SharedValue<number>;
    colorBearishCandle: string;
}) {
    const padding = 10;
    const fontSize = 10;
    let ITEM_HEIGHT = padding + fontSize;
    const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);

    const isBearish = props.data[props.data.length -1].open > props.data[props.data.length -1].close

    const priceToY = (price: number): number => {
        "worklet";
        const priceRange = props.priceMax - props.priceMin ;
        const relativePrice = (price - props.priceMin) / priceRange;
        return props.canvasHeight * -relativePrice;
    }

    const visiblePrice = useSharedValue<PriceBarValues[]>([{price: 0, index: 0, y: priceToY(0) }])

    const changingPriceValues = (
        topPointer: number, 
        lowPointer: number, 
        prices: PriceBarValues[]
    ) => {
        "worklet";
        let priceRange = (props.priceMax - props.priceMin);
        const itemHeight = (fontSize + padding);

        let newPrices = [...prices];
        
        if (newPrices.length > 0) {
            const lastItem = newPrices[newPrices.length - 1];
            
            if (
                topPointer + 5 * itemHeight > lastItem.y ||
                lowPointer - 5 * itemHeight < lastItem.y
            ){
                const lastPrice = lastItem.price;
                const lastIndex = lastItem.index;
                
                for (let i = 1; i < 22; i++ ){
                    const price = lastPrice + (priceRange * i);
                    const index = lastIndex + i;
                    newPrices.push({
                        price: price, 
                        index: index, 
                        y: priceToY(price)
                    });

                    newPrices.unshift({
                        price: -price, 
                        index: -index, 
                        y: priceToY(-price)
                    });
                }
            }
        }
        
        return newPrices;
    };

    let data: SharedValue<PriceBarValues[]> = useSharedValue([{price: 0, index: 0, y: priceToY(0) }]);


    useDerivedValue(() => {
        "worklet";
        data.value = Array.from({ length: 100 / props.scaleY.value }, (_, i: number) => (
        {
            price: ((props.priceMax - props.priceMin) * props.scaleY.value) * i,
            index: i,
            y: priceToY(((props.priceMax - props.priceMin) * props.scaleY.value) * i)
        }
    ));
    }, [props.priceMax, props.priceMin, props.scaleY.value])

    useDerivedValue(() => {
        "worklet";
        const newPrices = changingPriceValues(
            props.topPoint.value,
            props.lowPoint.value,
            data.value
        )

        visiblePrice.value = newPrices
    }, [props.lowPoint.value, props.topPoint.value, props.scaleY.value])

    
    const rightPadding = props.canvasHeight/100*15
    
    return (
        <Group>
            {visiblePrice.value.map((item) => (
                <Group key={`price-group-${item.index}-${item.price}`}>
                    <Line
                        p1={{ x: 0, y: priceToY(item.price) + fontSize/2 + padding }}
                        p2={{ x: props.canvasWidth, y: priceToY(item.price) + fontSize/2 + padding }}
                        color="#696969"
                        style="fill"
                        strokeWidth={0.5}
                    />
                    <SkiaText 
                        text={ String(item.price.toFixed(2))}
                        font={ font } 
                        x={ props.canvasWidth - rightPadding } 
                        y={ priceToY(item.price) + padding } 
                        color={"#fff"}
                    />
                </Group>
            ))}
            {visiblePrice.value.length > 0 && (
                <>
                    <Rect 
                        x={ props.canvasWidth - rightPadding }
                        y={ priceToY(props.data[props.data.length - 1].close)}
                        width={ String(visiblePrice.value[visiblePrice.value.length - 1].price).length * 4 } 
                        height={ ITEM_HEIGHT }
                        color={ isBearish ? props.colorBearishCandle : props.colorBullishCandle }
                    />
                    <Line 
                        p1={{ x: 0, y: priceToY(props.data[props.data.length - 1].close) + ITEM_HEIGHT/2}}
                        p2={{ x: props.canvasWidth, y: priceToY(props.data[props.data.length - 1].close) + ITEM_HEIGHT/2}}
                        color={ isBearish ? props.colorBearishCandle : props.colorBullishCandle}
                        strokeWidth={ 0.5 }
                        strokeCap="round"
                    >
                        <DashPathEffect intervals={[10, 10]} />
                    </Line>
                    <SkiaText 
                        text={ props.data[props.data.length - 1].close.toFixed(2)} 
                        font={ font } 
                        x={ props.canvasWidth - rightPadding + padding/2.4 } 
                        y={ priceToY(props.data[props.data.length - 1].close) + ITEM_HEIGHT - fontSize/2}
                        color={ isBearish ? props.colorBullishCandle : props.colorBearishCandle }
                    />
                </>
            )}
        </Group>
    );
}
