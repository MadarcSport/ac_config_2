"use client";

import { useEffect, useState } from "react";
import type { ClimateProduct } from "@/lib/climateCatalog";
import { useConfiguratorStore } from "@/store/useConfiguratorStore";
import { useCooling } from "./Cooling";

export function Equipment() {
  const { rooms, product, chooseProduct, place, prices } =
    useConfiguratorStore();
  const room = rooms[0];
  const { result } = useCooling();
  const capacity = result?.rooms.find((r) => r.id === room.id)
    ?.coolingCapacityKw;
  const total = capacity?.total;
  const [brand, setBrand] = useState("");
  const [all, setAll] = useState(false);
  const [catalog, setCatalog] = useState<{
    products: ClimateProduct[];
    brands: string[];
  }>();
  const [error, setError] = useState("");
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/climate-products", { signal: ctrl.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Catalog unavailable");
        return response.json();
      })
      .then(setCatalog)
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message);
      });
    return () => ctrl.abort();
  }, []);
  const products = catalog?.products
    .filter(
      (p) =>
        (!brand || p.brand === brand) &&
        (all ||
          total == null ||
          (p.nominalCoolingKw !== null && p.nominalCoolingKw >= total)),
    )
    .sort(
      (a, b) =>
        (a.nominalCoolingKw ?? Infinity) - (b.nominalCoolingKw ?? Infinity),
    );
  const wall = room.placement?.wall;
  const limit =
    ((wall === "left" || wall === "right"
      ? room.dimensions.width
      : room.dimensions.length) /
      100 -
      (product?.indoorMm?.[0] ?? 800) / 1000) /
    2;
  return (
    <section className="panel">
      <h2>Monosplit pairing</h2>
      <div className="grid grid-cols-2 rounded-lg bg-blue-50 p-3">
        <div>
          Room {capacity && total == null ? "(sensible only)" : ""}
          <strong className="block">
            {(total ?? capacity?.sensible)?.toFixed(2) ?? "—"} kW
          </strong>
        </div>
        <div>
          Nominal cooling
          <strong className="block">
            {product?.nominalCoolingKw ?? "—"} kW
          </strong>
        </div>
      </div>
      <label>
        Brand
        <select value={brand} onChange={(e) => setBrand(e.target.value)}>
          <option value="">All brands</option>
          {catalog?.brands.map((b) => <option key={b}>{b}</option>)}
        </select>
      </label>
      {total != null ? (
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => setAll(e.target.checked)}
          />{" "}
          Include ratings below demand and unknowns
        </label>
      ) : (
        <p>No shortlist until total demand is known.</p>
      )}
      {products?.length === 0 ? (
        <p role="status">
          No matching pair. Change brand or broaden the shortlist.
        </p>
      ) : products ? (
        <label>
          Choose a pairing
          <select
            value=""
            onChange={(e) => {
              const selected = products.find((p) => p.id === e.target.value);
              if (selected && selected.id !== product?.id)
                chooseProduct(selected);
            }}
          >
            <option value="" disabled>
              {products.length} available
            </option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.brand} {p.indoorRef} + {p.outdoorRef} ·{" "}
                {p.nominalCoolingKw ?? "?"} kW
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>{error || "Loading catalog…"}</p>
      )}
      <p>
        Preliminary shortlist: nominal cooling ≥ total demand, not EU Pdesignc.
        Check site performance, derating and installation constraints before
        selection.
      </p>
      {product && (
        <>
          <h2>
            {product.brand} · {product.range}
          </h2>
          <p>
            {product.indoorRef} + {product.outdoorRef}
          </p>
          <a
            href={product.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-700 underline"
          >
            Technical sheet
          </a>
          <p>
            Heating rating {product.nominalHeatingKw ?? "—"} kW · EU Pdesignc{" "}
            {product.pdesigncKw ?? "—"} kW · Cooling range{" "}
            {product.minCoolingKw ?? "—"}–{product.maxCoolingKw ?? "—"} kW ·
            SEER {product.seer ?? "—"} · SCOP (average) {product.scop ?? "—"} ·{" "}
            SCOP (published) {product.publishedScop ?? "—"} ·{" "}
            {product.refrigerant ?? "Unknown refrigerant"}
          </p>
          {total != null &&
            (product.nominalCoolingKw == null ||
              product.nominalCoolingKw < total) && (
              <strong className="text-amber-800">
                Nominal capacity below demand or unverified.
              </strong>
            )}
          <p>
            Indoor: {product.indoorMm?.join(" × ") ?? "generic"} · Outdoor:{" "}
            {product.outdoorMm?.join(" × ") ?? "generic"} (mm)
          </p>
          <label>
            Mount on wall
            <select
              value={wall ?? ""}
              onChange={(e) =>
                place(
                  (["front", "back", "left", "right"] as const).find(
                    (w) => w === e.target.value,
                  ) ?? null,
                )
              }
            >
              <option value="">Not placed / remove</option>
              {(["front", "back", "left", "right"] as const).map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>
          {wall && (
            <label>
              Unit offset · {room.placement?.offset} m
              <input
                type="range"
                min={-limit}
                max={limit}
                step="0.01"
                value={room.placement?.offset}
                onChange={(e) => place(wall, Number(e.target.value))}
              />
            </label>
          )}
          {(["indoor", "outdoor"] as const).map((key) => (
            <label key={key}>
              {key} price (€ excl. tax)
              <input
                type="number"
                step="0.01"
                min="0"
                value={prices[key]}
                onChange={(e) =>
                  useConfiguratorStore.setState({
                    prices: { ...prices, [key]: e.target.value },
                  })
                }
              />
            </label>
          ))}
          <button className="underline" onClick={() => chooseProduct(null)}>
            Clear pairing
          </button>
        </>
      )}
    </section>
  );
}
