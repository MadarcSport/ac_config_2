import type { OutdoorUnitConfig, RoomConfig } from "@/types/configurator";
import type { DoorWall } from "@/types/configurator";
import type { ClimateProduct } from "@/lib/climateCatalog";

type Point = [number, number, number];

export function getIndoorUnitMount(room: RoomConfig): Point {
  if (room.placement) return room.placement.position;
  return [
    0,
    room.dimensions.height / 100 - 0.25,
    -room.dimensions.width / 200 + 0.12,
  ];
}

export function mount(
  room: RoomConfig,
  product: ClimateProduct,
  wall: DoorWall,
  offset: number,
): NonNullable<RoomConfig["placement"]> {
  const [, height, depth] = product.indoorMm ?? [800, 280, 200];
  const x = room.dimensions.length / 200 - depth / 2000;
  const z = room.dimensions.width / 200 - depth / 2000;
  const y = room.dimensions.height / 100 - height / 2000 - 0.1;
  const positions: Record<DoorWall, Point> = {
    back: [offset, y, -z],
    front: [offset, y, z],
    left: [-x, y, offset],
    right: [x, y, offset],
  };
  return {
    roomId: room.id,
    productId: product.id,
    wall,
    offset,
    position: positions[wall],
    rotationY: {
      back: 0,
      front: Math.PI,
      left: Math.PI / 2,
      right: -Math.PI / 2,
    }[wall],
  };
}

export function getRefrigerantRoutes(
  rooms: RoomConfig[],
  outdoorUnit: OutdoorUnitConfig,
) {
  const [outdoorX, outdoorY, outdoorZ] = outdoorUnit.position;
  const connectionY = outdoorY + 0.45;
  // Include the default floor plate and leave clearance beyond room-derived slabs.
  const rearEdge = rooms.reduce(
    (edge, room) =>
      Math.min(edge, room.position[2] - room.dimensions.width / 200),
    -2.5,
  );
  const riserZ = Math.min(outdoorZ, rearEdge - 1);

  return rooms.map((room) => {
    const [roomX, roomY, roomZ] = room.position;
    const [mountX, mountY, mountZ] = getIndoorUnitMount(room);
    const indoorY = roomY + mountY;
    const wall = room.placement?.wall ?? "back";
    const sideX =
      roomX + (wall === "left" ? -1 : 1) * (room.dimensions.length / 200 + 0.2);
    const approach: Point[] =
      wall === "back"
        ? [[roomX + mountX, indoorY, riserZ]]
        : [
            [sideX, indoorY, riserZ],
            [sideX, indoorY, roomZ + mountZ],
          ];
    if (wall === "front") {
      const frontZ = roomZ + room.dimensions.width / 200 + 0.2;
      approach[1][2] = frontZ;
      approach.push([roomX + mountX, indoorY, frontZ]);
    }

    // Rise outside the floors, then enter horizontally through the mounting wall.
    const corners: Point[] = [
      [outdoorX, connectionY, outdoorZ],
      [outdoorX, connectionY, riserZ],
      [outdoorX, indoorY, riserZ],
      ...approach,
      [roomX + mountX, indoorY, roomZ + mountZ],
    ];
    const points = corners.filter(([x, y, z], index) => {
      const previous = corners[index - 1];
      return (
        !previous || x !== previous[0] || y !== previous[1] || z !== previous[2]
      );
    });
    const lengthMeters = points.slice(1).reduce((total, [x, y, z], index) => {
      const [previousX, previousY, previousZ] = points[index];
      return total + Math.hypot(x - previousX, y - previousY, z - previousZ);
    }, 0);

    return { roomId: room.id, points, lengthMeters };
  });
}
