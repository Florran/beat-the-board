import { CircleMarker, Polyline, Tooltip } from "react-leaflet";
import { BaseMapView } from "./BaseMapView";
import { lineColor } from "../utilities";
import { FitBoundsView } from "./FitBoundsView";

export function MapView(props) {
  const { progress: route, start, bounds, people } = props.layout;

  function legToPolyLineCB(leg, index) {
    function legClickACB() {
      props.onSelectLeg(route.completed.length + index);
    }
    const walk = leg.kind === "ride" ? "" : " walk";
    const current = leg === route.current ? " current" : "";
    const style = lineColor(leg) + walk + current;
    return <Polyline
      key={index + style + !!props.onSelectLeg}
      positions={leg.path}
      interactive={!!props.onSelectLeg}
      eventHandlers={props.onSelectLeg ? { click: legClickACB } : undefined}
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
    <BaseMapView>
      <FitBoundsView bounds={bounds} place={props.place} />
      {route?.legs.map(legToPolyLineCB)}
      <CircleMarker center={props.place.coord} className="mapDestination" />
      {start && <CircleMarker center={start} className="mapStart" />}
      {people.map(personMarkerCB)}
    </BaseMapView>
  )
}
