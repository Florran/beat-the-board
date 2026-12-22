import { CircleMarker } from "react-leaflet";
import { BaseMapView } from "./BaseMapView";
import { MapTapsView } from "./MapTapsView";

const STOCKHOLM = [59.3293, 18.0686];

// A map where the user taps to choose where the meetup is
export function PlaceMapView(props) {
  return (
    <BaseMapView center={props.coord || STOCKHOLM} zoom={11}>
      <MapTapsView coord={props.coord} onCoordSelect={props.onCoordSelect} />
      {props.coord && <CircleMarker center={props.coord} />}
    </BaseMapView>
  )
}
