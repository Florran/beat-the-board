import { MapContainer, TileLayer, CircleMarker } from "react-leaflet"
import { MapTapsView } from "./MapTapsView";

const STOCKHOLM = [59.3293, 18.0686];

// A map where the user taps to choose where the meetup is
export function PlaceMapView(props) {
  const url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  const attribution = "&copy; OpenStreetMap contributors"

  return (
    <MapContainer center={props.coord || STOCKHOLM} zoom={11} className="map">
      <TileLayer url={url} attribution={attribution} />
      <MapTapsView coord={props.coord} onCoordSelect={props.onCoordSelect} />
      {props.coord && <CircleMarker center={props.coord} />}
    </MapContainer>
  )
}
