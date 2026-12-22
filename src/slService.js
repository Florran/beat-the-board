import { journeyKey, tripWithArrival } from "./LiveMeetupModel";

const TIMEOUT = 15 * 1000; // ms
const BUSY = "SL is busy. Try again later.";
let retryAt = 0;
let journeyRequest = null;

function request(url, signal) {
  if (Date.now() < retryAt) return Promise.reject(new Error(BUSY));
  const timeout = AbortSignal.timeout(TIMEOUT);
  return fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout }).then(responseJsonACB).catch(requestErrorACB);

  // The technical error goes to the console, the user gets something they can act on
  function requestErrorACB(error) {
    if (error.name === "AbortError") throw error;
    console.error("Request to SL failed:", error);
    if (error.name === "TimeoutError") throw new Error("SL took too long to answer. Try again later.");
    if (error.name === "TypeError") throw new Error("Could not reach SL. Check your internet connection and try again.");
    if (Date.now() < retryAt) throw new Error(BUSY);
    throw new Error("SL can't answer right now. Try again in a moment.");
  }
}

// Docs: https://www.trafiklab.se/api/other-apis/sl/journey-planner-2/
const JOURNEY_BASE_URL = "https://journeyplanner.integration.sl.se/v2";

// This function is based on code from the lab
function responseJsonACB(r) {
  if (r.status === 429) {
    const retry = r.headers.get("Retry-After");
    const until = retry && Number.isFinite(Number(retry)) ? Date.now() + Number(retry) * 1000 : Date.parse(retry);
    retryAt = Math.max(retryAt, until || Date.now() + 2 * 60 * 1000);
  }
  if (!r.ok) {
    throw new Error("API request to " + r.url + " failed with status code: " + r.status)
  }
  return r.json()
}

export function cancelTripSearch() {
  journeyRequest?.abort();
}

// from is either a stop {id} or a GPS position {coord}.
// Finds trips that arrive in time, or that leave after each of the given departures
export async function searchTrips(from, toCoord, arriveBy, departures) {
  cancelTripSearch();
  journeyRequest = new AbortController();
  return requestTrips(from, toCoord, arriveBy, departures, journeyRequest.signal);
}

export async function requestTrips(from, toCoord, arriveBy, departures, signal) {
  // Give rapid changes of starting point time to settle before contacting SL.
  function waitACB(resolve) {
    setTimeout(resolve, 400);
  }
  await new Promise(waitACB);
  signal.throwIfAborted();

  const searches = departures.length > 0 ? departures.map(leaveAfterCB) : [searchAt(arriveBy, "arr")];
  const trips = (await Promise.all(searches)).flat();
  return trips.filter(isFirstCB);

  function leaveAfterCB(time) {
    return searchAt(time, "dep");
  }
  function isFirstCB(trip, index) {
    function isSameCB(other) {
      return journeyKey(other) === journeyKey(trip);
    }
    return trips.findIndex(isSameCB) === index;
  }

  function searchAt(time, timeIs) {
    const date = new Date(time);
    const url = JOURNEY_BASE_URL + "/trips" + "?" + new URLSearchParams({
      type_origin: from.coord ? "coord" : "any",
      name_origin: from.coord ? toSlCoord(from.coord) : from.id,
      type_destination: "coord",
      name_destination: toSlCoord(toCoord),
      calc_number_of_trips: 3,
      itd_date: toSlDate(date),
      itd_time: toSlTime(date),
      itd_trip_date_time_dep_arr: timeIs,
    })
    return request(url, signal).then(getJourneysACB);
  }

  function getJourneysACB(body) {
    // SL leaves out journeys and sends a message instead, e.g. when the date is too far ahead or nothing connects
    if (!body.journeys?.length) return [];
    return body.journeys.map(journeyToTripCB)
  }

  function journeyToTripCB(journey) {
    const first = journey.legs[0].origin;
    const last = journey.legs[journey.legs.length - 1].destination;

    // Walking paths have no disassembledName so we filter those out
    function hasLineCB(leg) { return leg.transportation?.disassembledName; }
    function lineCB(leg) {
      return {
        name: leg.transportation.disassembledName,
        mode: leg.transportation.product.name,
      };
    }

    function legToStepCB(leg) {
      const origin = leg.origin;
      const destination = leg.destination;
      const kind = legKind(leg);

      return {
        kind: kind,
        name: leg.transportation.disassembledName,
        mode: leg.transportation.product.name,
        direction: leg.transportation.destination?.name,
        from: {
          ...placeName(origin),
          time: origin.departureTimeEstimated || origin.departureTimePlanned,
          plannedTime: origin.departureTimePlanned,
        },
        to: {
          ...placeName(destination),
          time: destination.arrivalTimeEstimated || destination.arrivalTimePlanned,
          plannedTime: destination.arrivalTimePlanned,
          estimated: !!destination.arrivalTimeEstimated,
        },
        stops: kind === "ride" ? leg.stopSequence.length - 1 : 0,
        minutes: Math.round(leg.duration / 60),
        distance: leg.distance, // only walks have this, transfers inside a station don't
        delay: delayMinutes(origin.departureTimePlanned, origin.departureTimeEstimated),
        path: leg.coords || [], // SL has no coordinates for transfers inside a station
      };
    }

    return tripWithArrival({
      updatedAt: Date.now(),
      departure: first.departureTimeEstimated || first.departureTimePlanned,
      arrival: last.arrivalTimeEstimated || last.arrivalTimePlanned,
      lines: journey.legs.filter(hasLineCB).map(lineCB),
      destination: last.coord,
      legs: journey.legs.map(legToStepCB),
    });
  }
}

// Searches SL for stops, addresses and other places that match the text
export function searchPlaces(text, onlyStops) {
  const url = JOURNEY_BASE_URL + "/stop-finder" + "?" + new URLSearchParams({
    name_sf: text,
    type_sf: "any",
    any_obj_filter_sf: onlyStops ? 2 : 0, // 2 is stops only, 0 is all kinds of places
  })
  return request(url).then(getPlacesACB);

  function getPlacesACB(body) {
    return (body.locations || []).filter(hasCoordCB).sort(bestMatchFirstCB).slice(0, 5).map(locationToPlaceCB);
  }

  // SL can't plan trips to or from a hit without a coordinate, e.g. some suburbs
  function hasCoordCB(location) {
    return !!location.coord;
  }

  function bestMatchFirstCB(a, b) {
    return b.matchQuality - a.matchQuality;
  }

  function locationToPlaceCB(location) {
    return {
      id: location.id,
      name: location.disassembledName || location.name,
      detail: location.parent?.name,
      coord: location.coord,
    };
  }
}

// SL wants a coordinate as "lon:lat:format" while we keep them as [lat, lon]
function toSlCoord(coord) {
  return coord[1] + ":" + coord[0] + ":WGS84[dd.ddddd]";
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

// UTC is not used since the api expects the time to match current time in Stockholm
function toSlDate(date) {
  // The +1 in getMonth is because in js it january = 0, but sl expects it to be jan = 1
  return date.getFullYear() + pad2(date.getMonth() + 1) + pad2(date.getDate());
}

function toSlTime(date) {
  return pad2(date.getHours()) + pad2(date.getMinutes());
}

// How many minutes later than planned the trip is. 0 if SL has no real-time data.
function delayMinutes(planned, estimated) {
  if (!estimated) return 0;
  return Math.round((new Date(estimated) - new Date(planned)) / 60000);
}

// SL marks walks with class 100 and transfers inside a station with class 99
function legKind(leg) {
  const productClass = leg.transportation.product.class;
  if (productClass === 100) return "walk";
  if (productClass === 99) return "transfer";
  return "ride";
}

// A platform is named after its letter, so the stop name comes from its parent
function placeName(point) {
  if (point.type !== "platform") return { name: point.disassembledName, platform: null };

  const stop = point.parent.disassembledName;
  const platform = point.disassembledName === stop ? null : point.disassembledName;
  return { name: stop, platform: platform };
}
