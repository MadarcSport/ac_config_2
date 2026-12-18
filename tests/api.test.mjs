import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const estimate = (body) =>
  fetch(`${base}/api/cooling-estimate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
const catalog = (query) => fetch(`${base}/api/climate-products?${query}`);
const request = {
  constructionYear: 1996,
  climate: { outdoorC: 35, indoorC: 25 },
  rooms: [{
    id: "salon", name: "Salon", wallAreaM2: 20, wallU: 0.22, roofAreaM2: 12,
    outdoorAirM3PerHour: 60, internalSensibleW: 300, internalLatentW: 100,
    windows: [{areaM2: 3, irradianceWPerM2: 400, shadingFactor: 0.7}],
  }],
};

test("invalid requests return 400 and name the incorrect field", async () => {
  assert.equal((await estimate("{")).status, 400);
  const bad = structuredClone(request);
  bad.rooms[0].wallAreaM2 = -1;
  const response = await estimate(JSON.stringify(bad));
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /rooms\[0\]\.wallAreaM2/);
  for (const query of ["minCoolingKw=oops", "minCoolingKw=5&maxCoolingKw=2"]) {
    assert.equal((await catalog(query)).status, 400);
  }
});

test("incomplete humidity keeps sensible gains but not total load", async () => {
  const result = await (await estimate(JSON.stringify(request))).json();
  const [room] = result.rooms;
  assert.equal(room.id, "salon");
  assert.equal(room.loadsW.walls, 44);
  assert.equal(room.loadsW.roof, 30);
  assert.equal(room.loadsW.windowSolar, 588);
  assert.equal(room.coolingCapacityKw.total, null);
  assert.equal(room.coolingCapacityKw.latent, null);
  const complete = structuredClone(request);
  complete.climate.outdoorHumidityGPerKg = 14;
  complete.climate.indoorHumidityGPerKg = 9;
  const full = await (await estimate(JSON.stringify(complete))).json();
  assert.ok(Math.abs(full.rooms[0].coolingCapacityKw.total - 1.5922) < 1e-8);
});

test("nominal filters do not substitute Pdesignc; no match is an empty list", async () => {
  const all = await (await catalog("")).json();
  assert.equal(new Set(all.products.map(p => p.id)).size, 34);
  assert.equal(all.brands.length, 7);
  const pair = all.products.find(p => p.indoorRef === "FTXF35D");
  assert.equal(pair.pdesigncKw, 3.5);
  const filter = `brand=Daikin&id=${pair.id}`;
  const exact = await (await catalog(`${filter}&minCoolingKw=3.3&maxCoolingKw=3.3`)).json();
  assert.deepEqual(exact.products, [pair]);
  const none = await (await catalog(`${filter}&minCoolingKw=3.5`)).json();
  assert.deepEqual(none.products, []);
});
