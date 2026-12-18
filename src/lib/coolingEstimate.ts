// Period boundaries follow the French 3CL-DPE guide. These U-values (W/m²K)
// and glazing g-values are provisional Ac-Saas assumptions, not DPE values.
export const profiles = [
  {
    from: 2013,
    label: "2013 onward",
    wall: 0.25,
    roof: 0.16,
    glazing: 1.4,
    g: 0.55,
  },
  {
    from: 2006,
    label: "2006–2012",
    wall: 0.36,
    roof: 0.2,
    glazing: 1.8,
    g: 0.6,
  },
  {
    from: 2001,
    label: "2001–2005",
    wall: 0.45,
    roof: 0.23,
    glazing: 2.4,
    g: 0.65,
  },
  {
    from: 1989,
    label: "1989–2000",
    wall: 0.55,
    roof: 0.25,
    glazing: 2.8,
    g: 0.7,
  },
  {
    from: 1983,
    label: "1983–1988",
    wall: 0.65,
    roof: 0.3,
    glazing: 3.0,
    g: 0.72,
  },
  {
    from: 1978,
    label: "1978–1982",
    wall: 0.85,
    roof: 0.4,
    glazing: 3.3,
    g: 0.73,
  },
  {
    from: 1975,
    label: "1975–1977",
    wall: 1.05,
    roof: 0.55,
    glazing: 5.7,
    g: 0.8,
  },
  {
    from: 1948,
    label: "1948–1974",
    wall: 2.0,
    roof: 2.0,
    glazing: 5.7,
    g: 0.8,
  },
  { from: 1, label: "Before 1948", wall: 1.8, roof: 2.3, glazing: 5.7, g: 0.8 },
];

export interface CoolingEstimateInput {
  constructionYear: number;
  climate: {
    outdoorC: number;
    indoorC: number;
    outdoorHumidityGPerKg?: number;
    indoorHumidityGPerKg?: number;
  };
  rooms: {
    id: string;
    name: string;
    /** Net exposed areas. Exclude glazing from the wall area. */
    wallAreaM2: number;
    roofAreaM2: number;
    wallU?: number;
    roofU?: number;
    /** Combined effective ventilation and infiltration flow. */
    outdoorAirM3PerHour: number;
    internalSensibleW: number;
    internalLatentW?: number;
    windows: {
      areaM2: number;
      /** Irradiance on the window plane at the same design hour. */
      irradianceWPerM2: number;
      u?: number;
      g?: number;
      /** Fraction of solar gain remaining after external shading. */
      shadingFactor?: number;
    }[];
  }[];
}

export class CoolingEstimateInputError extends Error {}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new CoolingEstimateInputError(`${path} must be an object.`);
}

function bounded(
  value: unknown,
  path: string,
  min: number,
  max: number,
): number {
  if (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  ) {
    return value;
  }
  throw new CoolingEstimateInputError(
    `${path} must be a number between ${min} and ${max}.`,
  );
}

function optional(value: unknown, path: string, min: number, max: number) {
  return value === undefined ? undefined : bounded(value, path, min, max);
}

function array(value: unknown, path: string, min: number): unknown[] {
  if (Array.isArray(value) && value.length >= min && value.length <= 50)
    return value;
  throw new CoolingEstimateInputError(
    `${path} must have ${min} to 50 entries.`,
  );
}

export function estimateCooling(input: unknown) {
  const body = record(input, "request");
  const year = bounded(
    body.constructionYear,
    "constructionYear",
    1,
    new Date().getUTCFullYear(),
  );
  if (!Number.isInteger(year))
    throw new CoolingEstimateInputError(
      "constructionYear must be a whole number.",
    );
  const profile = profiles.find(({ from }) => year >= from)!;

  const climate = record(body.climate, "climate");
  const outdoorC = bounded(climate.outdoorC, "climate.outdoorC", -30, 60);
  const indoorC = bounded(climate.indoorC, "climate.indoorC", 10, 40);
  const outdoorHumidity = optional(
    climate.outdoorHumidityGPerKg,
    "climate.outdoorHumidityGPerKg",
    0,
    100,
  );
  const indoorHumidity = optional(
    climate.indoorHumidityGPerKg,
    "climate.indoorHumidityGPerKg",
    0,
    100,
  );
  if ((outdoorHumidity === undefined) !== (indoorHumidity === undefined)) {
    throw new CoolingEstimateInputError(
      `climate.${
        outdoorHumidity === undefined ? "outdoor" : "indoor"
      }HumidityGPerKg is missing. Provide both humidity ratios or omit both.`,
    );
  }
  const deltaC = outdoorC - indoorC;
  const deltaHumidityKgPerKg =
    outdoorHumidity === undefined || indoorHumidity === undefined
      ? null
      : Math.max(0, outdoorHumidity - indoorHumidity) / 1_000;

  const ids = new Set<string>();
  const rooms = array(body.rooms, "rooms", 1).map((value, index) => {
    const path = `rooms[${index}]`;
    const room = record(value, path);
    if (
      typeof room.id !== "string" ||
      !room.id.trim() ||
      ids.has(room.id.trim())
    ) {
      throw new CoolingEstimateInputError(
        `${path}.id must be a unique nonempty string.`,
      );
    }
    ids.add(room.id.trim());
    if (
      typeof room.name !== "string" ||
      !room.name.trim() ||
      room.name.trim().length > 100
    ) {
      throw new CoolingEstimateInputError(
        `${path}.name must contain 1 to 100 characters.`,
      );
    }
    const wallArea = bounded(room.wallAreaM2, `${path}.wallAreaM2`, 0, 5_000);
    const roofArea = bounded(room.roofAreaM2, `${path}.roofAreaM2`, 0, 5_000);
    const wallU =
      optional(room.wallU, `${path}.wallU`, 0.01, 10) ?? profile.wall;
    const roofU =
      optional(room.roofU, `${path}.roofU`, 0.01, 10) ?? profile.roof;
    const airflow = bounded(
      room.outdoorAirM3PerHour,
      `${path}.outdoorAirM3PerHour`,
      0,
      20_000,
    );
    const massFlowKgPerSecond = (airflow * 1.2) / 3_600;
    const internalSensible = bounded(
      room.internalSensibleW,
      `${path}.internalSensibleW`,
      0,
      50_000,
    );
    const internalLatent =
      optional(room.internalLatentW, `${path}.internalLatentW`, 0, 50_000) ??
      null;
    const windows = array(room.windows, `${path}.windows`, 0).map(
      (entry, windowIndex) => {
        const windowPath = `${path}.windows[${windowIndex}]`;
        const window = record(entry, windowPath);
        const area = bounded(window.areaM2, `${windowPath}.areaM2`, 0.01, 500);
        const sun = bounded(
          window.irradianceWPerM2,
          `${windowPath}.irradianceWPerM2`,
          0,
          1_500,
        );
        const u =
          optional(window.u, `${windowPath}.u`, 0.01, 10) ?? profile.glazing;
        const g = optional(window.g, `${windowPath}.g`, 0, 1) ?? profile.g;
        const shade =
          optional(window.shadingFactor, `${windowPath}.shadingFactor`, 0, 1) ??
          1;
        return {
          u,
          g,
          shadingFactor: shade,
          usesDefaultU: window.u === undefined,
          usesDefaultG: window.g === undefined,
          transmissionW: area * u * deltaC,
          solarW: area * sun * g * shade,
        };
      },
    );
    const loadsW = {
      walls: wallArea * wallU * deltaC,
      roof: roofArea * roofU * deltaC,
      windowTransmission: windows.reduce(
        (sum, window) => sum + window.transmissionW,
        0,
      ),
      windowSolar: windows.reduce((sum, window) => sum + window.solarW, 0),
      outdoorAirSensible: massFlowKgPerSecond * 1006 * deltaC,
      internalSensible,
      outdoorAirLatent:
        airflow === 0
          ? 0
          : deltaHumidityKgPerKg === null
            ? null
            : massFlowKgPerSecond * 2_450_000 * deltaHumidityKgPerKg,
      internalLatent,
    };
    const sensibleW = Math.max(
      0,
      loadsW.walls +
        loadsW.roof +
        loadsW.windowTransmission +
        loadsW.windowSolar +
        loadsW.outdoorAirSensible +
        loadsW.internalSensible,
    );
    const latentW =
      loadsW.outdoorAirLatent === null || internalLatent === null
        ? null
        : loadsW.outdoorAirLatent + internalLatent;

    return {
      id: room.id.trim(),
      name: room.name.trim(),
      loadsW,
      coolingCapacityKw: {
        sensible: sensibleW / 1_000,
        latent: latentW === null ? null : latentW / 1_000,
        total: latentW === null ? null : (sensibleW + latentW) / 1_000,
      },
      assumptions: {
        wallU,
        roofU,
        windows,
        usesDefaultWallU: room.wallU === undefined,
        usesDefaultRoofU: room.roofU === undefined,
      },
    };
  });

  return {
    method: "steady-state-design-hour-v2",
    constructionYear: year,
    buildingPeriod: profile.label,
    designTemperaturesC: { outdoor: outdoorC, indoor: indoorC },
    rooms,
    limitations: [
      "Building-period defaults are provisional and require calibration.",
      "Supply site-specific design conditions. This method has no postcode weather lookup.",
      "The model excludes opaque-surface solar gains, thermal storage, thermal bridges, floors and adjacent spaces.",
      "This design-hour estimate is preliminary. Equipment selection requires a full cooling-load calculation.",
    ],
  };
}
