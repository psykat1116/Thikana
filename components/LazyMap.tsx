"use client";
import dynamic from "next/dynamic";

// Leaflet needs `window`, so the map can only be loaded in the browser
const LazyMap = dynamic(() => import("@/components/Map"), { ssr: false });

export default LazyMap;
