import { useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Polyline, useMap } from "react-leaflet"
import { lineColor } from "../utilities";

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

  // bounds around a single point would zoom in all the way
  const fit = props.bounds.length > 1 ? { bounds: props.bounds } : { center: props.bounds[0], zoom: 15 };

  return (
    <MapContainer {...fit} className="map">
      <TileLayer url={url} attribution={attribution} />
      <FitBounds bounds={props.bounds} />
      <CircleMarker center={props.place.coord} />
      {props.start && <CircleMarker center={props.start} className="mapStart" />}
      {props.legs.map(legToPolyLineCB)}
    </MapContainer>
  )
}

function FitBounds(props) {
  const map = useMap();
  const boundsKey = props.bounds.join(",");

  function fitACB() {
    if (props.bounds.length > 1) map.fitBounds(props.bounds);
    else map.setView(props.bounds[0], 15);
  }
  useEffect(fitACB, [map, boundsKey]);

  return null;
}
