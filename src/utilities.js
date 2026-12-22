import { isOver, hasArrived, hasMissed, tripOpensAt, currentProgress, plannedDuration } from "./LiveMeetupModel";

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

// An invite I haven't answered from someone I have blocked
function isBlockedInvite(meetup, me, blockedUsers) {
  function isHostCB(user) {
    return user.uid === meetup.host;
  }
  return !meetup.answers[me] && blockedUsers.some(isHostCB);
}

// Meetups I am invited to but have not answered, until they start
export function pendingInvites(meetups, now, me, blockedUsers) {
  function isOpenInviteCB(meetup) {
    return !meetup.answers[me] && meetup.startTime > now && !isOver(meetup, now) && !isBlockedInvite(meetup, me, blockedUsers);
  }
  return meetups.filter(isOpenInviteCB);
}

function isCancelledAhead(meetup, now) {
  return !!meetup.cancelledAt && meetup.startTime > now;
}

// Cancelled meetups I could have gone to, shown until they would have started so nobody goes there
export function cancelledMeetups(meetups, now, me, blockedUsers) {
  function isNewsCB(meetup) {
    return isCancelledAhead(meetup, now) && meetup.answers[me] !== "cant" && !isBlockedInvite(meetup, me, blockedUsers);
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
// Someone who has just replanned is still on their way, even before SL has given them a new ETA
export function nextMeetup(meetups, now, me, replan) {
  function isNotThereYetCB(meetup) {
    return !hasArrived(meetup, me);
  }
  // a missed meetup is over in 3 hours at most, so it must not hold up one that starts soon
  function isStillNextCB(meetup, index, waiting) {
    const following = waiting[index + 1];
    const replanned = replan?.meetupId === meetup.id && now < replan.at + 5 * 60 * 1000;
    return !following || replanned || now < tripOpensAt(following) || !hasMissed(meetup, me, now);
  }
  const upcoming = upcomingMeetups(meetups, now, me);
  return upcoming.filter(isNotThereYetCB).find(isStillNextCB) || upcoming[0];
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
  if (!(meetupStartTime(draft.date, draft.time) > now)) problems.time = "A meetup time later than now";
  if (!isValidGrace(draft.graceMinutes)) problems.grace = "A grace period of 0 to 60 whole minutes";
  return problems;
}

export function isValidMeetupDraft(draft, now) {
  return Object.keys(meetupDraftProblems(draft, now)).length === 0;
}

// The last moment to leave and still catch the first ride, which can be delayed. null when there is only a walk
export function lastDeparture(trip) {
  function isRideCB(leg) {
    return leg.kind === "ride";
  }
  function addDurationCB(sum, leg) {
    return sum + plannedDuration(leg);
  }
  const first = trip.legs.findIndex(isRideCB);
  if (first === -1) return null;
  return Date.parse(trip.legs[first].from.time) - trip.legs.slice(0, first).reduce(addDurationCB, 0);
}

export function canCatch(trip, now) {
  const last = lastDeparture(trip);
  if (last !== null) return last > now;
  return Date.parse(trip.departure) > now - 60 * 1000; // SL searches in whole minutes, so a walk from now can start a bit earlier
}

// tripDeparted uses the timetable, this one waits for a delayed ride
export function hasLeft(trip, now) {
  return tripDeparted(trip, now) && (lastDeparture(trip) ?? 0) <= now;
}

function leaveText(trip, now) {
  const departureIso = trip.departure;
  if (hasLeft(trip, now)) return { label: "Left", value: formatTime(lastDeparture(trip) ?? departureIso) };
  const minutes = Math.round((new Date(departureIso) - now) / 60000);
  if (minutes <= 0) return { label: "Leave", value: "NOW" };
  if (minutes < 60) return { label: "Leave in", value: minutes + " MIN" };
  return { label: "Leave " + formatDay(departureIso), value: formatTime(departureIso) };
}

export function tripStatusText(trip, progress, now) {
  if (!trip) return null;
  if (progress.offRoute) return { label: "Location", value: "Off route", arrival: "SL arrival", pill: "Off route" };
  const leave = leaveText(trip, now);
  const left = hasLeft(trip, now);
  let pill = leave.label + " " + leave.value.toLowerCase();
  if (left) pill = progress.matched ? "Near route" : "Planned route";
  if (progress.stale) pill = "Location out of date";
  if (progress.manual && left) pill = "Manual progress";
  return { ...leave, arrival: "Arrive", pill };
}

export function tripDeparted(trip, now) {
  return Date.parse(trip?.legs[0]?.from.plannedTime || trip?.departure) <= now;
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

// Only the display changes. SL refreshes still need the complete journey.
export function tripProgress(trip, now, fix, manualIndex) {
  if (!trip) return null;
  const legs = trip.legs.slice();
  const last = legs.at(-1);

  // SL leaves the final walk at its planned time even when the ride is late.
  if (last?.kind === "walk" && trip.delay > 0) {
    const time = new Date(Date.parse(trip.arrival) - plannedDuration(last)).toISOString();
    legs[legs.length - 1] = {
      ...last,
      from: { ...last.from, time },
      to: { ...last.to, time: trip.arrival },
    };
    const ride = legs.at(-2);
    if (ride?.kind === "ride" && !ride.to.estimated) {
      legs[legs.length - 2] = { ...ride, to: { ...ride.to, time } };
    }
  }

  if (legs[manualIndex]) {
    return {
      completed: legs.slice(0, manualIndex),
      legs: legs.slice(manualIndex),
      current: legs[manualIndex],
      manual: true,
    };
  }

  const full = { completed: [], legs, current: null };
  if (!fix || now < Date.parse(trip.departure)) return full;
  if (!fix.timestamp || now - fix.timestamp > 60000) return { ...full, stale: true };
  const [match, other] = closestLegs(legs, fix.coord);
  if (!match) return full;
  if (match.distance > 100 + fix.accuracy) return { ...full, offRoute: true };
  if (!(fix.accuracy <= 50) || match.distance > 100) return full;
  // At crossings or shared stops, let the user pick the leg if GPS can't tell them apart.
  if (other && other.distance - match.distance <= Math.max(10, fix.accuracy)) return full;

  const { index, point, segment } = match;
  const leg = legs[index];
  const current = { ...leg, path: [point, ...leg.path.slice(segment + 1)] };
  return { completed: legs.slice(0, index), legs: [current, ...legs.slice(index + 1)], current, matched: true };
}

// Project the GPS position onto each segment. Longitude degrees are shorter at Stockholm's latitude.
function closestLegs(legs, coord) {
  const scale = Math.cos(coord[0] * Math.PI / 180);
  const matches = [];
  for (const [index, leg] of legs.entries()) {
    let best = null;
    for (let segment = 0; segment < leg.path.length - 1; segment++) {
      const a = leg.path[segment];
      const b = leg.path[segment + 1];
      const x = (b[1] - a[1]) * scale;
      const y = b[0] - a[0];
      const lengthSquared = x * x + y * y;
      if (!lengthSquared) continue;
      const along = ((coord[1] - a[1]) * scale * x + (coord[0] - a[0]) * y) / lengthSquared;
      const fraction = Math.max(0, Math.min(1, along));
      const point = [a[0] + fraction * y, a[1] + fraction * (b[1] - a[1])];
      const distance = distanceInMeters(coord, point);
      if (!best || distance < best.distance) best = { index, segment, point, distance };
    }
    if (best) matches.push(best);
  }
  function byDistanceCB(a, b) {
    return a.distance - b.distance;
  }
  return matches.sort(byDistanceCB);
}

// the points the map should fit, the whole route if SL found one, otherwise where I start and where I'm going
export function mapLayout(meetup, progress, origin, people = [], me) {
  function legPathCB(leg) {
    return leg.path;
  }
  function coordCB(person) {
    return person.coord;
  }

  function atStartCB(person) {
    return person.uid === me && distanceInMeters(person.coord, start) < 30;
  }
  let start = progress?.current ? null : origin || tripStartPoint(progress);
  if (start && people.some(atStartCB)) start = null;
  const bounds = [meetup.coord, ...people.map(coordCB)];
  if (progress) bounds.push(...progress.legs.flatMap(legPathCB));
  if (start) bounds.push(start);
  return { start, bounds, people, progress };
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
    const eta = currentProgress(meetup, entry.uid)?.eta ?? null; // the same ETA as in the list
    return { ...entry, username: username, eta: eta, late: minutesLate(eta, meetup.startTime) };
  }
  return entries.filter(isShownCB).map(withNameCB);
}
