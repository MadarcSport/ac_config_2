import type { CoolingEstimateInput } from "./coolingEstimate";
import type { RoomConfig } from "@/types/configurator";

export const fields = {
  wallAreaM2: "Net exposed walls (m²)",
  roofAreaM2: "Exposed roof (m²)",
  areaM2: "Glazing (m²)",
  irradianceWPerM2: "Window sun (W/m²)",
  shadingFactor: "Solar fraction left (0–1)",
  outdoorAirM3PerHour: "Outdoor air (m³/h)",
  internalSensibleW: "Internal sensible (W)",
  internalLatentW: "Internal latent (W)",
  outdoorC: "Outdoor (°C)",
  indoorC: "Indoor (°C)",
  outdoorHumidityGPerKg: "Outdoor humidity (g/kg)",
  indoorHumidityGPerKg: "Indoor humidity (g/kg)",
  wallU: "Wall U",
  roofU: "Roof U",
  u: "Window U",
  g: "Solar g",
};
export type Survey = Partial<Record<keyof typeof fields | "source", string>>;
export type BuildingOverrides = Pick<Survey, "wallU" | "roofU" | "u" | "g">;
export type RoomSurvey = Omit<Survey, keyof BuildingOverrides>;

export function surveyRequest(
  room: RoomConfig | undefined,
  year: string,
  data: Survey,
) {
  if (!room) return { message: "Add a room to estimate cooling." };
  if (!year) return { message: "Enter construction year in Info." };
  const required: (keyof typeof fields)[] = [
    "wallAreaM2",
    "roofAreaM2",
    "areaM2",
    "outdoorAirM3PerHour",
    "internalSensibleW",
    "outdoorC",
    "indoorC",
  ];
  if (Number(data.areaM2) > 0)
    required.push("irradianceWPerM2", "shadingFactor");
  const missing = required
    .filter((key) => !data[key])
    .map((key) => fields[key]);
  if (!data.source?.trim()) missing.push("Design conditions source");
  if (missing.length) return { message: `Missing: ${missing.join(", ")}` };
  const optional = (key: keyof Survey) =>
    data[key] ? Number(data[key]) : undefined;
  const input: CoolingEstimateInput = {
    constructionYear: Number(year),
    climate: {
      outdoorC: Number(data.outdoorC),
      indoorC: Number(data.indoorC),
      outdoorHumidityGPerKg: optional("outdoorHumidityGPerKg"),
      indoorHumidityGPerKg: optional("indoorHumidityGPerKg"),
    },
    rooms: [
      {
        id: room.id,
        name: room.name,
        wallAreaM2: Number(data.wallAreaM2),
        roofAreaM2: Number(data.roofAreaM2),
        wallU: optional("wallU"),
        roofU: optional("roofU"),
        outdoorAirM3PerHour: Number(data.outdoorAirM3PerHour),
        internalSensibleW: Number(data.internalSensibleW),
        internalLatentW: optional("internalLatentW"),
        windows:
          Number(data.areaM2) === 0
            ? []
            : [
                {
                  areaM2: Number(data.areaM2),
                  irradianceWPerM2: Number(data.irradianceWPerM2),
                  shadingFactor: Number(data.shadingFactor),
                  u: optional("u"),
                  g: optional("g"),
                },
              ],
      },
    ],
  };
  return { input };
}
