import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from "react-leaflet"
import { lineColor, mapBounds, tripStartPoint } from "../utilities";
import { FitBoundsView } from "./FitBoundsView";

export function MapView(props) {
  const url = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
  const attribution = "&copy; OpenStreetMap contributors"

  const route = props.progress;
  const start = route?.current || route?.completed.length ? null : props.start || tripStartPoint(route);
  const bounds = mapBounds(props.place, route, start, props.people);

  function legToPolyLineCB(leg, index) {
    function legClickACB() {
      props.onSelectLeg(route.completed.length + index);
    }
    const walk = leg.kind === "ride" ? "" : " walk";
    const current = leg === route.current ? " current" : "";
    const style = lineColor(leg) + walk + current;
    return <Polyline
      key={index + style}
      positions={leg.path}
      eventHandlers={{ click: legClickACB }}
      className={"mapRoute " + style}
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
      <FitBoundsView bounds={bounds} place={props.place} />
      {route?.legs.map(legToPolyLineCB)}
      <CircleMarker center={props.place.coord} className="mapDestination" />
      {start && <CircleMarker center={start} className="mapStart" />}
      {(props.people || []).map(personMarkerCB)}
    </MapContainer>
  )
}
