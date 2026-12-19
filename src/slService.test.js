import { test, expect, vi } from "vitest";
import { searchTrips } from "./slService";
import { mapBounds } from "./utilities";

test("a transfer without coordinates does not break the map", async function transferCB() {
  const stop = { name: "Slussen", departureTimePlanned: "2026-01-01T10:00:00Z", arrivalTimePlanned: "2026-01-01T10:05:00Z" };
  function makeLeg(productClass, coords) {
    return { origin: stop, destination: stop, transportation: { product: { class: productClass } }, stopSequence: [], duration: 60, coords };
  }
  const journeys = [{ legs: [makeLeg(100, [[59, 18]]), makeLeg(99, undefined)] }];
  vi.stubGlobal("fetch", () => Promise.resolve({ ok: true, json: () => ({ journeys }) }));

  const [trip] = await searchTrips({ id: "1" }, [59, 18], 0);
  vi.unstubAllGlobals();
  expect(mapBounds({ coord: [60, 19] }, trip, null)).toEqual([[60, 19], [59, 18]]);
});
