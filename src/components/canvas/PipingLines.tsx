"use client";

import { Line } from "@react-three/drei";

import { useConfiguratorStore } from "@/store/useConfiguratorStore";
import { getRefrigerantRoutes } from "@/utils/refrigerantRouting";

export function PipingLines() {
  const { rooms, outdoorUnit } = useConfiguratorStore();

  return (
    <group>
      {getRefrigerantRoutes(rooms, outdoorUnit).map(({ roomId, points }) => (
        <Line
          key={roomId}
          points={points}
          color="#ef4444"
          lineWidth={2.5}
          dashed
          dashScale={5}
        />
      ))}
    </group>
  );
}
