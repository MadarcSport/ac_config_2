"use client";

import { Edges, Text } from "@react-three/drei";

interface IndoorUnitProps {
  label: string;
  size?: [number, number, number] | null;
}

export function IndoorUnit({ label, size }: IndoorUnitProps) {
  return (
    <group>
      <mesh>
        <boxGeometry
          args={
            size
              ? [size[0] / 1000, size[1] / 1000, size[2] / 1000]
              : [0.8, 0.28, 0.2]
          }
        />
        <meshStandardMaterial color="#f8fafc" roughness={0.2} />
        <Edges color="#64748b" />
      </mesh>
      <Text
        position={[0, 0.25, 0]}
        fontSize={0.12}
        color="#0f172a"
        anchorX="center"
      >
        {label}
      </Text>
    </group>
  );
}
