import { useEffect } from "react";
import { useMapEvents } from "react-leaflet";

// Leaflet's hooks only work in a component inside the map, which is why this is its own component
export function MapTapsView(props) {
  const map = useMapEvents({ click: mapClickACB });

  function mapClickACB(event) {
    const position = event.latlng.wrap(); // the map repeats sideways, so the longitude can pass 180
    props.onCoordSelect([position.lat, position.lng]);
  }

  // Leaflet only reads the center on the first render, so later positions are shown by moving the map
  function showCoordACB() {
    if (props.coord) map.setView(props.coord, Math.max(map.getZoom(), 15));
  }
  useEffect(showCoordACB, [map, props.coord]);

  return null;
}
