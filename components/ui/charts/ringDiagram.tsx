import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import { YourAsset } from "../../../dto/dto";

type ringDiagramAssets = {
    name: string,
    procent: number
}

export function RingDiagram(props: {
    data: YourAsset[],
    diameter: number,
    height: number,
    backgroundColor: string,
    colors: string[]
}) {
    const total = props.data.reduce((sum, item) => sum + item.qty * item.price_now, 0);
    
    const procentAssetsArray: ringDiagramAssets[] = props.data.map(asset => ({
        name: asset.name.toLowerCase(),
        procent: (asset.qty * asset.price_now / total) * 360,
    }));

    let startAngle = 0;
    
    const segments = procentAssetsArray.map((segment, idx) => {
        const path = Skia.Path.Make();
        const center = props.diameter / 2;
        const radius = props.diameter / 2;
        
        const x = center + radius * Math.cos((startAngle * Math.PI) / 180);
        const y = center + radius * Math.sin((startAngle * Math.PI) / 180);
        
        path.moveTo(center, center);
        path.lineTo(x, y);
        
        const rect = { x: 0, y: 0, width: props.diameter, height: props.diameter };
        path.addArc(rect, startAngle, segment.procent);
        
        path.lineTo(center, center);
        path.close();
        
        const endAngle = startAngle + segment.procent;
        startAngle = endAngle;
        
        return { path, color: props.colors[idx % (props.colors.length || 1)] || props.colors[0] || "blue" };
    });

    
    return (
        <Canvas style={{ 
            width: props.diameter,
            height: props.height, 
            backgroundColor: props.backgroundColor
        }}>
            {segments.map((segment, idx) => (
                <Path key={idx} path={segment.path} color={segment.color} />
            ))}
        </Canvas>
    );
}
