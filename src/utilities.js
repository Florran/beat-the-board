import { isOver, hasArrived } from "./LiveMeetupModel";

const METRO_COLORS = {
  "10": "blue",
  "11": "blue",
  "13": "red",
  "14": "red",
  "17": "green",
  "18": "green",
  "19": "green",
};

const MODE_COLORS = {
  "Tåg": "pink",
  "Spårvagn": "gray",
  "Buss": "red",
  "Båt": "teal",
};

export function lineColor(line) {
  if (line.mode === "Tunnelbana") return METRO_COLORS[line.name] || "gray";
  return MODE_COLORS[line.mode] || "gray";
}

// Meetups I am invited to but have not answered, until they start
export function pendingInvites(meetups, now, me) {
  function isOpenInviteCB(meetup) {
    return !meetup.answers[me] && meetup.startTime > now && !isOver(meetup, now);
  }
  return meetups.filter(isOpenInviteCB);
}

function isCancelledAhead(meetup, now) {
  return !!meetup.cancelledAt && meetup.startTime > now;
}

// Cancelled meetups I could have gone to, shown until they would have started so nobody goes there
export function cancelledMeetups(meetups, now, me) {
  function isNewsCB(meetup) {
    return isCancelledAhead(meetup, now) && meetup.answers[me] !== "cant";
  }
  return meetups.filter(isNewsCB);
}

// Joined meetups that are finished, or cancelled and past their start, latest first
export function pastMeetups(meetups, now, me) {
  function isPastCB(meetup) {
    return isOver(meetup, now) && !isCancelledAhead(meetup, now) && meetup.answers[me] === "join";
  }
  function byLatestStartCB(a, b) {
    return b.startTime - a.startTime;
  }
  return meetups.filter(isPastCB).sort(byLatestStartCB);
}

export function formatDay(ms) {
  return toDateInput(ms);
}

export function formatDayTime(ms) {
  return formatDay(ms) + " " + formatTime(ms);
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("sv-SE", { hourCycle: "h23", hour: "2-digit", minute: "2-digit" });
}

export function formatRepChange(change) {
  return (change > 0 ? "+" : "") + change + " rep";
}

// Joined meetups that are planned or live, soonest first
export function upcomingMeetups(meetups, now, me) {
  function isUpcomingJoinedCB(meetup) {
    return !isOver(meetup, now) && meetup.answers[me] === "join";
  }
  function byStartCB(a, b) {
    return a.startTime - b.startTime;
  }
  return meetups.filter(isUpcomingJoinedCB).sort(byStartCB);
}

// The one to travel to next. After checking in that is the following meetup, even if the first one isn't finished
export function nextMeetup(meetups, now, me) {
  function isNotThereYetCB(meetup) {
    return !hasArrived(meetup, me);
  }
  const upcoming = upcomingMeetups(meetups, now, me);
  return upcoming.find(isNotThereYetCB) || upcoming[0];
}

// What the meetup's rules say about SL delays
export function slRuleText(meetup) {
  if (meetup.slExcuse === false) return "SL delays don't excuse a late arrival.";
  if (!meetup.liveEnabled) return "If SL delays you and you're late, you get 0 rep.";
  return "A 5-minute SL delay covers up to 5 minutes of lateness for 0 rep. The limit is 60 minutes. Keep the app open on your way so SL can update your delay.";
}

// members that answered join
export function goingPeople(meetup) {
  function hasJoinedCB(uid) {
    return meetup.answers[uid] === "join";
  }
  function toPersonCB(uid) {
    return { uid: uid, username: meetup.names[uid] };
  }
  return meetup.members.filter(hasJoinedCB).map(toPersonCB);
}

// members that answered no or left
export function declinedPeople(meetup) {
  function hasDeclinedCB(uid) {
    return meetup.answers[uid] === "cant";
  }
  function toPersonCB(uid) {
    return { uid: uid, username: meetup.names[uid] };
  }
  return meetup.members.filter(hasDeclinedCB).map(toPersonCB);
}

function matchingUsers(users, text, excludedUids) {
  const search = text.trim().replace("@", "").toLowerCase();

  function matchesCB(user) {
    return search !== ""
      && user.username.toLowerCase().startsWith(search)
      && !excludedUids.includes(user.uid);
  }

  return users.filter(matchesCB);
}

// At most 5 users to add, without those I already have a relation to
export function friendSuggestions(users, text, friends, sentRequests, blockedUsers) {
  function uidCB(user) {
    return user.uid;
  }

  const excluded = [...friends, ...sentRequests, ...blockedUsers].map(uidCB);
  return matchingUsers(users, text, excluded).slice(0, 5);
}

// Turns a timestamp into "YYYY-MM-DD" (local time), the format <input type="date"> uses
export function toDateInput(ms) {
  const date = new Date(ms);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

// Adds whole days to a timestamp, in local time so daylight saving is handled
export function addDays(ms, days) {
  const date = new Date(ms);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

// Turns "2026-12-08" + "18:45" into a timestamp (local time). Gives NaN if the date or time
// is empty or doesn't exist, e.g. 02:30 on the night the clocks jump forward.
export function meetupStartTime(date, time) {
  const dateParts = date.split("-");
  const timeParts = time.split(":");
  if (dateParts.length !== 3 || timeParts.length !== 2) return NaN;

  const hours = Number(timeParts[0]);
  const minutes = Number(timeParts[1]);
  const start = new Date(Number(dateParts[0]), Number(dateParts[1]) - 1, Number(dateParts[2]), hours, minutes);

  // new Date quietly moves times that don't exist, so check that we got what was asked for
  if (toDateInput(start.getTime()) !== date || start.getHours() !== hours || start.getMinutes() !== minutes) {
    return NaN;
  }
  return start.getTime();
}

// The grace period is a whole number of minutes, at most an hour
export function isValidGrace(minutes) {
  return Number.isInteger(minutes) && minutes >= 0 && minutes <= 60;
}

// What has to be fixed in the "New meetup" draft before it can be created, by field. Empty when it is ready
export function meetupDraftProblems(draft, now) {
  const problems = {};
  if (draft.title.trim() === "") problems.title = "What you're going to do";
  // without a position there is no map and no route to the meetup
  if (draft.place.trim() === "") problems.place = draft.coord ? "A name for the place" : "A location";
  else if (!draft.coord) problems.place = "The exact location, from the search or by tapping the map";
  if (!(meetupStartTime(draft.date, draft.time) > now)) problems.time = "A start time later than now";
  if (draft.startText.trim() !== "" && !draft.start) problems.start = "A starting location from the search, or leave it empty";
  if (!isValidGrace(draft.graceMinutes)) problems.grace = "A grace period of 0 to 60 whole minutes";
  return problems;
}

export function isValidMeetupDraft(draft, now) {
  return Object.keys(meetupDraftProblems(draft, now)).length === 0;
}

export function leaveText(departureIso, now) {
  const minutes = Math.round((new Date(departureIso) - now) / 60000);
  if (minutes <= 0) return { label: "Leave", value: "NOW" };
  if (minutes < 60) return { label: "Leave in", value: minutes + " MIN" };
  return { label: "Leave " + formatDay(departureIso), value: formatTime(departureIso) };;
}

export function mutualFriends(user, myFriends) {
  function uidCB(friend) {
    return friend.uid;
  }

  const myUids = myFriends.map(uidCB);

  function isMutualCB(uid) {
    return myUids.includes(uid);
  }

  return (user.friends || []).filter(isMutualCB);
}

function sortFriends(friends, sortBy) {
  function byRepCB(a, b) {
    return (b.rep ?? -Infinity) - (a.rep ?? -Infinity);
  }

  function byLastInteractionCB(a, b) {
    return (b.lastInteraction || 0) - (a.lastInteraction || 0);
  }

  return [...friends].sort(sortBy === "rep" ? byRepCB : byLastInteractionCB);
}

function filterFriends(friends, text) {
  const search = text.trim().toLowerCase();

  function matchesCB(friend) {
    return friend.username.toLowerCase().includes(search);
  }

  return friends.filter(matchesCB);
}

// Where routes start, for the "Start from my location" card
export function myLocationText(on, failed, location, homeStop) {
  if (!on) return homeStop ? "Off, routes start at your home stop" : "Off, set a home stop or turn this on";
  if (failed) return homeStop ? "Couldn't get your location, using your home stop" : "Couldn't get your location, and you have no home stop";
  return location ? "Routes start from where you are, unless you chose another start" : "Finding your location...";
}

// The name of where I am, or the coordinate until SL has found one
export function myPlaceText(location, placeName) {
  if (!location) return null;
  return placeName ? "Near " + placeName : location[0].toFixed(4) + ", " + location[1].toFixed(4);
}

// The friend list as shown on the You page. The leaderboard includes me and keeps
// the real rank when searching, the recent list only shows friends
export function visibleFriends(friends, me, sortBy, text) {
  function withRankCB(friend, index) {
    return { ...friend, rank: index + 1 };
  }

  if (sortBy === "rep") {
    return filterFriends(sortFriends([...friends, me], "rep").map(withRankCB), text);
  }
  return filterFriends(sortFriends(friends, "recent"), text);
}

function changeCountCB(trip) {
  function isRideCB(leg) {
    return leg.kind === "ride";
  }
  return Math.max(trip.legs.filter(isRideCB).length - 1, 0);
}

function changesText(count) {
  if (count === 0) return "No changes";
  if (count === 1) return "1 change";
  return count + " changes";
}

// Keep SL's order so the option index still selects the same trip.
export function routeOptions(trips, startTime) {
  const changes = trips.map(changeCountCB);
  const fewestIndex = changes.indexOf(Math.min(...changes));

  function labelOf(index) {
    if (index === 0) return "SL suggests";
    if (index === fewestIndex && changes[index] < changes[0]) return "Fewer changes";
    return "";
  }

  function optionCB(trip, index) {
    const minutes = Math.round((new Date(trip.arrival) - new Date(trip.departure)) / 60000);
    return {
      index: index,
      departure: trip.departure,
      arrival: trip.arrival,
      minutesFromStart: minutesLate(trip.arrival, startTime),
      label: labelOf(index),
      detail: minutes + " min · " + changesText(changes[index]),
    };
  }

  return trips.map(optionCB);
}

// the profile a new user starts with, made from their Google account
export function makeProfile(user) {
  const name = user.displayName || user.email || "user";
  const username = name.split(" ")[0].split("@")[0];
  const digits = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return {
    username: username,
    friendCode: username.slice(0, 2).toUpperCase() + "-" + digits,
  };
}

// a meetup id that is short enough to share, e.g. K7Q-2MX
export function makeJoinCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0, O, 1 or I since they are easy to mix up
  function randomLetterCB() {
    return letters[Math.floor(Math.random() * letters.length)];
  }
  const chars = Array.from({ length: 6 }, randomLetterCB).join("");
  return chars.slice(0, 3) + "-" + chars.slice(3);
}

// the points the map should fit, the whole route if SL found one, otherwise where I start and where I'm going
export function mapBounds(meetup, trip, start, people = []) {
  function legPathCB(leg) {
    return leg.path;
  }
  function coordCB(person) {
    return person.coord;
  }

  const peopleCoords = people.map(coordCB);
  if (trip) return [meetup.coord, ...trip.legs.flatMap(legPathCB), ...peopleCoords];
  return start ? [meetup.coord, start, ...peopleCoords] : [meetup.coord, ...peopleCoords];
}

// What a place search shows, from the promise state of the search
export function placeSearch(state) {
  return { places: state.data, searching: !!state.promise && !state.data && !state.error, error: state.error };
}

// A position rounded to about 100 m, so small GPS movements don't count as a new place
export function roundedLocation(location) {
  return location[0].toFixed(3) + "," + location[1].toFixed(3);
}

// Where a trip from SL starts, the first point of its first leg
export function tripStartPoint(trip) {
  const firstLeg = trip && trip.legs[0];
  return firstLeg && firstLeg.path ? firstLeg.path[0] : null;
}

// Distance in meters between two [lat, lon] positions (haversine)
export function distanceInMeters(a, b) {
  const toRadians = Math.PI / 180;
  const dLat = (b[0] - a[0]) * toRadians;
  const dLon = (b[1] - a[1]) * toRadians;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * toRadians) * Math.cos(b[0] * toRadians) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

// How many minutes after the start someone arrives, negative when early. null when there is no arrival time
function minutesLate(eta, startTime) {
  if (!eta) return null;
  return Math.round((new Date(eta).getTime() - startTime) / 60000);
}

// Members who shared where they are in the last 10 minutes, older positions are left out
export function sharedPositions(entries, meetup, me, now) {
  // the position of someone who left on another device stays in Firestore for a while
  function isShownCB(entry) {
    return meetup.answers[entry.uid] === "join" && now - entry.updatedAt < 10 * 60 * 1000;
  }
  function withNameCB(entry) {
    const username = entry.uid === me ? "You" : meetup.names[entry.uid];
    const eta = meetup.progress?.[entry.uid]?.eta || entry.eta; // the same ETA as in the list
    return { ...entry, username: username, eta: eta, late: minutesLate(eta, meetup.startTime) };
  }
  return entries.filter(isShownCB).map(withNameCB);
}
