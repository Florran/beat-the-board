import { useEffect } from "react";
import { useMap } from "react-leaflet";
import { roundedLocation } from "../utilities";

// Fit when the points or the available space change. Hidden maps don't need tiles.
export function FitBoundsView(props) {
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
