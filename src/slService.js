
// Docs: https://www.trafiklab.se/api/other-apis/sl/journey-planner-2/
const JOURNEY_BASE_URL = "https://journeyplanner.integration.sl.se/v2";

// This function is based on code from the lab
function responseJsonACB(r) {
  if (!r.ok) {
    throw new Error("API request to" + r.url + " failed with status code: " + r.status)
  }
  return r.json()
}

export function searchTrips(fromId, toCoord, arriveBy) {
  const date = new Date(arriveBy);
  const url = JOURNEY_BASE_URL + "/trips" + "?" + new URLSearchParams({
    type_origin: "any",
    name_origin: fromId,
    type_destination: "coord",
    name_destination: toSlCoord(toCoord),
    calc_number_of_trips: 3,
    itd_date: toSlDate(date),
    itd_time: toSlTime(date),
    itd_trip_date_time_dep_arr: "arr", // This makes SL treat it as arrival time, default is departure
  })
  const options = {
    method: 'GET',
  }
  return fetch(url, options).then(responseJsonACB).then(getJourneysACB);

  function getJourneysACB(body) {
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

    function legToPathCB(leg) {
      return {
        name: leg.transportation.disassembledName,
        mode: leg.transportation.product.name,
        path: leg.coords
      }
    }

    return {
      departure: first.departureTimeEstimated || first.departureTimePlanned,
      arrival: last.arrivalTimeEstimated || last.arrivalTimePlanned,
      lines: journey.legs.filter(hasLineCB).map(lineCB),
      delay: delayMinutes(last.arrivalTimePlanned, last.arrivalTimeEstimated),
      destination: last.coord,
      legs: journey.legs.map(legToPathCB),

    }
  }
}

// Searches SL for stops, addresses and other places that match the text
export function searchPlaces(text) {
  const url = JOURNEY_BASE_URL + "/stop-finder" + "?" + new URLSearchParams({
    name_sf: text,
    type_sf: "any",
    any_obj_filter_sf: 0, // 0 makes SL answer with all kinds of places, not only stops
  })
  return fetch(url).then(responseJsonACB).then(getPlacesACB);

  function getPlacesACB(body) {
    return body.locations.sort(bestMatchFirstCB).slice(0, 5).map(locationToPlaceCB);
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
