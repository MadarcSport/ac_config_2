"use client";

import Image from "next/image";
import { useState } from "react";
import { useConfiguratorStore } from "@/store/useConfiguratorStore";
import { useCooling, demand } from "./Cooling";
import { snapshotDraft } from "@/lib/quoteDrafts";

const draftKey = "ac-saas:quote:v1";
const euro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});
const money = (amount: number) => Math.round(amount * 100) / 100;

function useProposal() {
  const {
    customerInfo,
    rooms,
    product,
    prices,
    quote,
    catalog,
    outdoorUnit,
    overrides,
  } = useConfiguratorStore();
  const { input, result, message } = useCooling();
  const room = rooms[0];
  if (rooms.length !== 1) return {};
  if (
    !customerInfo.name.trim() ||
    !customerInfo.address.trim() ||
    !customerInfo.postalCode.trim()
  )
    return {
      error:
        "Complete the customer name, site address and postal code in Info.",
    };
  if (!input || !result || result.rooms[0].id !== room.id)
    return { error: message ?? "Estimate unavailable." };
  if (!product || room.placement?.productId !== product.id)
    return { error: "Choose a pairing and mount it on a wall." };
  if (
    !Object.values(prices).every(
      (p) => /^\d+(\.\d{1,2})?$/.test(p) && Number(p) < 1e9,
    )
  )
    return {
      error:
        "Enter both equipment prices in Configuration (up to two decimal places).",
    };
  const rates = catalog.rates;
  if (
    !Object.values(rates).every((r) => Number.isFinite(r) && r >= 0 && r < 1e9)
  )
    return { error: "Check the installation rates in Configuration." };
  const lines = [
    { label: `Indoor · ${product.indoorRef}`, amount: Number(prices.indoor) },
    {
      label: `Outdoor · ${product.outdoorRef}`,
      amount: Number(prices.outdoor),
    },
    {
      label: `Piping & wiring · ${quote.estimatedPipingMeters} m`,
      amount: money(quote.pipingTotal),
    },
    { label: "Installation labour", amount: money(quote.laborTotal) },
  ];
  const subtotal = money(lines.reduce((sum, line) => sum + line.amount, 0));
  const tax = money((subtotal * rates.taxRatePercentage) / 100);
  return {
    proposal: {
      customerInfo,
      room,
      outdoorUnit,
      product,
      survey: { ...overrides, ...room.survey },
      input,
      result,
      rates,
      lines,
      subtotal,
      tax,
      total: money(subtotal + tax),
    },
  };
}

function useHouseProposal() {
  const state = useConfiguratorStore();
  if (!state.rooms.length) return undefined;
  return { kind: "house" as const, configuration: snapshotDraft(state), quote: state.quote };
}

type MonosplitProposal = NonNullable<ReturnType<typeof useProposal>["proposal"]>;
type HouseProposal = NonNullable<ReturnType<typeof useHouseProposal>>;
type Snapshot = (MonosplitProposal | HouseProposal) & {
  capture?: string;
  savedAt?: string;
};

function isHouse(doc: Snapshot): doc is HouseProposal & { capture?: string; savedAt?: string } {
  return "kind" in doc && doc.kind === "house";
}

export function ExportPage({ capture, saveForPdf, cloudPending }: {
  capture?: string;
  saveForPdf?: (proposal: Snapshot) => Promise<boolean>;
  cloudPending?: boolean;
}) {
  const { proposal } = useProposal();
  const house = useHouseProposal();
  const exportable = proposal ?? house;
  const [include, setInclude] = useState(false);
  const [saved, setSaved] = useState<Snapshot>();
  const [notice, setNotice] = useState("");
  const current = exportable && {
    ...exportable,
    capture: include ? capture : undefined,
  };
  const doc = saved ?? current;
  function save() {
    if (!current) return;
    try {
      const snapshot = { ...current, savedAt: new Date().toISOString() };
      localStorage.setItem(draftKey, JSON.stringify(snapshot));
      setSaved(snapshot);
      setNotice("Draft saved in this browser.");
    } catch {
      setNotice(
        "Cannot save locally. Check browser storage or omit the screenshot.",
      );
    }
  }
  function load() {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return setNotice("No local draft found.");
      const data: Snapshot = JSON.parse(raw);
      if (
        !data.savedAt ||
        (isHouse(data)
          ? !data.configuration?.rooms?.length || !data.quote?.roomSizing
          : !data.customerInfo ||
        !data.product ||
        !data.room ||
        !data.result?.rooms?.[0]?.coolingCapacityKw ||
        !Array.isArray(data.lines) ||
        !data.rates)
      )
        throw new Error("Invalid snapshot");
      setSaved(data);
      setNotice("Viewing saved values, not current inputs.");
    } catch {
      setNotice("Could not read the local draft.");
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" }),
    );
    a.download = doc && isHouse(doc) ? "house-configuration.json" : "monosplit-quote.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <section className="flex-1 overflow-auto p-5">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="panel no-print">
          <h2>{saved ? "Browser-local proposal" : "Current proposal"}</h2>
          {saveForPdf && !saved && (
            <p className="text-sm text-slate-600">
              To export a Supabase draft, select it in the header and click Open draft.
            </p>
          )}
          {!saved && !exportable && (
            <p role="status" className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
              <strong>PDF unavailable.</strong> Add a room in Configuration.
            </p>
          )}
          {!saved && current && capture && (
            <label>
              <input
                type="checkbox"
                checked={include}
                onChange={(e) => setInclude(e.target.checked)}
              />{" "}
              Include 3D view
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            {saved ? (
              <button
                className="action"
                onClick={() => {
                  setSaved(undefined);
                  setNotice("");
                }}
              >
                Current proposal
              </button>
            ) : (
              <>
                <button className="action" onClick={save} disabled={!current}>
                  Save / replace local draft
                </button>
                <button className="action" onClick={load}>
                  Open browser-local draft
                </button>
              </>
            )}
            <button className="action" disabled={!doc} onClick={download}>
              Download JSON
            </button>
            <button
              className="action"
              disabled={!doc || cloudPending}
              onClick={async () => {
                if (!doc) return;
                if (saveForPdf && !saved) {
                  const success = await saveForPdf({ ...doc, savedAt: new Date().toISOString() });
                  if (!success) return;
                }
                window.print();
              }}
            >
              {saveForPdf && !saved ? "Save quote & print PDF" : "Print / Save as PDF"}
            </button>
          </div>
          <p role="status">{notice}</p>
        </div>
        {doc && (isHouse(doc) ? <HouseDocument doc={doc} /> : <QuoteDocument doc={doc} />)}
      </div>
    </section>
  );
}

function QuoteDocument({ doc }: { doc: MonosplitProposal & { capture?: string; savedAt?: string } }) {
  const {
    customerInfo: c,
    room,
    product: p,
    result,
    rates,
    lines,
    subtotal,
    tax,
    total,
  } = doc;
  const load = result.rooms[0];
  return (
    <article className="space-y-5 rounded-xl bg-white p-6 text-sm text-slate-800 print:p-0">
      <h1 className="text-2xl font-bold">Reversible AC · Monosplit quote</h1>
      {doc.savedAt && <p>{new Date(doc.savedAt).toLocaleDateString()}</p>}
      <p>
        <strong>{c.name}</strong>
        <br />
        {c.address} · {c.postalCode}
        <br />
        {c.email} {c.phone}
      </p>
      <div>
        <h2 className="text-lg font-bold">{demand(load)}</h2>
        <p>
          {room.dimensions.length} × {room.dimensions.width} ×{" "}
          {room.dimensions.height} cm · {room.placement?.wall} wall
        </p>
        <p>
          {p.brand} {p.range} · Cooling {p.nominalCoolingKw ?? "unknown"} kW ·
          Heating {p.nominalHeatingKw ?? "unknown"} kW
        </p>
      </div>
      <table className="w-full text-left tabular-nums">
        <tbody>
          {[
            ...lines,
            { label: "Subtotal excl. tax", amount: subtotal },
            { label: `Tax (${rates.taxRatePercentage}%)`, amount: tax },
            { label: "Total incl. tax", amount: total },
          ].map((line) => (
            <tr
              key={line.label}
              className="border-b border-slate-200 last:font-bold"
            >
              <td className="py-2">{line.label}</td>
              <td className="text-right">{euro.format(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs">
        Preliminary estimate · {result.method} ·{" "}
        {result.designTemperaturesC.outdoor}°C outside /{" "}
        {result.designTemperaturesC.indoor}°C inside. Calibrate provisional
        coefficients and verify capacity and site constraints before
        installation.
      </p>
      {doc.capture && (
        <Image
          unoptimized
          alt="3D installation preview"
          src={doc.capture}
          width={800}
          height={420}
          className="max-h-64 w-full object-contain"
        />
      )}
    </article>
  );
}

function HouseDocument({ doc }: { doc: HouseProposal & { capture?: string; savedAt?: string } }) {
  const { configuration, quote } = doc;
  const { customerInfo, floors, rooms, product, prices, outdoorUnit } = configuration;
  const outdoor = quote.assignedOutdoorUnit;
  const hasIndicativePricing = outdoor && (outdoor.maxRoomsSupported ?? 1) >= rooms.length &&
    rooms.every((room) => {
      const sizing = quote.roomSizing[room.id];
      return sizing?.unit && sizing.unit.coolingCapacityKw >= sizing.requiredKw;
    }) && Number.isFinite(quote.totalInclTax);
  return (
    <article className="space-y-5 rounded-xl bg-white p-6 text-sm text-slate-800 print:p-0">
      <h1 className="text-2xl font-bold">Reversible AC · House configuration</h1>
      <p>{rooms.length} {rooms.length === 1 ? "room" : "rooms"} · Preliminary installation estimate</p>
      {doc.savedAt && <p>{new Date(doc.savedAt).toLocaleDateString()}</p>}
      <p>
        <strong>{customerInfo.name || "Customer details pending"}</strong><br />
        {customerInfo.address} {customerInfo.postalCode}<br />
        {customerInfo.email} {customerInfo.phone}
      </p>
      {customerInfo.constructionDate && <p>Construction year · {customerInfo.constructionDate}</p>}
      {customerInfo.notes && <p className="whitespace-pre-wrap">{customerInfo.notes}</p>}
      <table className="w-full text-left tabular-nums">
        <thead className="border-b border-slate-300">
          <tr><th>Room and floor</th><th>Dimensions</th><th>Preview load</th><th>Indoor unit preview</th></tr>
        </thead>
        <tbody>
          {rooms.map((room) => {
            const sizing = quote.roomSizing[room.id];
            return (
              <tr key={room.id} className="border-b border-slate-200">
                <td className="py-2"><strong>{room.name}</strong><br />{floors.find((floor) => floor.id === room.floorId)?.name}</td>
                <td>{room.dimensions.length} × {room.dimensions.width} × {room.dimensions.height} cm</td>
                <td>{sizing ? `${sizing.requiredKw.toFixed(2)} kW` : "Pending"}</td>
                <td>{sizing?.unit?.name ?? "Pending"}{room.placement && <><br />Mounting wall · {room.placement.wall}</>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div>
        <h2 className="text-lg font-bold">Installation preview</h2>
        <p>Outdoor unit position · {outdoorUnit.position.map((coordinate) => coordinate.toFixed(2)).join(", ")} m</p>
        <p>Estimated piping · {quote.estimatedPipingMeters} m</p>
        {product && <p>Selected catalog pairing · {product.brand} {product.indoorRef} / {product.outdoorRef}{prices.indoor && prices.outdoor ? ` · entered equipment prices ${prices.indoor} / ${prices.outdoor} EUR` : ""}</p>}
      </div>
      {hasIndicativePricing ? (
        <div>
          <h2 className="text-lg font-bold">Indicative configuration pricing</h2>
          <p>Generic equipment preview · {outdoor.name}. Confirm the equipment combination and capacity before issuing a final quote.</p>
          {product && <p>The estimate uses generic catalog rates. The selected manufacturer pairing and its entered prices are shown separately above.</p>}
          <table className="w-full text-left tabular-nums"><tbody>
            {[
              ["Indoor units", quote.indoorUnitsTotal],
              ["Outdoor unit", quote.outdoorUnitTotal],
              ["Piping and wiring", quote.pipingTotal],
              ["Installation labour", quote.laborTotal],
              ["Subtotal excl. tax", quote.subtotalExclTax],
              ["Tax", quote.taxAmount],
              ["Estimated total incl. tax", quote.totalInclTax],
            ].map(([label, amount]) => (
              <tr key={label} className="border-b border-slate-200 last:font-bold">
                <td className="py-2">{label}</td><td className="text-right">{euro.format(Number(amount))}</td>
              </tr>
            ))}
          </tbody></table>
        </div>
      ) : <p>Pricing pending · the generic equipment preview does not cover this configuration.</p>}
      <p className="text-xs">Room loads are layout previews. Confirm design conditions, actual loads and equipment compatibility for the installation.</p>
      {doc.capture && <Image unoptimized alt="3D house configuration" src={doc.capture} width={800} height={420} className="max-h-64 w-full object-contain" />}
    </article>
  );
}
