// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MapContainer, useMap } from "react-leaflet";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { FitBoundsView } from "./FitBoundsView";

const PLACE = [59.33, 18.06];
let map, root, resize, fitBounds;

function GetMap() {
  map = useMap();
  return null;
}

function render(bounds, coord = PLACE, id = "a") {
  act(() => root.render(<MapContainer><GetMap /><FitBoundsView bounds={bounds} place={{ id, coord }} /></MapContainer>));
  if (!fitBounds) fitBounds = vi.spyOn(map, "fitBounds");
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback) { resize = callback; }
    observe() {}
    disconnect() {}
  });
  fitBounds = null;
  root = createRoot(document.body.appendChild(document.createElement("div")));
  render([PLACE, [59.35, 18.1], [59.32, 18.0]]);
  resize(); // the browser reports the first size right away
  expect(fitBounds).toHaveBeenCalledOnce();
});

afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("the map stays still while everyone moves inside it", () => {
  render([PLACE, [59.348, 18.09], [59.322, 18.01]]);
  render([PLACE, [59.345, 18.08], [59.325, 18.02]]);
  expect(fitBounds).toHaveBeenCalledOnce();
});

test("the map zooms out once when someone ends up outside it", () => {
  const far = [59.5, 18.4];
  render([PLACE, [59.35, 18.1], far]);
  expect(fitBounds).toHaveBeenCalledTimes(2);
  expect(map.getBounds().contains(far)).toBe(true);
  render([PLACE, [59.35, 18.1], [59.498, 18.39]]);
  expect(fitBounds).toHaveBeenCalledTimes(2);
});

test.each(["drag", "zoom"])("the user's own %s is kept until another meetup is shown", way => {
  if (way === "drag") map.panBy([100, 0], { animate: false });
  else map.setZoom(map.getZoom() + 1, { animate: false });
  const center = map.getCenter();
  const zoom = map.getZoom();
  render([PLACE, [59.5, 18.4], [59.32, 18.0]]);
  resize();
  expect(fitBounds).toHaveBeenCalledOnce();
  expect(map.getCenter().distanceTo(center)).toBeLessThan(50); // resizing rounds to whole pixels
  expect(map.getZoom()).toBe(zoom);

  const other = [59.4, 17.9];
  render([other, [59.41, 17.95]], other);
  resize();
  expect(fitBounds).toHaveBeenCalledTimes(2);
});

test("another meetup at the same place is shown from the start", () => {
  map.panBy([1000, 0], { animate: false });
  const person = [59.331, 18.062];
  render([PLACE, person], PLACE, "b");
  resize();
  expect(fitBounds).toHaveBeenCalledTimes(2);
  expect(map.getBounds().contains(person)).toBe(true);
});
