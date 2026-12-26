import test from "node:test";
import assert from "node:assert/strict";
import { distance, places, nearest, photon } from "../src/hospitals.js";

const origin = { lat: 0, lon: 0 };
function entry(name, lon, type = "hospital") {
  return {
    geometry: { coordinates: [lon, 0] },
    properties: { name, osm_value: type },
  };
}

test("distances use kilometres and cross the date line", () => {
  assert.equal(distance(origin, origin), 0);
  assert.ok(
    Math.abs(
      distance({ lat: 0, lon: 179.5 }, { lat: 0, lon: -179.5 }) - 111.195,
    ) < 0.001,
  );
});

test("invalid locations and blank names are skipped", () => {
  assert.deepEqual(
    places([null, {}, entry(" ", 0), entry("Bad", 181), entry("Bad", null)]),
    [],
  );
});

test("rank by distance, skip non-hospitals, merge duplicates and respect the radius", () => {
  const data = [
    entry("West", -0.08),
    entry("Clinic", 0.001, "clinic"),
    entry("Central Hospital", 0.01),
    entry("Central Hospitals", 0.011),
    entry("Far", 0.2),
  ];
  assert.deepEqual(
    nearest(data, origin, 10).map((p) => p.name),
    ["Central Hospital", "West"],
  );
  assert.equal(nearest(data, origin, 40).length, 3);
});

test("limit the list after sorting", () => {
  const data = Array.from({ length: 15 }, (_, i) =>
    entry(String(i), (15 - i) / 1000),
  );
  const result = nearest(data, origin, 10);
  assert.equal(result.length, 10);
  assert.equal(result[0].name, "14");
});

test("provider errors are distinct from an empty search", async (t) => {
  const request = () =>
    photon("api/", { q: "Dhaka" }, new AbortController().signal);
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 503 }),
  );
  await assert.rejects(request, /unavailable/);
  fetch.mock.mockImplementation(async () => Response.json({}));
  await assert.rejects(request, /Invalid/);
  fetch.mock.mockImplementation(async () => Response.json({ features: [] }));
  assert.deepEqual(await request(), []);
});
