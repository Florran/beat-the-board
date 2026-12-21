import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from "react-leaflet"
import { lineColor } from "../utilities";
import { FitBoundsView } from "./FitBoundsView";

export function MapView(props) {
  const url = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  const attribution = "&copy; OpenStreetMap contributors"

  function legToPolyLineCB(leg, index) {
    const walk = leg.kind === "ride" ? "" : " walk";
    return <Polyline
      key={index}
      positions={leg.path}
      className={"mapRoute " + lineColor(leg) + walk}
    />
  }

  function personMarkerCB(person) {
    return (
      <CircleMarker key={person.uid} center={person.coord} radius={8} className="mapPerson">
        <Tooltip permanent direction="top">{person.username}</Tooltip>
      </CircleMarker>
    );
  }

  return (
    <MapContainer className="map">
      <TileLayer url={url} attribution={attribution} />
      <FitBoundsView bounds={props.bounds} place={props.place} />
      {props.legs.map(legToPolyLineCB)}
      <CircleMarker center={props.place.coord} className="mapDestination" />
      {props.start && <CircleMarker center={props.start} className="mapStart" />}
      {(props.people || []).map(personMarkerCB)}
    </MapContainer>
  )
}
