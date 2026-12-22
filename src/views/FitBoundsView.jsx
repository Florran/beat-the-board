import { useEffect, useRef } from "react";
import { useMapEvents } from "react-leaflet";
import { roundedLocation } from "../utilities";

// Shows all points when the map opens. After that it only zooms out when a point ends up outside the map,
// so people on the move don't make it jump, and never after the user has moved the map.
export function FitBoundsView(props) {
  const map = useMapEvents({ movestart: movedACB, zoomstart: movedACB });
  const points = useRef(props.bounds);
  const isFitting = useRef(false); // Leaflet sends the same events for our own moves as for the user's
  const isFitted = useRef(false);
  const isMovedByUser = useRef(false);
  const placeKey = props.place.id + " " + props.place.coord.join(","); // two meetups can be at the same place
  const boundsKey = props.bounds.map(roundedLocation).join("|"); // so GPS jitter doesn't move the map

  function movedACB() {
    if (!isFitting.current) isMovedByUser.current = true;
  }

  function fitMap() {
    isFitting.current = true;
    if (points.current.length > 1) map.fitBounds(points.current, { padding: [40, 40], maxZoom: 16, animate: false });
    else map.setView(points.current[0], 15, { animate: false });
    isFitting.current = false;
    isFitted.current = true;
  }

  // Another meetup, or a new size of the map. Hidden maps don't need tiles
  function followSizeACB() {
    function resizedACB() {
      if (!map.getContainer().clientWidth) return;
      map.invalidateSize();
      if (!isMovedByUser.current) fitMap();
    }

    isFitted.current = false;
    isMovedByUser.current = false;
    const observer = new ResizeObserver(resizedACB); // also runs once at the start
    observer.observe(map.getContainer());
    return function stopObservingACB() {
      observer.disconnect();
    };
  }
  useEffect(followSizeACB, [map, placeKey]);

  function pointsChangedACB() {
    function isOutsideCB(point) {
      return !map.getBounds().contains(point);
    }
    points.current = props.bounds;
    if (isFitted.current && !isMovedByUser.current && points.current.some(isOutsideCB)) fitMap();
  }
  useEffect(pointsChangedACB, [map, boundsKey]);

  return null;
}
