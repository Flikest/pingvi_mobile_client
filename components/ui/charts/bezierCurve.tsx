import { Canvas, Path, Skia } from "@shopify/react-native-skia";

export function BezierCurve(props: {
  priceArray: number[],
  width: number,
  height: number,
  backgroundColor?: string,
  pathColor?: string,
  paddingX? : number,
  paddingY? : number
}) {
  let bg: string
  let pathColor: string
  let paddingX: number
  let paddingY: number
  !props.backgroundColor ? bg = "#0a0c10" : bg = props.backgroundColor

  !props.pathColor ? pathColor = "#1ebbc0" : pathColor = props.pathColor

  !props.paddingX ? paddingX = 0 : paddingX = props.paddingX;
  !props.paddingY ? paddingY = 60 : paddingY = props.paddingX;

  const { priceArray, width, height } = props;
    
  if (priceArray.length < 2) return null;

  const graphWidth = width - (paddingX * 2);
  const graphHeight = height - (paddingY * 2);
    
  const minPrice = Math.min(...priceArray);
  const maxPrice = Math.max(...priceArray);
  const priceRange = maxPrice - minPrice;
    
  const yPadding = priceRange * 0.05;
  const adjustedMin = minPrice - yPadding;
  const adjustedMax = maxPrice + yPadding;
  const adjustedRange = adjustedMax - adjustedMin;
    
  const scaleX = (index: number) => {
      return paddingX + (index / (priceArray.length - 1)) * graphWidth;
  };
    
  const scaleY = (price: number) => {
      if (adjustedRange === 0) return paddingY + graphHeight / 2;
      return paddingY + graphHeight - ((price - adjustedMin) / adjustedRange) * graphHeight;
  };
    
  const path = Skia.Path.Make();
    
  path.moveTo(scaleX(0), scaleY(priceArray[0]));
    
  for (let i = 1; i < priceArray.length; i++) {
    const prevX = scaleX(i - 1);
    const prevY = scaleY(priceArray[i - 1]);
    const currX = scaleX(i);
    const currY = scaleY(priceArray[i]);
        
    const tension = 0.35;
        
    const cp1x = prevX + (currX - prevX) * tension;
    const cp1y = prevY;
    const cp2x = currX - (currX - prevX) * tension;
    const cp2y = currY;
        
    path.cubicTo(cp1x, cp1y, cp2x, cp2y, currX, currY);
  }
    
  return (
      <Canvas style={{ width, height, backgroundColor: bg }}>
          <Path 
              path={path}
              style="stroke"
              strokeWidth={2.5}
              color={pathColor}
              strokeCap="round"
              strokeJoin="round"
          />
      </Canvas>
  );
}
