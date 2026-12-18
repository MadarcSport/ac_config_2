"use client";

import { useEffect, useState, createContext, useContext } from "react";
import {
  profiles,
  type estimateCooling,
  type CoolingEstimateInput,
} from "@/lib/coolingEstimate";
import { fields, surveyRequest } from "@/lib/survey";
import type { RoomConfig } from "@/types/configurator";
import { useConfiguratorStore } from "@/store/useConfiguratorStore";

type Result = ReturnType<typeof estimateCooling>;
interface Estimate {
  room?: RoomConfig;
  input?: CoolingEstimateInput;
  result?: Result;
  message?: string;
}
const Context = createContext<Estimate>({});
export const useCooling = () => useContext(Context);

export function CoolingProvider({ children }: { children: React.ReactNode }) {
  const { rooms, selectedRoomId, overrides, customerInfo } = useConfiguratorStore();
  const room = rooms.length === 1 ? rooms[0] : rooms.find((r) => r.id === selectedRoomId);
  const request = surveyRequest(room, customerInfo.constructionDate, {
    ...overrides,
    ...room?.survey,
  });
  const body = request.input && JSON.stringify(request.input);
  const [last, setLast] = useState<Estimate & { body: string }>();
  useEffect(() => {
    if (!body) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/cooling-estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Calculation failed.");
        if (!controller.signal.aborted) setLast({ body, result: data });
      } catch (error) {
        if (!controller.signal.aborted)
          setLast({
            body,
            message:
              error instanceof Error ? error.message : "Calculation failed.",
          });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [body]);
  const value =
    body && body === last?.body
      ? { ...last, input: request.input }
      : { message: request.message ?? "Calculating…" };
  return <Context.Provider value={{ ...value, room }}>{children}</Context.Provider>;
}

export function Profile() {
  const { customerInfo, updateCustomerInfo, overrides, updateOverrides } =
    useConfiguratorStore();
  const year = Number(customerInfo.constructionDate);
  const profile =
    Number.isInteger(year) && year <= new Date().getFullYear()
      ? profiles.find((p) => year >= p.from)
      : undefined;
  const defaults = {
    wallU: profile?.wall,
    roofU: profile?.roof,
    u: profile?.glazing,
    g: profile?.g,
  };
  return (
    <section className="panel md:col-span-2">
      <h2>
        French construction period · {profile?.label ?? "Enter a valid year"}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            "postalCode",
            "wallRenovations",
            "roofRenovations",
            "windowRenovations",
          ] as const
        ).map((key, i) => (
          <label key={key}>
            {
              [
                "Postal code",
                "Wall renovations",
                "Roof renovations",
                "Window renovations",
              ][i]
            }
            <input
              value={customerInfo[key]}
              placeholder="Unknown"
              onChange={(e) => updateCustomerInfo({ [key]: e.target.value })}
            />
          </label>
        ))}
        {(Object.keys(defaults) as (keyof typeof defaults)[]).map((key) => (
          <label key={key}>
            {fields[key]} · default {defaults[key] ?? "—"}
            <input
              type="number"
              step="any"
              value={overrides[key] ?? ""}
              placeholder="Documented override"
              onChange={(e) => updateOverrides({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <p>
        U in W/m²K. Clear an override to use its default. Provisional
        coefficients require calibration before commercial use.
      </p>
    </section>
  );
}

export function SurveyFields({ room }: { room: RoomConfig }) {
  const updateRoomSurvey = useConfiguratorStore((s) => s.updateRoomSurvey);
  const survey = room.survey ?? {};
  return (
    <details open className="panel">
      <summary>Design hour & exposed surfaces · {room.name}</summary>
      <p>
        Manual measurements only. Exclude windows and doors from walls. Enter 0
        for none; blanks mean unknown. Use one equivalent glazing group.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            "wallAreaM2",
            "roofAreaM2",
            "areaM2",
            "irradianceWPerM2",
            "shadingFactor",
            "outdoorAirM3PerHour",
            "internalSensibleW",
            "internalLatentW",
            "outdoorC",
            "indoorC",
            "outdoorHumidityGPerKg",
            "indoorHumidityGPerKg",
          ] as const
        ).map((key) => (
          <label key={key}>
            {fields[key]}
            <input
              type="number"
              step="any"
              placeholder="Unknown"
              value={survey[key] ?? ""}
              onChange={(e) => updateRoomSurvey(room.id, { [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <label>
        Design conditions source (temperature & humidity)
        <input
          placeholder="Site survey / document reference"
          value={survey.source ?? ""}
          onChange={(e) => updateRoomSurvey(room.id, { source: e.target.value })}
        />
      </label>
      <p>
        Supply both humidity ratios and internal latent gains for total cooling.
        No postcode weather lookup.
      </p>
    </details>
  );
}

export function demand(room: Result["rooms"][number]) {
  const { total, sensible } = room.coolingCapacityKw;
  return `${room.name} · Estimated cooling ${(total ?? sensible).toFixed(
    2,
  )} kW${total === null ? " (sensible only)" : ""}`;
}

export function LoadCard() {
  const { message, result, room: activeRoom } = useCooling();
  const selectRoom = useConfiguratorStore((s) => s.selectRoom);
  const room = result?.rooms.find((r) => r.id === activeRoom?.id);
  if (!room || !result) return <p role="status">{message}</p>;
  const { wallU, roofU, windows } = room.assumptions;
  const capacity = room.coolingCapacityKw;
  return (
    <div className="space-y-2">
      <button
        className="font-semibold text-blue-800"
        onClick={() => selectRoom(room.id)}
      >
        {demand(room)}
      </button>
      <details>
        <summary>Breakdown & assumptions</summary>
        <p>
          Sensible {capacity.sensible.toFixed(2)} kW · Latent{" "}
          {capacity.latent?.toFixed(2) ?? "unknown"} kW
        </p>
        {Object.entries(room.loadsW).map(([key, value]) => (
          <div className="flex justify-between" key={key}>
            <span>{key.replace(/([A-Z])/g, " $1")}</span>
            {value === null ? "Unknown" : `${value.toFixed(1)} W`}
          </div>
        ))}
        <p>
          {result.buildingPeriod} · U wall {wallU}, roof {roofU}
          {windows.map(
            (w) => `, glazing ${w.u}, g ${w.g}, shading ${w.shadingFactor}`,
          )}
        </p>
        <p>
          {result.designTemperaturesC.outdoor}°C outside /{" "}
          {result.designTemperaturesC.indoor}°C inside · {activeRoom?.survey?.source}
        </p>
        {result.limitations.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </details>
    </div>
  );
}
