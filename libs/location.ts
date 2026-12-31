// Every spot in a grid square of about 1 km gets the same rough location, so
// the exact one can't be worked out from it
const STEP = 0.01;

// The circle covers the whole square, so the place is always inside it
export const AREA_RADIUS = 850; // Metres

export const roughPin = ([lat, lng]: number[]) => {
  const roughLat = Math.round(lat / STEP) * STEP;
  // Degrees of longitude get narrower towards the poles
  const step = STEP / Math.max(Math.cos((roughLat * Math.PI) / 180), 0.01);
  const roughLng = Math.round(lng / step) * step;
  return [Number(roughLat.toFixed(6)), Number(roughLng.toFixed(6))];
};
