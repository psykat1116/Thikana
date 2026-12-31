"use client";
import L from "leaflet";
import { useEffect } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";

import { AREA_RADIUS } from "@/libs/location";
import { PIN } from "@/components/Wordmark";

import "leaflet/dist/leaflet.css";

const icon = L.divIcon({
  className: "",
  html: `<svg viewBox="4 1 24 30" style="width:36px;height:45px;fill:var(--color-brand-strong);filter:drop-shadow(0 2px 3px rgb(0 0 0 / 0.35))"><path d="${PIN}"/></svg>`,
  iconSize: [36, 45],
  iconAnchor: [18, 43],
});

interface MapProps {
  center?: number[];
  zoom?: number;
  pin?: number[]; // Empty when the exact spot is unknown
  isArea?: boolean; // Draws a rough area instead of the pin
  onPick?: (pin: number[]) => void; // Lets the user place and move the pin
}

const View = ({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) => {
  const map = useMap();
  // Only when the target changes, so moving the map around is never undone
  useEffect(() => {
    map.setView([lat, lng], zoom);
  }, [map, lat, lng, zoom]);
  return null;
};

// The map can be scrolled past the date line, which gives longitudes over 180
const toPin = (position: L.LatLng) => {
  const { lat, lng } = position.wrap();
  return [lat, lng];
};

const Picker = ({ onPick }: { onPick: (pin: number[]) => void }) => {
  const map = useMapEvents({
    click: (e) => onPick(toPin(e.latlng)),
    keydown: ({ originalEvent }) => {
      // Enter on the zoom buttons should only zoom
      if (originalEvent.key !== "Enter") return;
      if (originalEvent.target !== map.getContainer()) return;
      originalEvent.preventDefault();
      onPick(toPin(map.getCenter()));
    },
  });
  return null;
};

const Map: React.FC<MapProps> = ({ center, zoom = 4, pin, isArea, onPick }) => {
  const [lat, lng] = center ?? [20, 0];
  const level = center ? zoom : 2;
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={level}
      scrollWheelZoom={true}
      className="h-[35vh] rounded-2xl md:h-[400px]"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      {pin?.length === 2 && isArea && (
        <Circle
          center={[pin[0], pin[1]]}
          radius={AREA_RADIUS}
          interactive={false}
          pathOptions={{
            color: "var(--color-brand-strong)",
            weight: 1,
            fillOpacity: 0.2,
          }}
        />
      )}
      {pin?.length === 2 && !isArea && (
        <Marker
          icon={icon}
          position={[pin[0], pin[1]]}
          alt="Location of this place"
          draggable={!!onPick}
          eventHandlers={{
            dragend: (e) => onPick?.(toPin(e.target.getLatLng())),
          }}
        />
      )}
      <View lat={lat} lng={lng} zoom={level} />
      {onPick && <Picker onPick={onPick} />}
    </MapContainer>
  );
};

export default Map;
