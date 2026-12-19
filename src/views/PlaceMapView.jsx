import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from "react-leaflet"

const STOCKHOLM = [59.3293, 18.0686];

// A map where the user taps to choose where the meetup is
export function PlaceMapView(props) {
  const url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  const attribution = "&copy; OpenStreetMap contributors"

  return (
    <MapContainer center={props.coord || STOCKHOLM} zoom={11} className="map">
      <TileLayer url={url} attribution={attribution} />
      <MapTaps coord={props.coord} onCoordSelect={props.onCoordSelect} />
      {props.coord && <CircleMarker center={props.coord} />}
    </MapContainer>
  )
}

// Leaflet's hooks only work in a component inside the map, which is why this is its own component
function MapTaps(props) {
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
