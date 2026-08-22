import { Group, Line, Rect } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";
import { PriceCoordinateTransform } from "../priceCoordinateTransform";

type RenkoBlock = {
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    isBullish: boolean;
    high: number;
    low: number;
}

export class RenkoBuilder {
    public blockWidth: number;
    public spacingBetweenBlocks: number;
    public brickSize: number;
    public canvasHeight: number;
    public canvasWidth: number;
    private priceTransform: PriceCoordinateTransform;

    constructor(
        blockWidth: number,
        spacingBetweenBlocks: number,
        brickSize: number,
        canvasHeight: number,
        canvasWidth: number,
        minPrice: number,
        maxPrice: number,
    ) {
        this.blockWidth = blockWidth;
        this.spacingBetweenBlocks = spacingBetweenBlocks;
        this.brickSize = brickSize;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.priceTransform = new PriceCoordinateTransform(minPrice, maxPrice, canvasHeight);
    }
    
    public priceToY(price: number): number {
        return this.priceTransform.priceToY(price);
    }

    private priceToHeight(price: number): number {
        return Math.abs(this.priceToY(0) - this.priceToY(price));
    }
    
    public buildRenko(data: CandleDataset[]): RenkoBlock[] {
        if (data.length === 0) {
            console.log('No data');
            return [];
        }

        const renkoBlocks: RenkoBlock[] = [];
        let currentPrice = data[0].close;
        console.log('Starting price:', currentPrice);
        console.log('Brick size:', this.brickSize);
        
        for (let i = 1; i < data.length; i++) {
            const price = data[i].close;
            const priceDiff = price - currentPrice;
            const absDiff = Math.abs(priceDiff);

            console.log(`i=${i}, price=${price}, currentPrice=${currentPrice}, diff=${absDiff}`);

            if (absDiff >= this.brickSize) {
                const numBricks = Math.floor(absDiff / this.brickSize);
                const direction = priceDiff > 0 ? 'up' : 'down';
                
                console.log(`Direction: ${direction}, numBricks: ${numBricks}`);

                for (let j = 0; j < numBricks; j++) {
                    const brickPrice = currentPrice + (direction === 'up' ? this.brickSize : -this.brickSize);
                    const y = this.priceToY(brickPrice);
                    const height = Math.max(this.priceToHeight(this.brickSize), 1);
                    
                    const blockX = renkoBlocks.length * (this.blockWidth + this.spacingBetweenBlocks);
                    
                    console.log(`Block ${renkoBlocks.length}: price=${brickPrice}, y=${y}, height=${height}, x=${blockX}`);
                    
                    renkoBlocks.push({
                        x: blockX,
                        y: direction === 'up' ? y - height : y,
                        width: this.blockWidth,
                        height: height,
                        color: direction === 'up' ? '#00ff00' : '#ff0000',
                        isBullish: direction === 'up',
                        high: Math.max(currentPrice, brickPrice),
                        low: Math.min(currentPrice, brickPrice)
                    });

                    currentPrice = brickPrice;
                }
            }
        }

        console.log('Total Renko blocks:', renkoBlocks.length);
        return renkoBlocks;
    }
}

export function RenkoChart(props: {
    data: CandleDataset[]
    brickSize: number;
    blockWidth?: number;
    spacingBetweenBlocks?: number;
    canvasHeight: number;
    canvasWidth: number;
    colorBullish?: string;
    colorBearish?: string;
    showWicks?: boolean;
}) {
    const allPrices = props.data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);

    console.log('Price range:', minPrice, maxPrice);
    console.log('Canvas size:', props.canvasWidth, props.canvasHeight);

    const blockWidth = props.blockWidth || 20;
    const spacingBetweenBlocks = props.spacingBetweenBlocks || 2;
    const colorBullish = props.colorBullish || '#00ff00';
    const colorBearish = props.colorBearish || '#ff0000';
    const showWicks = props.showWicks ?? false;

    const renkoBuilder = new RenkoBuilder(
        blockWidth,
        spacingBetweenBlocks,
        props.brickSize,
        props.canvasHeight,
        props.canvasWidth,
        minPrice,
        maxPrice
    );

    const renkoBlocks = renkoBuilder.buildRenko(props.data);
    
    console.log('Rendering Renko blocks:', renkoBlocks.length);

    // Если блоков нет, показываем сообщение
    if (renkoBlocks.length === 0) {
        console.warn('No Renko blocks generated! Try smaller brickSize.');
        // Просто возвращаем null или пустой Group
        return null;
    }

    return (
        <Group>
            {renkoBlocks.map((block: RenkoBlock, index: number) => {
                const color = block.isBullish ? colorBullish : colorBearish;
                
                console.log(`Rendering block ${index}: x=${block.x}, y=${block.y}, w=${block.width}, h=${block.height}`);
                
                return (
                    <Group key={`renko-${index}`}>
                        {/* Тело блока */}
                        <Rect
                            x={block.x}
                            y={block.y}
                            width={block.width}
                            height={Math.max(block.height, 1)}
                            color={color}
                        />
                        
                        {/* Контур блока */}
                        <Rect
                            x={block.x}
                            y={block.y}
                            width={block.width}
                            height={Math.max(block.height, 1)}
                            color="black"
                            strokeWidth={0.5}
                            style="stroke"
                        />

                        {/* Свечные тени (опционально) */}
                        {showWicks && (
                            <>
                                <Line
                                    p1={{ x: block.x + block.width / 2, y: renkoBuilder.priceToY(block.high) }}
                                    p2={{ x: block.x + block.width / 2, y: block.y }}
                                    color={color}
                                    strokeWidth={1}
                                />
                                <Line
                                    p1={{ x: block.x + block.width / 2, y: block.y + block.height }}
                                    p2={{ x: block.x + block.width / 2, y: renkoBuilder.priceToY(block.low) }}
                                    color={color}
                                    strokeWidth={1}
                                />
                            </>
                        )}
                    </Group>
                );
            })}
        </Group>
    );
}
