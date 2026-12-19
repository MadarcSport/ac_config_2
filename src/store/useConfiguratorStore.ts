import { create } from "zustand";

import {
  defaultPricingCatalog,
  type PricingCatalog,
} from "@/config/pricingCatalog";
import type {
  CustomerInfo,
  DoorConfig,
  FloorConfig,
  OutdoorUnitConfig,
  RoomConfig,
  RoomDimensions,
} from "@/types/configurator";
import { generateQuote, type QuoteBreakdown } from "@/utils/hvacEngine";
import type { ClimateProduct } from "@/lib/climateCatalog";
import type { BuildingOverrides, RoomSurvey } from "@/lib/survey";
import type { QuoteDraft } from "@/lib/quoteDrafts";
import { mount } from "@/utils/refrigerantRouting";

export const FLOOR_HEIGHT_METERS = 3.2;

interface ConfiguratorState {
  restoreDraft: (draft: QuoteDraft) => void;
  overrides: BuildingOverrides;
  product: ClimateProduct | null;
  prices: { indoor: string; outdoor: string };
  updateOverrides: (changes: BuildingOverrides) => void;
  updateRoomSurvey: (id: string, changes: RoomSurvey) => void;
  chooseProduct: (product: ClimateProduct | null) => void;
  place: (wall: DoorConfig["wall"] | null, offset?: number) => void;
  customerInfo: CustomerInfo;
  floors: FloorConfig[];
  rooms: RoomConfig[];
  outdoorUnit: OutdoorUnitConfig;
  catalog: PricingCatalog;
  quote: QuoteBreakdown;
  selectedFloorId: string;
  selectedRoomId: string | null;
  updateCustomerInfo: (info: Partial<CustomerInfo>) => void;
  addFloor: () => void;
  selectFloor: (id: string) => void;
  addRoom: (
    name: string,
    dimensions: RoomDimensions,
    type?: RoomConfig["type"],
  ) => void;
  updateRoomPosition: (id: string, position: [number, number, number]) => void;
  updateRoomDoor: (id: string, door: DoorConfig) => void;
  removeRoom: (id: string) => void;
  selectRoom: (id: string | null) => void;
  updateOutdoorPosition: (position: [number, number, number]) => void;
  updateCatalog: (newCatalog: PricingCatalog) => void;
  exportProjectJson: () => string;
}

const initialOutdoorUnit: OutdoorUnitConfig = {
  id: "outdoor-unit-1",
  position: [0, 0, -4],
};

const initialFloors: FloorConfig[] = [
  {
    id: "floor-ground",
    name: "Ground Floor",
    level: 0,
    elevation: 0,
  },
];

const initialCustomerInfo: CustomerInfo = {
  postalCode: "",
  wallRenovations: "",
  roofRenovations: "",
  windowRenovations: "",
  name: "",
  address: "",
  phone: "",
  email: "",
  constructionDate: "",
  buildingType: "house",
  notes: "",
};

export const DEFAULT_DOOR: DoorConfig = {
  wall: "front",
  offsetMeters: 0,
  widthMeters: 0.9,
};

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}`;
}

function quoteFor(
  state: ConfiguratorState,
  updates: Partial<ConfiguratorState> = {},
) {
  const { rooms, outdoorUnit, catalog, customerInfo, floors } = {
    ...state,
    ...updates,
  };

  return generateQuote(
    rooms,
    outdoorUnit,
    catalog,
    customerInfo.constructionDate,
    floors.at(-1)?.id,
  );
}

export const useConfiguratorStore = create<ConfiguratorState>((set, get) => ({
  restoreDraft: ({ customerInfo, floors, rooms, outdoorUnit, catalog, overrides,
    product, prices, selectedFloorId, selectedRoomId }) => {
    const draft = { customerInfo, floors, rooms, outdoorUnit, catalog, overrides,
      product, prices, selectedFloorId, selectedRoomId };
    set({ ...draft, quote: quoteFor(get(), draft) });
  },
  overrides: {},
  product: null,
  prices: { indoor: "", outdoor: "" },
  updateOverrides: (changes) =>
    set((state) => ({ overrides: { ...state.overrides, ...changes } })),
  updateRoomSurvey: (id, changes) =>
    set((state) => ({
      rooms: state.rooms.map((room) =>
        room.id === id
          ? { ...room, survey: { ...room.survey, ...changes } }
          : room,
      ),
    })),
  chooseProduct: (product) => {
    get().place(null);
    set({ product, prices: { indoor: "", outdoor: "" } });
  },
  place: (wall, offset = 0) => {
    const { rooms, product } = get();
    const room = rooms[0];
    if (!room) return;
    const placement =
      wall && product ? mount(room, product, wall, offset) : undefined;
    const updated = [{ ...room, placement }, ...rooms.slice(1)];
    set({
      rooms: updated,
      selectedRoomId: room.id,
      quote: quoteFor(get(), { rooms: updated }),
    });
  },
  customerInfo: initialCustomerInfo,
  floors: initialFloors,
  rooms: [],
  outdoorUnit: initialOutdoorUnit,
  catalog: defaultPricingCatalog,
  quote: generateQuote([], initialOutdoorUnit, defaultPricingCatalog),
  selectedFloorId: initialFloors[0].id,
  selectedRoomId: null,

  updateCustomerInfo: (info) => {
    const customerInfo = { ...get().customerInfo, ...info };
    set({
      customerInfo,
      quote:
        info.constructionDate === undefined
          ? get().quote
          : quoteFor(get(), { customerInfo }),
    });
  },

  addFloor: () => {
    const nextLevel = get().floors.length;
    const newFloor: FloorConfig = {
      id: createId("floor"),
      name: nextLevel === 1 ? "First Floor" : `Floor ${nextLevel}`,
      level: nextLevel,
      elevation: nextLevel * FLOOR_HEIGHT_METERS,
    };

    const floors = [...get().floors, newFloor];
    set({
      floors,
      quote: quoteFor(get(), { floors }),
      selectedFloorId: newFloor.id,
      selectedRoomId: null,
    });
  },

  selectFloor: (id) => set({ selectedFloorId: id, selectedRoomId: null }),

  addRoom: (name, dimensions, type = "living_room") => {
    const selectedFloor =
      get().floors.find((floor) => floor.id === get().selectedFloorId) ??
      get().floors[0];
    const floorRoomCount = get().rooms.filter(
      (room) => room.floorId === selectedFloor.id,
    ).length;
    const spacingX = floorRoomCount * 5;
    const newRoom: RoomConfig = {
      id: createId("room"),
      name,
      type,
      floorId: selectedFloor.id,
      dimensions,
      position: [spacingX, selectedFloor.elevation, 0],
      door: DEFAULT_DOOR,
    };
    const updatedRooms = [...get().rooms, newRoom];

    set({
      rooms: updatedRooms,
      selectedRoomId: newRoom.id,
      quote: quoteFor(get(), { rooms: updatedRooms }),
    });
  },

  updateRoomPosition: (id, position) => {
    const updatedRooms = get().rooms.map((room) =>
      room.id === id ? { ...room, position } : room,
    );

    set({
      rooms: updatedRooms,
      quote: quoteFor(get(), { rooms: updatedRooms }),
    });
  },

  updateRoomDoor: (id, door) => {
    const updatedRooms = get().rooms.map((room) =>
      room.id === id ? { ...room, door } : room,
    );

    set({ rooms: updatedRooms });
  },

  removeRoom: (id) => {
    const updatedRooms = get().rooms.filter((room) => room.id !== id);

    set({
      ...(get().rooms[0]?.id === id
        ? { product: null, prices: { indoor: "", outdoor: "" } }
        : {}),
      rooms: updatedRooms,
      selectedRoomId: get().selectedRoomId === id ? null : get().selectedRoomId,
      quote: quoteFor(get(), { rooms: updatedRooms }),
    });
  },

  selectRoom: (id) => {
    const selectedRoom = get().rooms.find((room) => room.id === id);

    set({
      selectedRoomId: id,
      selectedFloorId: selectedRoom?.floorId ?? get().selectedFloorId,
    });
  },

  updateOutdoorPosition: (position) => {
    const outdoorUnit = { ...get().outdoorUnit, position };

    set({
      outdoorUnit,
      quote: quoteFor(get(), { outdoorUnit }),
    });
  },

  updateCatalog: (newCatalog) => {
    set({
      catalog: newCatalog,
      quote: quoteFor(get(), { catalog: newCatalog }),
    });
  },

  exportProjectJson: () => {
    const { customerInfo, floors, rooms, outdoorUnit } = get();

    return JSON.stringify(
      {
        metadata: {
          projectId: createId("project"),
          projectName: "HVAC Configurator Layout",
          sellerId: "seller-demo",
          clientName: customerInfo.name || "Client",
          createdAt: new Date().toISOString(),
        },
        customerInfo,
        layout: { floors, rooms, outdoorUnit },
      },
      null,
      2,
    );
  },
}));
