"use client";
// Port of zc (DeliveryPicker) and Rc (map error boundary).
import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import { Crosshair, Loader, MapPin, Search } from "lucide-react";
import { isDeliverableLocation, type DeliveryLocation } from "@/lib/delivery";
import { reverseGeocode, searchPlaces, type PlaceSuggestion } from "@/lib/places";

const loadMap = () => lazy(() => import("./delivery-map"));

class MapErrorBoundary extends Component<{ onRetry: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  retry = () => {
    this.props.onRetry();
    this.setState({ failed: false });
  };
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="delivery-map delivery-map-loading">
        <span>Map couldn&apos;t load.</span>{" "}
        <button type="button" onClick={this.retry}>
          Retry
        </button>
      </div>
    );
  }
}

interface Props {
  location: DeliveryLocation | null;
  onChange: (location: DeliveryLocation | null) => void;
}

export function DeliveryPicker({ location, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [DeliveryMap, setDeliveryMap] = useState(loadMap);
  const latest = useRef<DeliveryLocation | null>(null);

  const select = (loc: DeliveryLocation) => {
    latest.current = loc;
    onChange(loc);
  };
  /** Set the pin right away, then fill in the address label if the pin hasn't moved since. */
  const selectPoint = async (loc: DeliveryLocation) => {
    select(loc);
    const label = await reverseGeocode(loc.latitude, loc.longitude);
    if (latest.current === loc) select({ latitude: loc.latitude, longitude: loc.longitude, label });
  };

  const term = query.trim();
  const suggestions = term.length >= 3 ? results : [];

  useEffect(() => {
    if (term.length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const found = await searchPlaces(term, ctrl.signal);
        setResults(found.slice(0, 6));
        setActiveIndex(-1);
        setSearching(false);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setResults([]);
        setSearching(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [term]);

  const choose = (place: PlaceSuggestion) => {
    setResults([]);
    setSearching(false);
    setError("");
    select(place.location);
    setQuery("");
  };

  const locateMe = () => {
    if (!navigator.geolocation) {
      setError("Location is not supported on this device. Please search or drag the pin on the map.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        selectPoint({ latitude: coords.latitude, longitude: coords.longitude, label: "Current location" });
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Please search or drag the pin on the map."
            : "Could not get your location. Please search or drag the pin on the map.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") e.preventDefault();
    if (!suggestions.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      choose(suggestions[Math.max(activeIndex, 0)]);
    } else if (e.key === "Escape") {
      setResults([]);
    }
  };

  return (
    <div className="delivery-picker">
      <button type="button" className="delivery-gps-btn" onClick={locateMe} disabled={locating}>
        {locating ? <Loader size={16} className="delivery-spin" /> : <Crosshair size={16} />}
        {locating ? "Getting your location…" : "Use my current location"}
      </button>
      <div className="delivery-search">
        <Search size={16} className="delivery-search-icon" />
        <input
          type="text"
          className="checkout-input delivery-search-input"
          placeholder={location ? "Search a different place…" : "Search apartment, street or area"}
          value={query}
          onChange={(e) => {
            const next = e.target.value.trim();
            setQuery(e.target.value);
            // Only a changed term starts a new search, so a trailing space must not show the spinner.
            if (next !== term) setSearching(next.length >= 3);
          }}
          onKeyDown={onKeyDown}
          autoComplete="off"
          aria-label="Search delivery location"
        />
        {searching && <Loader size={16} className="delivery-search-status delivery-spin" />}
        {suggestions.length > 0 && (
          <ul className="delivery-suggestions" role="listbox">
            {suggestions.map((place, i) => (
              <li
                key={place.id}
                role="option"
                aria-selected={i === activeIndex}
                className={i === activeIndex ? "active" : ""}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(place);
                }}
              >
                <MapPin size={15} />
                <span>
                  <strong>{place.title}</strong>
                  {place.subtitle && <small>{place.subtitle}</small>}
                </span>
              </li>
            ))}
            <li className="delivery-suggestions-credit" aria-hidden="true">
              powered by OpenStreetMap
            </li>
          </ul>
        )}
        {!searching && term.length >= 3 && suggestions.length === 0 && (
          <div className="delivery-suggestions delivery-suggestions-empty">
            No matches — search a nearby landmark, or drag the pin on the map below to your door.
          </div>
        )}
      </div>
      {error && <p className="delivery-picker-error">{error}</p>}
      {location && !isDeliverableLocation(location) && (
        <p className="delivery-picker-error">
          We can only deliver within India. Please choose an Indian address or move the pin.
        </p>
      )}
      <div className="delivery-selected">
        <div className={`delivery-selected-label ${location ? "" : "delivery-selected-empty"}`}>
          <MapPin size={16} />
          <span>
            {location
              ? location.label || "Pinned location"
              : "No delivery pin yet — search above, use your location, or tap the map."}
          </span>
        </div>
        <MapErrorBoundary onRetry={() => setDeliveryMap(loadMap)}>
          <Suspense fallback={<div className="delivery-map delivery-map-loading">Loading map…</div>}>
            <DeliveryMap location={location} onMove={(p) => selectPoint({ ...p, label: "Pinned location" })} />
          </Suspense>
        </MapErrorBoundary>
        <p className="delivery-map-hint">Drag the pin or tap the map to mark your exact door.</p>
      </div>
    </div>
  );
}
