import { CandleDataset } from "@/dto/dto";
import { DashPathEffect, Group, Line, Rect, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { useEffect, useState } from "react";
import { SharedValue } from "react-native-reanimated";

type PriceBarValues = {
    price: number,
    index: number,
    y: number
}

class PriceBarBuilder {
    public dataLength: number;
    public padding: number;
    public fontSize: number;
    public canvasHeight: number
    public canvasWidth: number
    public minPrice: number;
    public maxPrice: number;
    
    constructor(
        dataLength: number, 
        padding: number, 
        fontSize: number, 
        canvasHeight: number, 
        canvasWidth: number,
        minPrice: number,
        maxPrice: number,
    ) {
        this.dataLength = dataLength;
        this.padding = padding;
        this.fontSize = fontSize;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.minPrice = minPrice;
        this.maxPrice = maxPrice;
    }

    public priceToY(price: number): number {
        const priceRange = this.maxPrice - this.minPrice ;
        const relativePrice = (price - this.minPrice) / priceRange;
        return this.canvasHeight * -relativePrice;
    }
    
    changingPriceValues(
        topPointer: SharedValue<number>, 
        lowPointer: SharedValue<number>, 
        prices: PriceBarValues[]
    ) {
        let priceRange = (this.maxPrice - this.minPrice);
        const itemHeight = (this.fontSize + this.padding);

        let newPrices = [...prices];
        
        if (newPrices.length > 0) {
            const lastItem = newPrices[newPrices.length - 1];
            
            if (
                topPointer.value + 5 * itemHeight > lastItem.y ||
                lowPointer.value - 5 * itemHeight < lastItem.y
            ){
                const lastPrice = lastItem.price;
                const lastIndex = lastItem.index;
                
                for (let i = 1; i < 22; i++ ){
                    const price = lastPrice + (priceRange * i);
                    const index = lastIndex + i;
                    newPrices.push({
                        price: price, 
                        index: index, 
                        y: this.priceToY(price)
                    });

                    newPrices.unshift({
                        price: -price, 
                        index: -index, 
                        y: this.priceToY(-price)
                    });
                }
            }
        }
        
        return newPrices;
    };
};


export function PriceBar(props: {
    data: CandleDataset[]
    topPoint: SharedValue<number>;
    lowPoint: SharedValue<number>;
    canvasHeight: number;
    canvasWidth: number;
    priceMin: number;
    priceMax: number;
    colorBullishCandle: string;
    colorBearishCandle: string;
}) {
    const padding = 10;
    const fontSize = 10;
    const ITEM_HEIGHT = padding + fontSize;
    const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);

    const allPrices = props.data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);

    const isBearish = props.data[props.data.length -1].open > props.data[props.data.length -1].close
    
    const priceBarBoulder = new PriceBarBuilder(
        props.data.length,
        padding,
        fontSize,
        props.canvasHeight,
        props.canvasWidth,
        minPrice,
        maxPrice,
    )

    const data: PriceBarValues[] = Array.from({ length: 22 }, (_, i: number) => (
        {
            price: (props.priceMax - props.priceMin) * i,
            index: i,
            y: priceBarBoulder.priceToY((props.priceMax - props.priceMin) / 2 * i)
        }
    ));

    
    const rightPadding = props.canvasHeight/100*15

    const [visiblePrices, setVisiblePrices] = useState<PriceBarValues[]>([]);

    useEffect(() => {
        const newPrices = priceBarBoulder.changingPriceValues(
            props.topPoint, 
            props.lowPoint, 
            data,
        );
        setVisiblePrices(newPrices);
    }, [props.topPoint.value, props.lowPoint]);
    
    return (
        <Group>
            {visiblePrices.map((item) => (
                <Group key={`price-group-${item.index}-${item.price}`}>
                    <Line
                        p1={{ x: 0, y: priceBarBoulder.priceToY(item.price) + fontSize/2 + padding }}
                        p2={{ x: props.canvasWidth, y: priceBarBoulder.priceToY(item.price) + fontSize/2 + padding }}
                        color="#696969"
                        style="fill"
                        strokeWidth={0.5}
                    />
                    <SkiaText 
                        text={ String(item.price.toFixed(2)) } 
                        font={ font } 
                        x={ props.canvasWidth - rightPadding } 
                        y={ priceBarBoulder.priceToY(item.price) + padding } 
                        color={"#fff"}
                    />
                </Group>
            ))}
            {visiblePrices.length > 0 && (
                <>
                    <Rect 
                        x={ props.canvasWidth - rightPadding }
                        y={ priceBarBoulder.priceToY(props.data[props.data.length - 1].close) }
                        width={ String(visiblePrices[visiblePrices.length - 1].price).length * 4 } 
                        height={ ITEM_HEIGHT }
                        color={ isBearish ? props.colorBearishCandle : props.colorBullishCandle }
                    />
                    <Line 
                        p1={{ x: 0, y: priceBarBoulder.priceToY(props.data[props.data.length - 1].close) + padding*1.2 }}
                        p2={{ x: props.canvasWidth, y: priceBarBoulder.priceToY(props.data[props.data.length - 1].close) + padding*1.2 }}
                        color={ isBearish ? props.colorBearishCandle : props.colorBullishCandle}
                        strokeWidth={ 0.5 }
                        strokeCap="round"
                    >
                        <DashPathEffect intervals={[10, 10]} />
                    </Line>
                    <SkiaText 
                        text={ props.data[props.data.length - 1].close.toFixed(2) } 
                        font={ font } 
                        x={ props.canvasWidth - rightPadding + padding/2.4 } 
                        y={ priceBarBoulder.priceToY(props.data[props.data.length - 1].close) + padding*1.3 }
                        color={ isBearish ? props.colorBullishCandle : props.colorBearishCandle }
                    />
                </>
            )}
        </Group>
    );
}
