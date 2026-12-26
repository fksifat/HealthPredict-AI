const radians = (degrees) => (degrees * Math.PI) / 180;

export function distance(a, b) {
  const h =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) *
      Math.cos(radians(b.lat)) *
      Math.sin(radians(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function places(features) {
  return features.flatMap((feature) => {
    const p = feature?.properties;
    const [lon, lat] = Array.isArray(feature?.geometry?.coordinates)
      ? feature.geometry.coordinates
      : [];
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180 ||
      typeof p?.name !== "string" ||
      !p.name.trim()
    )
      return [];
    const parts = [
      p.street,
      p.locality,
      p.district,
      p.city,
      p.state,
      p.country,
    ];
    const address = [
      ...new Set(
        parts.filter((v) => typeof v === "string" && v && v !== p.name),
      ),
    ].join(", ");
    return [{ lat, lon, name: p.name.trim(), address, type: p.osm_value }];
  });
}

export function nearest(features, origin, radius) {
  const candidates = places(features)
    .filter(
      (p) =>
        p.type === "hospital" &&
        !/\b(information cent(?:er|re)|extension bldg|administrative office|car park)\b/i.test(
          p.name,
        ),
    )
    .map((p) => ({ ...p, km: distance(origin, p) }))
    .filter((p) => p.km <= radius)
    .sort((a, b) => a.km - b.km);
  const result = [];
  const key = (p) =>
    p.name
      .split(",")[0]
      .toLowerCase()
      .trim()
      .replace(/hospitals$/, "hospital");
  for (const p of candidates) {
    if (
      !result.some(
        (other) => key(p) === key(other) && distance(p, other) < 0.25,
      )
    )
      result.push(p);
    if (result.length === 10) break;
  }
  return result;
}

export async function photon(path, params, signal) {
  const url = new URL("https://photon.komoot.io/" + path);
  url.search = new URLSearchParams({ ...params, lang: "en" });
  const res = await fetch(url, {
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!res.ok) throw new Error("Map service unavailable");
  const data = await res.json();
  if (!Array.isArray(data.features)) throw new Error("Invalid map response");
  return data.features;
}
