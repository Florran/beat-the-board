import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, useMap } from "react-leaflet"
import { lineColor, roundedLocation } from "../utilities";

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

  // bounds around a single point would zoom in all the way
  const fit = props.bounds.length > 1 ? { bounds: props.bounds } : { center: props.bounds[0], zoom: 15 };

  return (
    <MapContainer {...fit} className="map">
      <TileLayer url={url} attribution={attribution} />
      <FitBounds bounds={props.bounds} />
      <CircleMarker center={props.place.coord} />
      {props.start && <CircleMarker center={props.start} className="mapStart" />}
      {props.legs.map(legToPolyLineCB)}
      {(props.people || []).map(personMarkerCB)}
    </MapContainer>
  )
}

// Leaflet only reads the position when the map is created, so new points are shown by moving the map.
// Only when the points really change, so the map keeps its tiles and the user's zoom in between
function FitBounds(props) {
  const map = useMap();
  const boundsKey = props.bounds.map(roundedLocation).join("|"); // so GPS jitter doesn't move the map

  function fitACB() {
    if (props.bounds.length > 1) map.fitBounds(props.bounds);
    else map.setView(props.bounds[0], 15);
  }
  useEffect(fitACB, [map, boundsKey]);

  return null;
}
