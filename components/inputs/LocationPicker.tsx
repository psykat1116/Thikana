"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { TbCurrentLocation } from "react-icons/tb";

import Map from "@/components/LazyMap";

interface LocationPickerProps {
  country?: number[]; // Where the map starts when there is no pin yet
  value: number[];
  onChange: (value: number[]) => void;
}

const STREET = 16;

// Give it the country as `key`, so another country starts with a fresh map
const LocationPicker: React.FC<LocationPickerProps> = ({
  country,
  value,
  onChange,
}) => {
  const [focus, setFocus] = useState(value.length ? value : undefined);
  const [isLocating, setIsLocating] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) {
      toast.error("Your browser can't share its location");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const pin = [coords.latitude, coords.longitude];
        setIsLocating(false);
        setFocus(pin);
        onChange(pin);
      },
      () => {
        setIsLocating(false);
        toast.error("Could not get your location. Place the pin on the map.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div>
      <h3 className="font-medium">Exact location (optional)</h3>
      <p className="mb-3 mt-1 text-sm text-muted">
        Zoom in and click your place, then drag the pin to adjust it. With a
        keyboard, move the map with the arrow keys and press Enter. Only
        guests who have booked will see this spot. Everyone else sees a rough
        area.
      </p>
      <Map
        center={focus ?? country}
        zoom={focus ? STREET : 4}
        pin={value}
        onPick={onChange}
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-6 text-sm">
        <button
          type="button"
          disabled={isLocating}
          onClick={locate}
          className="flex min-h-11 items-center gap-2 font-semibold underline disabled:opacity-50"
        >
          <TbCurrentLocation size={18} aria-hidden />
          {isLocating ? "Finding you…" : "I’m there now: use my location"}
        </button>
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="min-h-11 font-semibold underline"
          >
            Remove pin
          </button>
        )}
        <span role="status" className="text-muted">
          {value.length ? "Pin placed" : "No pin yet"}
        </span>
      </div>
    </div>
  );
};

export default LocationPicker;
