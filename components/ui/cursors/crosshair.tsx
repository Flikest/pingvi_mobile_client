import { DashPathEffect, Group, Path, Skia } from "@shopify/react-native-skia";
import { useDerivedValue } from "react-native-reanimated";

export const CrosshairCursor = (props: { 
  x: number,
  y: number, 
  width: number, 
  height: number,
}) => {
  const verticalPath = useDerivedValue(() => {
    const path = Skia.Path.Make();
    const x = typeof props.x === 'object' ? props.x : props.x;
    path.moveTo(x, 0);
    path.lineTo(x, props.height);
    return path;
  });

  const horizontalPath = useDerivedValue(() => {
    const path = Skia.Path.Make();
    path.moveTo(0, props.y);
    path.lineTo(props.width, props.y);
    return path;
  });

  return (
    <Group>
      <Path
        path={verticalPath}
        color="#DFDFDF"
        style="stroke"
        strokeWidth={1}
      >
        <DashPathEffect intervals={[4, 4]} />
      </Path>
      
      <Path
        path={horizontalPath}
        color="#DFDFDF"
        style="stroke"
        strokeWidth={1}
      >
        <DashPathEffect intervals={[4, 4]} />
      </Path>
    </Group>
  );
};
