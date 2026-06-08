import { JSX } from "react";
import { View } from "react-native-reanimated/lib/typescript/Animated";
import { BezierCurve } from "../charts/bezierCurve";
import { CandleChart } from "../charts/candlesChart";
import { OrderBookChart } from "../charts/orderBookChart";
import { RingDiagram } from "../charts/ringDiagram";

enum ItemsType {
    CHART_BLOCK,
    ORDER_BOOK_BLOCK,
    GISTOGRAM_BLOCK,
    RING_DIAGRAMS_BLOCK,
    LINE_BLOCk,
}

const itemChartConfig: Record<ItemsType, { item: () => JSX.Element }> = {
    [ItemsType.CHART_BLOCK]: { item: CandleChart },
    [ItemsType.ORDER_BOOK_BLOCK]: { item: OrderBookChart },
    [ItemsType.GISTOGRAM_BLOCK]: { item: "ну туту скоро будет что-то" },
    [ItemsType.RING_DIAGRAMS_BLOCK]: { item: RingDiagram },
    [ItemsType.LINE_BLOCk]: { item: BezierCurve },
};
type WorkspaceItems = {
    type: ItemsType;
    
}

export function Workspaces(){
    // TODO: заменить на вызов к api
    const charts: WorkspaceItems[] = []
    return (
        <View>
            {charts.map((chart, key: number) => (
                <View key={key}>
                    {chart}
                </View>
            ))
            }
        </View>
    )
}
