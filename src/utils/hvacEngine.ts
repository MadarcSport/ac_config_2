import type { PricingCatalog, UnitPricing } from "@/config/pricingCatalog";
import { estimateCooling } from "@/lib/coolingEstimate";
import type { OutdoorUnitConfig, RoomConfig } from "@/types/configurator";
import { getRefrigerantRoutes } from "@/utils/refrigerantRouting";

export interface QuoteBreakdown {
  roomSizing: Record<string, { requiredKw: number; unit: UnitPricing }>;
  usesDesignHourEstimate: boolean;
  indoorUnitsTotal: number;
  outdoorUnitTotal: number;
  estimatedPipingMeters: number;
  pipingTotal: number;
  laborTotal: number;
  subtotalExclTax: number;
  taxAmount: number;
  totalInclTax: number;
  assignedOutdoorUnit?: UnitPricing;
}

function getConstructionYear(date: string): number | undefined {
  const match = date.trim().match(/^(?:(?:\d{1,2}\/){2})?(\d{4})$/);
  const year = Number(match?.[1]);

  if (year >= 1 && year <= new Date().getUTCFullYear()) return year;
}

function getRequiredKw(
  room: RoomConfig,
  constructionYear: number | undefined,
  topFloorId: string | undefined,
): number {
  const length = room.dimensions.length / 100;
  const width = room.dimensions.width / 100;
  const height = room.dimensions.height / 100;
  const floorArea = length * width;
  const volume = floorArea * height;

  if (constructionYear === undefined) return (volume * 40) / 1000;

  const estimate = estimateCooling({
    constructionYear,
    climate: { outdoorC: 35, indoorC: 26 },
    rooms: [
      {
        id: room.id,
        name: room.name.trim().slice(0, 100) || room.id,
        wallAreaM2: 2 * (length + width) * height,
        roofAreaM2: room.floorId === topFloorId ? floorArea : 0,
        outdoorAirM3PerHour: volume * 0.5,
        internalSensibleW: floorArea * 10,
        windows: [],
      },
    ],
  });

  return estimate.rooms[0].coolingCapacityKw.sensible;
}

function pickIndoorUnit(
  kwRequired: number,
  catalog: PricingCatalog,
): UnitPricing {
  const sorted = [...catalog.indoorUnits].sort(
    (a, b) => a.coolingCapacityKw - b.coolingCapacityKw,
  );

  return (
    sorted.find((unit) => unit.coolingCapacityKw >= kwRequired) ??
    sorted[sorted.length - 1]
  );
}

export function calculateTotalPipingDistance(
  rooms: RoomConfig[],
  outdoorUnit: OutdoorUnitConfig,
): number {
  const totalDistanceMeters = getRefrigerantRoutes(rooms, outdoorUnit).reduce(
    (total, route) => total + route.lengthMeters,
    0,
  );
  return Math.max(5, Math.ceil(totalDistanceMeters));
}

export function generateQuote(
  rooms: RoomConfig[],
  outdoorUnit: OutdoorUnitConfig,
  catalog: PricingCatalog,
  constructionDate = "",
  topFloorId?: string,
): QuoteBreakdown {
  const constructionYear = getConstructionYear(constructionDate);
  const roomSizing: QuoteBreakdown["roomSizing"] = {};
  let indoorUnitsTotal = 0;
  let totalKw = 0;

  rooms.forEach((room) => {
    const kw = getRequiredKw(room, constructionYear, topFloorId);
    totalKw += kw;
    const unit = pickIndoorUnit(kw, catalog);
    roomSizing[room.id] = { requiredKw: kw, unit };
    indoorUnitsTotal += unit.unitCost;
  });

  const roomCount = rooms.length;
  const matchingOutdoor =
    catalog.outdoorUnits.find(
      (outdoor) =>
        (outdoor.maxRoomsSupported ?? 1) >= roomCount &&
        outdoor.coolingCapacityKw >= totalKw * 0.8,
    ) ?? catalog.outdoorUnits[catalog.outdoorUnits.length - 1];

  const outdoorUnitTotal =
    matchingOutdoor && roomCount > 0 ? matchingOutdoor.unitCost : 0;
  const estimatedPipingMeters = calculateTotalPipingDistance(
    rooms,
    outdoorUnit,
  );
  const pipingTotal =
    roomCount > 0
      ? estimatedPipingMeters *
        (catalog.rates.copperPipingPerMeter +
          catalog.rates.electricalWiringPerMeter)
      : 0;
  const laborTotal =
    roomCount > 0
      ? catalog.rates.laborBaseFee +
        roomCount * catalog.rates.laborPerIndoorUnit
      : 0;
  const subtotalExclTax =
    indoorUnitsTotal + outdoorUnitTotal + pipingTotal + laborTotal;
  const taxAmount = (subtotalExclTax * catalog.rates.taxRatePercentage) / 100;

  return {
    roomSizing,
    usesDesignHourEstimate: constructionYear !== undefined,
    indoorUnitsTotal,
    outdoorUnitTotal,
    estimatedPipingMeters: roomCount > 0 ? estimatedPipingMeters : 0,
    pipingTotal,
    laborTotal,
    subtotalExclTax,
    taxAmount,
    totalInclTax: subtotalExclTax + taxAmount,
    assignedOutdoorUnit: matchingOutdoor,
  };
}
