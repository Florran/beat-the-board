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

  return (
    <MapContainer className="map">
      <TileLayer url={url} attribution={attribution} />
      <FitBounds bounds={props.bounds} />
      {props.legs.map(legToPolyLineCB)}
      <CircleMarker center={props.place.coord} className="mapDestination" />
      {props.start && <CircleMarker center={props.start} className="mapStart" />}
      {(props.people || []).map(personMarkerCB)}
    </MapContainer>
  )
}

// Fit when the points or the available space change. Hidden maps don't need tiles.
function FitBounds(props) {
  const map = useMap();
  const boundsKey = props.bounds.map(roundedLocation).join("|"); // so GPS jitter doesn't move the map

  function fitACB() {
    function fitMapACB() {
      if (!map.getContainer().clientWidth) return;
      map.invalidateSize();
      if (props.bounds.length > 1) map.fitBounds(props.bounds, { padding: [24, 28], animate: false });
      else map.setView(props.bounds[0], 15, { animate: false });
    }

    const observer = new ResizeObserver(fitMapACB);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }
  useEffect(fitACB, [map, boundsKey]);

  return null;
}
