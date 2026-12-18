// Place search for the delivery picker. The original tries Google Places with the
// store owner's API key first; this clone only uses its OpenStreetMap (Photon) path.
import { STORE_LOCATION, type DeliveryLocation } from "./delivery";

const PHOTON = "https://photon.komoot.io";

interface PhotonProps {
  name?: string;
  housenumber?: string;
  street?: string;
  locality?: string;
  district?: string;
  city?: string;
  postcode?: string;
  osm_type?: string;
  osm_id?: number;
}
interface PhotonFeature {
  properties: PhotonProps;
  geometry: { coordinates: [number, number] };
}

export interface PlaceSuggestion {
  id: string;
  title: string;
  subtitle: string;
  location: DeliveryLocation;
}

/** kc */
function formatPlace(p: PhotonProps = {}) {
  const title =
    p.name || [p.housenumber, p.street].filter(Boolean).join(" ") || p.locality || p.district || p.city || "Selected location";
  const subtitle = [p.street, p.locality, p.district, p.city, p.postcode]
    .filter((v, i, all) => v && v !== title && all.indexOf(v) === i)
    .join(", ");
  return { title, subtitle, label: subtitle ? `${title}, ${subtitle}` : title };
}

/** Ac */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const bias = `lat=${STORE_LOCATION.latitude}&lon=${STORE_LOCATION.longitude}&bbox=77.0,15.8,81.3,19.95`;
  const res = await fetch(`${PHOTON}/api/?q=${encodeURIComponent(query)}&limit=6&lang=en&${bias}`, { signal });
  if (!res.ok) throw new Error(`Place search HTTP ${res.status}`);
  const features: PhotonFeature[] = (await res.json())?.features || [];
  return features.map((f, i) => {
    const { title, subtitle, label } = formatPlace(f.properties);
    const [longitude, latitude] = f.geometry.coordinates;
    return {
      id: `${f.properties.osm_type}${f.properties.osm_id}-${i}`,
      title,
      subtitle,
      location: { latitude, longitude, label },
    };
  });
}

/** Mc */
export async function reverseGeocode(latitude: number, longitude: number): Promise<string> {
  try {
    const res = await fetch(`${PHOTON}/reverse?lat=${latitude}&lon=${longitude}&limit=1`);
    const feature: PhotonFeature | undefined = (await res.json())?.features?.[0];
    return feature ? formatPlace(feature.properties).label : "Pinned location";
  } catch {
    return "Pinned location";
  }
}
