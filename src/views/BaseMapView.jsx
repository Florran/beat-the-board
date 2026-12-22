import { MapContainer, TileLayer } from "react-leaflet";

// Keep tiles and overlays on the same copy of the Web Mercator map.
const WORLD = [[-85.05112878, -180], [85.05112878, 180]];

export function BaseMapView(props) {
  return (
    <MapContainer
      className="map"
      center={props.center}
      zoom={props.zoom}
      minZoom={3}
      maxBounds={WORLD}
      maxBoundsViscosity={1}
    >
      <TileLayer
        noWrap
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      {props.children}
    </MapContainer>
  );
}
