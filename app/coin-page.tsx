import { CandleChart, CandleDataset } from "@/components/ui/charts/skiaCandle";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";


const candles: CandleDataset[] = [
  {
    time: "2024-01-02T10:00:00",
    open: 100.0,
    close: 102.5,
    high: 103.0,
    low: 99.8
  },
  {
    time: "2024-01-02T10:00:00",
    open: 100.0,
    close: 102.5,
    high: 103.0,
    low: 99.8
  },
  {
    time: "2024-01-02T10:30:00",
    open: 102.0,
    close: 101.8,
    high: 103.2,
    low: 101.0
  },
  {
    time: "2024-01-02T11:00:00",
    open: 101.8,
    close: 103.5,
    high: 104.1,
    low: 101.5
  },
  {
    time: "2024-01-02T11:30:00",
    open: 103.5,
    close: 102.0,
    high: 104.0,
    low: 101.8
  },
  {
    time: "2024-01-02T12:00:00",
    open: 102.0,
    close: 104.2,
    high: 105.0,
    low: 101.5
  },
  {
    time: "2024-01-02T12:30:00",
    open: 104.2,
    close: 103.0,
    high: 105.5,
    low: 102.8
  },
  {
    time: "2024-01-02T13:00:00",
    open: 103.0,
    close: 105.0,
    high: 106.0,
    low: 102.5
  },
  {
    time: "2024-01-02T13:30:00",
    open: 105.0,
    close: 104.0,
    high: 105.8,
    low: 103.5
  },
  {
    time: "2024-01-02T14:00:00",
    open: 104.0,
    close: 106.5,
    high: 107.2,
    low: 103.8
  },
  {
    time: "2024-01-02T14:30:00",
    open: 106.5,
    close: 105.2,
    high: 107.0,
    low: 104.8
  },
  {
    time: "2024-01-03T10:00:00",
    open: 105.2,
    close: 107.0,
    high: 108.5,
    low: 104.5
  },
  {
    time: "2024-01-03T10:30:00",
    open: 107.0,
    close: 106.0,
    high: 107.8,
    low: 105.2
  },
  {
    time: "2024-01-03T11:00:00",
    open: 106.0,
    close: 108.5,
    high: 109.0,
    low: 105.5
  },
  {
    time: "2024-01-03T11:30:00",
    open: 108.5,
    close: 107.2,
    high: 109.2,
    low: 106.8
  },
  {
    time: "2024-01-03T12:00:00",
    open: 107.2,
    close: 109.0,
    high: 110.0,
    low: 106.5
  },
  {
    time: "2024-01-03T12:30:00",
    open: 109.0,
    close: 108.0,
    high: 110.5,
    low: 107.5
  },
  {
    time: "2024-01-03T13:00:00",
    open: 108.0,
    close: 110.5,
    high: 111.0,
    low: 107.0
  },
  {
    time: "2024-01-03T13:30:00",
    open: 110.5,
    close: 109.5,
    high: 111.2,
    low: 109.0
  },
  {
    time: "2024-01-03T14:00:00",
    open: 109.5,
    close: 111.8,
    high: 112.5,
    low: 108.8
  },
  {
    time: "2024-01-03T14:30:00",
    open: 111.8,
    close: 110.2,
    high: 112.0,
    low: 109.8
  },
  {
    time: "2024-01-04T10:00:00",
    open: 110.2,
    close: 112.0,
    high: 113.0,
    low: 109.5
  },
  {
    time: "2024-01-04T10:30:00",
    open: 112.0,
    close: 111.0,
    high: 112.8,
    low: 110.2
  },
  {
    time: "2024-01-04T11:00:00",
    open: 111.0,
    close: 113.5,
    high: 114.0,
    low: 110.5
  },
  {
    time: "2024-01-04T11:30:00",
    open: 113.5,
    close: 112.2,
    high: 114.2,
    low: 111.8
  },
  {
    time: "2024-01-04T12:00:00",
    open: 112.2,
    close: 114.0,
    high: 115.0,
    low: 111.5
  },
  {
    time: "2024-01-04T12:30:00",
    open: 114.0,
    close: 113.0,
    high: 115.5,
    low: 112.5
  },
  {
    time: "2024-01-04T13:00:00",
    open: 113.0,
    close: 115.5,
    high: 116.0,
    low: 112.0
  },
  {
    time: "2024-01-04T13:30:00",
    open: 115.5,
    close: 114.5,
    high: 116.2,
    low: 114.0
  },
  {
    time: "2024-01-04T14:00:00",
    open: 114.5,
    close: 116.8,
    high: 117.5,
    low: 113.8
  },
  {
    time: "2024-01-04T14:30:00",
    open: 116.8,
    close: 115.2,
    high: 117.0,
    low: 114.8
  },
  {
    time: "2024-01-02T10:30:00",
    open: 102.0,
    close: 101.8,
    high: 103.2,
    low: 101.0
  },
  {
    time: "2024-01-02T11:00:00",
    open: 101.8,
    close: 103.5,
    high: 104.1,
    low: 101.5
  },
  {
    time: "2024-01-02T11:30:00",
    open: 103.5,
    close: 102.0,
    high: 104.0,
    low: 101.8
  },
  {
    time: "2024-01-02T12:00:00",
    open: 102.0,
    close: 104.2,
    high: 105.0,
    low: 101.5
  },
  {
    time: "2024-01-02T12:30:00",
    open: 104.2,
    close: 103.0,
    high: 105.5,
    low: 102.8
  },
  {
    time: "2024-01-02T13:00:00",
    open: 103.0,
    close: 105.0,
    high: 106.0,
    low: 102.5
  },
  {
    time: "2024-01-02T13:30:00",
    open: 105.0,
    close: 104.0,
    high: 105.8,
    low: 103.5
  },
  {
    time: "2024-01-02T14:00:00",
    open: 104.0,
    close: 106.5,
    high: 107.2,
    low: 103.8
  },
  {
    time: "2024-01-02T14:30:00",
    open: 106.5,
    close: 105.2,
    high: 107.0,
    low: 104.8
  },
  {
    time: "2024-01-03T10:00:00",
    open: 105.2,
    close: 107.0,
    high: 108.5,
    low: 104.5
  },
  {
    time: "2024-01-03T10:30:00",
    open: 107.0,
    close: 106.0,
    high: 107.8,
    low: 105.2
  },
  {
    time: "2024-01-03T11:00:00",
    open: 106.0,
    close: 108.5,
    high: 109.0,
    low: 105.5
  },
  {
    time: "2024-01-03T11:30:00",
    open: 108.5,
    close: 107.2,
    high: 109.2,
    low: 106.8
  },
  {
    time: "2024-01-03T12:00:00",
    open: 107.2,
    close: 109.0,
    high: 110.0,
    low: 106.5
  },
  {
    time: "2024-01-03T12:30:00",
    open: 109.0,
    close: 108.0,
    high: 110.5,
    low: 107.5
  },
  {
    time: "2024-01-03T13:00:00",
    open: 108.0,
    close: 110.5,
    high: 111.0,
    low: 107.0
  },
  {
    time: "2024-01-03T13:30:00",
    open: 110.5,
    close: 109.5,
    high: 111.2,
    low: 109.0
  },
  {
    time: "2024-01-03T14:00:00",
    open: 109.5,
    close: 111.8,
    high: 112.5,
    low: 108.8
  },
  {
    time: "2024-01-03T14:30:00",
    open: 111.8,
    close: 110.2,
    high: 112.0,
    low: 109.8
  },
  {
    time: "2024-01-04T10:00:00",
    open: 110.2,
    close: 112.0,
    high: 113.0,
    low: 109.5
  },
  {
    time: "2024-01-04T10:30:00",
    open: 112.0,
    close: 111.0,
    high: 112.8,
    low: 110.2
  },
  {
    time: "2024-01-04T11:00:00",
    open: 111.0,
    close: 113.5,
    high: 114.0,
    low: 110.5
  },
  {
    time: "2024-01-04T11:30:00",
    open: 113.5,
    close: 112.2,
    high: 114.2,
    low: 111.8
  },
  {
    time: "2024-01-04T12:00:00",
    open: 112.2,
    close: 114.0,
    high: 115.0,
    low: 111.5
  },
  {
    time: "2024-01-04T12:30:00",
    open: 114.0,
    close: 113.0,
    high: 115.5,
    low: 112.5
  },
  {
    time: "2024-01-04T13:00:00",
    open: 113.0,
    close: 115.5,
    high: 116.0,
    low: 112.0
  },
  {
    time: "2024-01-04T13:30:00",
    open: 115.5,
    close: 114.5,
    high: 116.2,
    low: 114.0
  },
  {
    time: "2024-01-04T14:00:00",
    open: 114.5,
    close: 116.8,
    high: 117.5,
    low: 113.8
  },
  {
    time: "2024-01-04T14:30:00",
    open: 116.8,
    close: 115.2,
    high: 117.0,
    low: 114.8
  },
  {
    time: "2024-01-02T10:00:00",
    open: 100.0,
    close: 102.5,
    high: 103.0,
    low: 99.8
  },
  {
    time: "2024-01-02T10:30:00",
    open: 102.0,
    close: 101.8,
    high: 103.2,
    low: 101.0
  },
  {
    time: "2024-01-02T11:00:00",
    open: 101.8,
    close: 103.5,
    high: 104.1,
    low: 101.5
  },
  {
    time: "2024-01-02T11:30:00",
    open: 103.5,
    close: 102.0,
    high: 104.0,
    low: 101.8
  },
  {
    time: "2024-01-02T12:00:00",
    open: 102.0,
    close: 104.2,
    high: 105.0,
    low: 101.5
  },
  {
    time: "2024-01-02T12:30:00",
    open: 104.2,
    close: 103.0,
    high: 105.5,
    low: 102.8
  },
  {
    time: "2024-01-02T13:00:00",
    open: 103.0,
    close: 105.0,
    high: 106.0,
    low: 102.5
  },
  {
    time: "2024-01-02T13:30:00",
    open: 105.0,
    close: 104.0,
    high: 105.8,
    low: 103.5
  },
  {
    time: "2024-01-02T14:00:00",
    open: 104.0,
    close: 106.5,
    high: 107.2,
    low: 103.8
  },
  {
    time: "2024-01-02T14:30:00",
    open: 106.5,
    close: 105.2,
    high: 107.0,
    low: 104.8
  },
  {
    time: "2024-01-03T10:00:00",
    open: 105.2,
    close: 107.0,
    high: 108.5,
    low: 104.5
  },
  {
    time: "2024-01-03T10:30:00",
    open: 107.0,
    close: 106.0,
    high: 107.8,
    low: 105.2
  },
  {
    time: "2024-01-03T11:00:00",
    open: 106.0,
    close: 108.5,
    high: 109.0,
    low: 105.5
  },
  {
    time: "2024-01-03T11:30:00",
    open: 108.5,
    close: 107.2,
    high: 109.2,
    low: 106.8
  },
  {
    time: "2024-01-03T12:00:00",
    open: 107.2,
    close: 109.0,
    high: 110.0,
    low: 106.5
  },
  {
    time: "2024-01-03T12:30:00",
    open: 109.0,
    close: 108.0,
    high: 110.5,
    low: 107.5
  },
  {
    time: "2024-01-03T13:00:00",
    open: 108.0,
    close: 110.5,
    high: 111.0,
    low: 107.0
  },
  {
    time: "2024-01-03T13:30:00",
    open: 110.5,
    close: 109.5,
    high: 111.2,
    low: 109.0
  },
  {
    time: "2024-01-03T14:00:00",
    open: 109.5,
    close: 111.8,
    high: 112.5,
    low: 108.8
  },
  {
    time: "2024-01-03T14:30:00",
    open: 111.8,
    close: 110.2,
    high: 112.0,
    low: 109.8
  },
  {
    time: "2024-01-04T10:00:00",
    open: 110.2,
    close: 112.0,
    high: 113.0,
    low: 109.5
  },
  {
    time: "2024-01-04T10:30:00",
    open: 112.0,
    close: 111.0,
    high: 112.8,
    low: 110.2
  },
  {
    time: "2024-01-04T11:00:00",
    open: 111.0,
    close: 113.5,
    high: 114.0,
    low: 110.5
  },
  {
    time: "2024-01-04T11:30:00",
    open: 113.5,
    close: 112.2,
    high: 114.2,
    low: 111.8
  },
  {
    time: "2024-01-04T12:00:00",
    open: 112.2,
    close: 114.0,
    high: 115.0,
    low: 111.5
  },
  {
    time: "2024-01-04T12:30:00",
    open: 114.0,
    close: 113.0,
    high: 115.5,
    low: 112.5
  },
  {
    time: "2024-01-04T13:00:00",
    open: 113.0,
    close: 115.5,
    high: 116.0,
    low: 112.0
  },
  {
    time: "2024-01-04T13:30:00",
    open: 115.5,
    close: 114.5,
    high: 116.2,
    low: 114.0
  },
  {
    time: "2024-01-04T14:00:00",
    open: 114.5,
    close: 116.8,
    high: 117.5,
    low: 113.8
  },
  {
    time: "2024-01-04T14:30:00",
    open: 116.8,
    close: 115.2,
    high: 117.0,
    low: 114.8
  },
  {
    time: "2024-01-02T10:30:00",
    open: 102.0,
    close: 101.8,
    high: 103.2,
    low: 101.0
  },
  {
    time: "2024-01-02T11:00:00",
    open: 101.8,
    close: 103.5,
    high: 104.1,
    low: 101.5
  },
  {
    time: "2024-01-02T11:30:00",
    open: 103.5,
    close: 102.0,
    high: 104.0,
    low: 101.8
  },
  {
    time: "2024-01-02T12:00:00",
    open: 102.0,
    close: 104.2,
    high: 105.0,
    low: 101.5
  },
  {
    time: "2024-01-02T12:30:00",
    open: 104.2,
    close: 103.0,
    high: 105.5,
    low: 102.8
  },
  {
    time: "2024-01-02T13:00:00",
    open: 103.0,
    close: 105.0,
    high: 106.0,
    low: 102.5
  },
  {
    time: "2024-01-02T13:30:00",
    open: 105.0,
    close: 104.0,
    high: 105.8,
    low: 103.5
  },
  {
    time: "2024-01-02T14:00:00",
    open: 104.0,
    close: 106.5,
    high: 107.2,
    low: 103.8
  },
  {
    time: "2024-01-02T14:30:00",
    open: 106.5,
    close: 105.2,
    high: 107.0,
    low: 104.8
  },
  {
    time: "2024-01-03T10:00:00",
    open: 105.2,
    close: 107.0,
    high: 108.5,
    low: 104.5
  },
  {
    time: "2024-01-03T10:30:00",
    open: 107.0,
    close: 106.0,
    high: 107.8,
    low: 105.2
  },
  {
    time: "2024-01-03T11:00:00",
    open: 106.0,
    close: 108.5,
    high: 109.0,
    low: 105.5
  },
  {
    time: "2024-01-03T11:30:00",
    open: 108.5,
    close: 107.2,
    high: 109.2,
    low: 106.8
  },
  {
    time: "2024-01-03T12:00:00",
    open: 107.2,
    close: 109.0,
    high: 110.0,
    low: 106.5
  },
  {
    time: "2024-01-03T12:30:00",
    open: 109.0,
    close: 108.0,
    high: 110.5,
    low: 107.5
  },
  {
    time: "2024-01-03T13:00:00",
    open: 108.0,
    close: 110.5,
    high: 111.0,
    low: 107.0
  },
  {
    time: "2024-01-03T13:30:00",
    open: 110.5,
    close: 109.5,
    high: 111.2,
    low: 109.0
  },
  {
    time: "2024-01-03T14:00:00",
    open: 109.5,
    close: 111.8,
    high: 112.5,
    low: 108.8
  },
  {
    time: "2024-01-03T14:30:00",
    open: 111.8,
    close: 110.2,
    high: 112.0,
    low: 109.8
  },
  {
    time: "2024-01-04T10:00:00",
    open: 110.2,
    close: 112.0,
    high: 113.0,
    low: 109.5
  },
  {
    time: "2024-01-04T10:30:00",
    open: 112.0,
    close: 111.0,
    high: 112.8,
    low: 110.2
  },
  {
    time: "2024-01-04T11:00:00",
    open: 111.0,
    close: 113.5,
    high: 114.0,
    low: 110.5
  },
  {
    time: "2024-01-04T11:30:00",
    open: 113.5,
    close: 112.2,
    high: 114.2,
    low: 111.8
  },
  {
    time: "2024-01-04T12:00:00",
    open: 112.2,
    close: 114.0,
    high: 115.0,
    low: 111.5
  },
  {
    time: "2024-01-04T12:30:00",
    open: 114.0,
    close: 113.0,
    high: 115.5,
    low: 112.5
  },
  {
    time: "2024-01-04T13:00:00",
    open: 113.0,
    close: 115.5,
    high: 116.0,
    low: 112.0
  },
  {
    time: "2024-01-04T13:30:00",
    open: 115.5,
    close: 114.5,
    high: 116.2,
    low: 114.0
  },
  {
    time: "2024-01-04T14:00:00",
    open: 114.5,
    close: 116.8,
    high: 117.5,
    low: 113.8
  },
  {
    time: "2024-01-04T14:30:00",
    open: 116.8,
    close: 115.2,
    high: 117.0,
    low: 114.8
  },
  {
    time: "2024-01-02T10:30:00",
    open: 102.0,
    close: 101.8,
    high: 103.2,
    low: 101.0
  },
  {
    time: "2024-01-02T11:00:00",
    open: 101.8,
    close: 103.5,
    high: 104.1,
    low: 101.5
  },
  {
    time: "2024-01-02T11:30:00",
    open: 103.5,
    close: 102.0,
    high: 104.0,
    low: 101.8
  },
  {
    time: "2024-01-02T12:00:00",
    open: 102.0,
    close: 104.2,
    high: 105.0,
    low: 101.5
  },
  {
    time: "2024-01-02T12:30:00",
    open: 104.2,
    close: 103.0,
    high: 105.5,
    low: 102.8
  },
  {
    time: "2024-01-02T13:00:00",
    open: 103.0,
    close: 105.0,
    high: 106.0,
    low: 102.5
  },
  {
    time: "2024-01-02T13:30:00",
    open: 105.0,
    close: 104.0,
    high: 105.8,
    low: 103.5
  },
  {
    time: "2024-01-02T14:00:00",
    open: 104.0,
    close: 106.5,
    high: 107.2,
    low: 103.8
  },
  {
    time: "2024-01-02T14:30:00",
    open: 106.5,
    close: 105.2,
    high: 107.0,
    low: 104.8
  },
  {
    time: "2024-01-03T10:00:00",
    open: 105.2,
    close: 107.0,
    high: 108.5,
    low: 104.5
  },
  {
    time: "2024-01-03T10:30:00",
    open: 107.0,
    close: 106.0,
    high: 107.8,
    low: 105.2
  },
  {
    time: "2024-01-03T11:00:00",
    open: 106.0,
    close: 108.5,
    high: 109.0,
    low: 105.5
  },
  {
    time: "2024-01-03T11:30:00",
    open: 108.5,
    close: 107.2,
    high: 109.2,
    low: 106.8
  },
  {
    time: "2024-01-03T12:00:00",
    open: 107.2,
    close: 109.0,
    high: 110.0,
    low: 106.5
  },
  {
    time: "2024-01-03T12:30:00",
    open: 109.0,
    close: 108.0,
    high: 110.5,
    low: 107.5
  },
  {
    time: "2024-01-03T13:00:00",
    open: 108.0,
    close: 110.5,
    high: 111.0,
    low: 107.0
  },
  {
    time: "2024-01-03T13:30:00",
    open: 110.5,
    close: 109.5,
    high: 111.2,
    low: 109.0
  },
  {
    time: "2024-01-03T14:00:00",
    open: 109.5,
    close: 111.8,
    high: 112.5,
    low: 108.8
  },
  {
    time: "2024-01-03T14:30:00",
    open: 111.8,
    close: 110.2,
    high: 112.0,
    low: 109.8
  },
  {
    time: "2024-01-04T10:00:00",
    open: 110.2,
    close: 112.0,
    high: 113.0,
    low: 109.5
  },
  {
    time: "2024-01-04T10:30:00",
    open: 112.0,
    close: 111.0,
    high: 112.8,
    low: 110.2
  },
  {
    time: "2024-01-04T11:00:00",
    open: 111.0,
    close: 113.5,
    high: 114.0,
    low: 110.5
  },
  {
    time: "2024-01-04T11:30:00",
    open: 113.5,
    close: 112.2,
    high: 114.2,
    low: 111.8
  },
  {
    time: "2024-01-04T12:00:00",
    open: 112.2,
    close: 114.0,
    high: 115.0,
    low: 111.5
  },
  {
    time: "2024-01-04T12:30:00",
    open: 114.0,
    close: 113.0,
    high: 115.5,
    low: 112.5
  },
  {
    time: "2024-01-04T13:00:00",
    open: 113.0,
    close: 115.5,
    high: 116.0,
    low: 112.0
  },
  {
    time: "2024-01-04T13:30:00",
    open: 115.5,
    close: 114.5,
    high: 116.2,
    low: 114.0
  },
  {
    time: "2024-01-04T14:00:00",
    open: 114.5,
    close: 116.8,
    high: 117.5,
    low: 113.8
  },
  {
    time: "2024-01-04T14:30:00",
    open: 116.8,
    close: 115.2,
    high: 117.0,
    low: 114.8
  },
  {
    time: "2024-01-02T10:30:00",
    open: 102.0,
    close: 101.8,
    high: 103.2,
    low: 101.0
  },
  {
    time: "2024-01-02T11:00:00",
    open: 101.8,
    close: 103.5,
    high: 104.1,
    low: 101.5
  },
  {
    time: "2024-01-02T11:30:00",
    open: 103.5,
    close: 102.0,
    high: 104.0,
    low: 101.8
  },
  {
    time: "2024-01-02T12:00:00",
    open: 102.0,
    close: 104.2,
    high: 105.0,
    low: 101.5
  },
  {
    time: "2024-01-02T12:30:00",
    open: 104.2,
    close: 103.0,
    high: 105.5,
    low: 102.8
  },
  {
    time: "2024-01-02T13:00:00",
    open: 103.0,
    close: 105.0,
    high: 106.0,
    low: 102.5
  },
  {
    time: "2024-01-02T13:30:00",
    open: 105.0,
    close: 104.0,
    high: 105.8,
    low: 103.5
  },
  {
    time: "2024-01-02T14:00:00",
    open: 104.0,
    close: 106.5,
    high: 107.2,
    low: 103.8
  },
  {
    time: "2024-01-02T14:30:00",
    open: 106.5,
    close: 105.2,
    high: 107.0,
    low: 104.8
  },
  {
    time: "2024-01-03T10:00:00",
    open: 105.2,
    close: 107.0,
    high: 108.5,
    low: 104.5
  },
  {
    time: "2024-01-03T10:30:00",
    open: 107.0,
    close: 106.0,
    high: 107.8,
    low: 105.2
  },
  {
    time: "2024-01-03T11:00:00",
    open: 106.0,
    close: 108.5,
    high: 109.0,
    low: 105.5
  },
  {
    time: "2024-01-03T11:30:00",
    open: 108.5,
    close: 107.2,
    high: 109.2,
    low: 106.8
  },
  {
    time: "2024-01-03T12:00:00",
    open: 107.2,
    close: 109.0,
    high: 110.0,
    low: 106.5
  },
  {
    time: "2024-01-03T12:30:00",
    open: 109.0,
    close: 108.0,
    high: 110.5,
    low: 107.5
  },
  {
    time: "2024-01-03T13:00:00",
    open: 108.0,
    close: 110.5,
    high: 111.0,
    low: 107.0
  },
  {
    time: "2024-01-03T13:30:00",
    open: 110.5,
    close: 109.5,
    high: 111.2,
    low: 109.0
  },
  {
    time: "2024-01-03T14:00:00",
    open: 109.5,
    close: 111.8,
    high: 112.5,
    low: 108.8
  },
  {
    time: "2024-01-03T14:30:00",
    open: 111.8,
    close: 110.2,
    high: 112.0,
    low: 109.8
  },
  {
    time: "2024-01-04T10:00:00",
    open: 110.2,
    close: 112.0,
    high: 113.0,
    low: 109.5
  },
  {
    time: "2024-01-04T10:30:00",
    open: 112.0,
    close: 111.0,
    high: 112.8,
    low: 110.2
  },
  {
    time: "2024-01-04T11:00:00",
    open: 111.0,
    close: 113.5,
    high: 114.0,
    low: 110.5
  },
  {
    time: "2024-01-04T11:30:00",
    open: 113.5,
    close: 112.2,
    high: 114.2,
    low: 111.8
  },
  {
    time: "2024-01-04T12:00:00",
    open: 112.2,
    close: 114.0,
    high: 115.0,
    low: 111.5
  },
  {
    time: "2024-01-04T12:30:00",
    open: 114.0,
    close: 113.0,
    high: 115.5,
    low: 112.5
  },
  {
    time: "2024-01-04T13:00:00",
    open: 113.0,
    close: 115.5,
    high: 116.0,
    low: 112.0
  },
  {
    time: "2024-01-04T13:30:00",
    open: 115.5,
    close: 114.5,
    high: 116.2,
    low: 114.0
  },
  {
    time: "2024-01-04T14:00:00",
    open: 114.5,
    close: 239.8,
    high: 250.5,
    low: 113.8
  },
  {
    time: "2024-01-04T14:30:00",
    open: 239.9,
    close: 105.2,
    high: 250.0,
    low: 19.8
  }
]


const styles = StyleSheet.create({
    container: {
        alignSelf: "center",
        width: "90%",
        height: 300,
        marginTop: "50%"
    }
})


const CoinPage = () => {
    return (
        <GestureHandlerRootView>
          <CandleChart data={candles}/>
        </GestureHandlerRootView>
    );
}

export default CoinPage;
