import { Group, Line, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { useEffect, useState } from "react";
import { SharedValue, useDerivedValue, useSharedValue } from "react-native-reanimated";

type PriceBarValues = {
    price: number,
    index: number,
    y: number
}

class PriceBarBuilder {
    public padding: number;
    public fontSize: number;
    public canvasHeight: number
    public canvasWidth: number
    public minPrice: number;
    public maxPrice: number;
    
    constructor(
        padding: number, 
        fontSize: number, 
        canvasHeight: number, 
        canvasWidth: number,
        minPrice: number,
        maxPrice: number,
    ) {
        this.padding = padding;
        this.fontSize = fontSize;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.minPrice = minPrice;
        this.maxPrice = maxPrice;
    }

    private priceToY(price: number): number {
        const priceRange = this.maxPrice - this.minPrice;
        const relativePrice = (price - this.minPrice) / priceRange;
        return this.canvasHeight * (1 - relativePrice);
    }
    
    changingPriceValues(
        topPointer: SharedValue<number>, 
        lowPointer: SharedValue<number>, 
        scaleY: SharedValue<number>, 
        prices: SharedValue<PriceBarValues[]>
    ) {
        let priceRange = this.maxPrice - this.minPrice;
        const itemHeight = (this.fontSize + this.padding) / scaleY.value;

        let newPrices = [...prices.value];

        if (scaleY.value > 1.4){
            priceRange = Math.ceil(priceRange);
        };
        
        if (newPrices.length > 0) {
            const lastItem = newPrices[newPrices.length - 1];
            
            if (
                topPointer.value + 5 * itemHeight > lastItem.y ||
                lowPointer.value - 5 * itemHeight < lastItem.y
            ){
                const lastPrice = lastItem.price;
                const lastIndex = lastItem.index;
                
                for (let i = 1; i < 11; i++ ){
                    const price = lastPrice + (i * priceRange);
                    const index = lastIndex + i;
                    newPrices.push({
                        price: price, 
                        index: index, 
                        y: this.priceToY(price)
                    });
                }

                const firstIndex = newPrices[0].index;
                for (let i = 1; i < 11; i++ ){
                    const price = lastPrice + (i * priceRange);
                    const index = firstIndex - i;
                    newPrices.unshift({
                        price: -price, 
                        index: index, 
                        y: this.priceToY(price)
                    });
                }
            }
        }
        
        return newPrices;
    };
};


export function PriceBar(props: {
    scaleY: SharedValue<number>;
    topPoint: SharedValue<number>;
    lowPoint: SharedValue<number>;
    canvasHeight: number;
    canvasWidth: number;
    priceMin: number;
    priceMax: number;
}) {


    const data: SharedValue<PriceBarValues[]> = useSharedValue([{price: 0, index: 0, y: props.canvasHeight}]);
    const padding = 10;
    const fontSize = 10;
    const ITEM_HEIGHT = padding + fontSize;
    const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);

    const priceBarBoulder = new PriceBarBuilder(
        padding,
        fontSize,
        props.canvasHeight,
        props.canvasWidth,
        props.priceMin,
        props.priceMax,
    )
    
    const rightPadding = props.canvasHeight/100*15

    const [visiblePrices, setVisiblePrices] = useState<PriceBarValues[]>([]);

    useEffect(() => {
        const newPrices = priceBarBoulder.changingPriceValues(
            props.topPoint, 
            props.lowPoint, 
            props.scaleY, 
            data
        );
        setVisiblePrices(newPrices);
    }, [props.scaleY.value, props.topPoint.value, props.lowPoint]);

    const transformScaleY = useDerivedValue(() => [
        {scaleY: props.scaleY.value}
    ])
    
    return (
        <Group transform={transformScaleY}>
            {visiblePrices.map((item) => (
                <Group key={`price-group-${item.index}-${item.price}`}>
                    <SkiaText 
                        text={String(item.price.toFixed(2))} 
                        font={font} 
                        x={props.canvasWidth - rightPadding} 
                        y={-item.index * ITEM_HEIGHT + padding} 
                        color={"#fff"}
                    />
                    <Line
                        p1={{ x: 0, y: item.index * ITEM_HEIGHT - fontSize/2 + padding }}
                        p2={{ x: props.canvasWidth, y: item.index * ITEM_HEIGHT - fontSize/2 + padding }}
                        color="#696969"
                        style="fill"
                        strokeWidth={0.5}
                    />
                </Group>
            ))}
        </Group>
    );
}
