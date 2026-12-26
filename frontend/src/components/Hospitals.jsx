import { useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  Search,
  Navigation,
  ArrowUpRight,
  MapPin,
} from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { places, nearest, photon } from "../hospitals";

function HospitalMap({ origin, results, selected, select }) {
  const container = useRef(null);
  const markers = useRef([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const map = L.map(container.current, { scrollWheelZoom: false });
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      },
    ).addTo(map);
    tiles.on("tileerror", () => setFailed(true));
    const start = [origin.lat, origin.lon];
    L.circleMarker(start, {
      color: "#fff",
      weight: 3,
      fillColor: "#2352bb",
      fillOpacity: 1,
      radius: 9,
    })
      .addTo(map)
      .bindTooltip("Search centre");
    markers.current = results.map((p, i) => {
      const icon = L.divIcon({
        className: "hospital-pin",
        html: String(i + 1),
        iconSize: [30, 30],
      });
      const label = document.createElement("span");
      label.textContent = p.name;
      return L.marker([p.lat, p.lon], { icon, title: p.name, alt: p.name })
        .addTo(map)
        .bindTooltip(label)
        .on("click", () => select(i));
    });
    map.fitBounds([start, ...results.map((p) => [p.lat, p.lon])], {
      padding: [34, 34],
      maxZoom: 15,
    });
    return () => map.remove();
  }, [origin, results, select]);
  useEffect(() => {
    markers.current.forEach((m, i) => {
      m.getElement()?.classList.toggle("selected", i === selected);
      if (i === selected) m.openTooltip();
      else m.closeTooltip();
    });
  }, [selected, results]);
  return (
    <div className="lg:sticky lg:top-8 self-start min-w-0">
      <div
        ref={container}
        className="h-64 lg:h-[460px] rounded-xl isolate"
        aria-label="Hospital map"
      />
      <p className="caption mt-2">
        {failed
          ? "Some map tiles failed to load. Use the list for directions."
          : "The blue dot marks the search centre. Numbers match the list."}
      </p>
    </div>
  );
}

export default function Hospitals() {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [choices, setChoices] = useState([]);
  const [origin, setOrigin] = useState(null);
  const [results, setResults] = useState(null);
  const [selected, select] = useState(0);
  const [radius, setRadius] = useState(10);
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);
  function begin(message) {
    pending.current?.abort();
    pending.current = new AbortController();
    setBusy(message);
    setError("");
    setChoices([]);
    setResults(null);
    select(0);
    return pending.current.signal;
  }
  async function nearby(point, km = 10) {
    const signal = begin("Looking for hospitals…");
    setOrigin(point);
    setRadius(km);
    try {
      const features = await photon(
        "reverse",
        {
          lat: point.lat.toFixed(3),
          lon: point.lon.toFixed(3),
          radius: km,
          osm_tag: "amenity:hospital",
          limit: 50,
        },
        signal,
      );
      if (!signal.aborted) setResults(nearest(features, point, km));
    } catch {
      if (!signal.aborted)
        setError(
          "Hospital search is unavailable. Retry or use Google Maps below.",
        );
    } finally {
      if (!signal.aborted) setBusy("");
    }
  }
  async function search(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const signal = begin("Finding places…");
    setOrigin(null);
    try {
      const matches = places(await photon("api/", { q, limit: 6 }, signal));
      if (signal.aborted) return;
      setChoices(matches);
      if (!matches.length)
        setError("No matching places. Try including the city and country.");
    } catch {
      if (!signal.aborted)
        setError(
          "Place search is unavailable. Try your location or Google Maps.",
        );
    } finally {
      if (!signal.aborted) setBusy("");
    }
  }
  function locate() {
    const signal = begin("Waiting for location…");
    setOrigin(null);
    const unavailable = () => {
      if (!signal.aborted) {
        setBusy("");
        setError(
          "Location is unavailable. Enter an area below or allow location in a regular browser.",
        );
      }
    };
    if (!navigator.geolocation) return unavailable();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!signal.aborted)
          nearby({
            lat: coords.latitude,
            lon: coords.longitude,
            name: "your location",
            accuracy: Math.ceil(coords.accuracy),
          });
      },
      unavailable,
      { timeout: 10000, maximumAge: 0, enableHighAccuracy: true },
    );
  }
  const mapsQuery = origin
    ? `hospitals near ${origin.lat.toFixed(3)},${origin.lon.toFixed(3)}`
    : `hospitals near ${query.trim() || "me"}`;
  return (
    <div className="page">
      <h1>Nearby hospitals</h1>
      <p className="subtitle">
        For an emergency, call local emergency services immediately. Do not wait
        for a map.
      </p>
      <section className="surface p-5 mt-6">
        <form onSubmit={search} className="flex flex-wrap gap-3">
          <button
            type="button"
            className="primary"
            onClick={locate}
            disabled={!!busy}
          >
            <LocateFixed size={18} />
            Use my location
          </button>
          <div className="flex flex-1 min-w-[min(100%,260px)] gap-2">
            <input
              className="control min-w-0 flex-1"
              type="search"
              aria-label="Area, city or landmark"
              maxLength={120}
              placeholder="Area, city or landmark"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                pending.current?.abort();
                setBusy("");
                setChoices([]);
                setError("");
                setOrigin(null);
                setResults(null);
              }}
            />
            <button
              className="secondary"
              aria-label="Search places"
              disabled={!!busy || !query.trim()}
            >
              <Search size={18} />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </form>
        <p className="caption mt-3">
          Search sends your place name or approximate coordinates to Photon.
          OpenStreetMap loads the map. HealthPredict does not save your
          location.
        </p>
        {busy && (
          <p role="status" className="mt-3">
            {busy}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3">
            {error}
          </p>
        )}
        {choices.length > 0 && (
          <div className="mt-4">
            <h2>Choose a search centre</h2>
            {choices.map((p, i) => (
              <button key={i} onClick={() => nearby(p)} className="record">
                <MapPin size={17} />
                <span>
                  {p.name} <span className="caption">{p.address}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
      {origin && results && (
        <section className="mt-6">
          <h2>
            Within {radius} km of {origin.name}
          </h2>
          <p className="caption mt-1 mb-4">
            Sorted by straight-line distance.{" "}
            {origin.accuracy
              ? `Location accuracy is about ${origin.accuracy} m. `
              : ""}
            Listings may be incomplete. Confirm opening hours and services
            before travelling.
          </p>
          {results.length ? (
            <div className="grid gap-5 lg:grid-cols-2">
              <HospitalMap
                origin={origin}
                results={results}
                selected={selected}
                select={select}
              />
              <ol className="surface divide-y dark:divide-slate-700 min-w-0">
                {results.map((p, i) => (
                  <li
                    key={i}
                    className={`p-4 ${i === selected ? "bg-brand-50 dark:bg-brand-950" : ""}`}
                  >
                    <button
                      className="flex text-left gap-3 w-full items-baseline"
                      onClick={() => select(i)}
                      aria-pressed={selected === i}
                    >
                      <span className="font-bold text-brand-700 dark:text-brand-300">
                        {i + 1}.
                      </span>
                      <span className="flex-1 font-semibold">{p.name}</span>
                      <span className="text-sm tabular-nums">
                        {p.km < 1
                          ? Math.round(p.km * 1000) + " m"
                          : p.km.toFixed(1) + " km"}
                      </span>
                    </button>
                    <p className="caption ml-6 mt-1">
                      {p.address ||
                        [p.lat.toFixed(5), p.lon.toFixed(5)].join(", ")}
                    </p>
                    <a
                      className="action ml-6 mt-2"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Navigation size={14} />
                      Directions in Google Maps
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p role="status">No named hospitals were returned in this area.</p>
          )}
          {radius === 10 && (
            <button
              className="secondary mt-4"
              onClick={() => nearby(origin, 40)}
            >
              Expand to 40 km
            </button>
          )}
        </section>
      )}
      <div className="flex flex-wrap justify-between gap-3 mt-6">
        <a
          className="action"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
          target="_blank"
          rel="noreferrer"
        >
          Search Google Maps <ArrowUpRight size={15} />
        </a>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="caption underline"
        >
          © OpenStreetMap contributors · ODbL
        </a>
      </div>
    </div>
  );
}
