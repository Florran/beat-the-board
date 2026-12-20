const MINUTE = 60 * 1000;
const CHECK_IN_OPENS = 30 * MINUTE; // "I'm here" works from 30 minutes before the start
const TRIP_OPENS = 2 * 60 * MINUTE; // a trip can be started from 2 hours before the start
const AUTO_FINISH = 3 * 60 * MINUTE; // a meetup the host never finishes is over 3 hours after the start
const MAX_EXCUSE = 60; // minutes, the same limit as in firestore.rules

// "planned", "live", "finished" or "cancelled". Meetups without liveEnabled are over when they start
export function meetupPhase(meetup, now) {
  if (meetup.cancelledAt) return "cancelled";
  if (meetup.finishedAt) return "finished";
  if (!meetup.liveEnabled) return meetup.startTime <= now ? "finished" : "planned";
  if (now > meetup.startTime + AUTO_FINISH) return "finished";
  return meetup.startTime <= now ? "live" : "planned";
}

// Nothing more happens in a meetup that is finished or cancelled
export function isOver(meetup, now) {
  const phase = meetupPhase(meetup, now);
  return phase === "finished" || phase === "cancelled";
}

// The last moment to check in and still be on time
export function onTimeUntil(meetup) {
  return meetup.startTime + (meetup.graceMinutes || 0) * MINUTE;
}

// The part of an SL delay that can excuse being late, in minutes
export function excusableDelay(delay) {
  return Math.min(Math.max(delay || 0, 0), MAX_EXCUSE);
}

// The last moment to arrive late without losing rep. SL only excuses as many minutes as it was delayed
export function excusedUntil(meetup, uid) {
  const delay = meetup.slExcuse === false ? 0 : excusableDelay(meetup.delays[uid]);
  return onTimeUntil(meetup) + delay * MINUTE;
}

export function hasArrived(meetup, uid) {
  return !!meetup.progress?.[uid]?.arrivedAt;
}

export function canCheckIn(meetup, uid, now) {
  return meetup.answers[uid] === "join"
    && now >= meetup.startTime - CHECK_IN_OPENS
    && canShareProgress(meetup, uid, now);
}

// The host can finish once everyone has checked in or had the time to do it
export function canFinish(meetup, uid, now) {
  function isMissingCB(member) {
    return meetup.answers[member] === "join" && !hasArrived(meetup, member);
  }
  return meetup.host === uid && meetupPhase(meetup, now) === "live"
    && (now > onTimeUntil(meetup) || !meetup.members.some(isMissingCB));
}

// The host can cancel until the start, after that the meetup is finished instead
export function canCancel(meetup, uid, now) {
  return meetup.host === uid && meetupPhase(meetup, now) === "planned";
}

// The others can leave until the start, so nobody leaves to avoid losing rep
export function canLeave(meetup, uid, now) {
  return meetup.host !== uid && meetup.answers[uid] === "join" && meetupPhase(meetup, now) === "planned";
}

// True until the user checks in or the meetup is over
export function canShareProgress(meetup, uid, now) {
  return !isOver(meetup, now) && !hasArrived(meetup, uid);
}

export function isTooEarlyForTrip(meetup, now) {
  return !!meetup.liveEnabled && now < meetup.startTime - TRIP_OPENS;
}

export function canStartTrip(meetup, uid, now) {
  return !!meetup.liveEnabled && !isTooEarlyForTrip(meetup, now) && canShareProgress(meetup, uid, now);
}

// Identifies a journey, so the chosen one can be found again in a new SL answer
export function journeyKey(trip) {
  function legKeyCB(leg) {
    return [leg.kind, leg.name || "", leg.from.name, leg.to.name, leg.from.plannedTime || leg.from.time];
  }
  return JSON.stringify(trip.legs.map(legKeyCB));
}

export function participantStatus(meetup, uid, now) {
  const progress = meetup.progress?.[uid];
  if (progress?.arrivedAt) return "Arrived";
  if (!progress) return "Not sharing ETA";
  if (now - progress.updatedAt > 120000) return "ETA out of date";
  if (progress.eta < now) return "Awaiting check-in";
  if (progress.eta > onTimeUntil(meetup)) return "Late";
  if (progress.delay > 0) return "Delayed";
  return "On the way";
}

// Everyone who joined, with their ETA and status
export function participants(meetup, now) {
  function isGoingCB(uid) {
    return meetup.answers[uid] === "join";
  }
  function toParticipantCB(uid) {
    return {
      uid: uid,
      name: meetup.names[uid],
      progress: meetup.progress?.[uid],
      status: participantStatus(meetup, uid, now),
    };
  }
  return meetup.members.filter(isGoingCB).map(toParticipantCB);
}

// How long a leg is meant to take, from SL's planned times, so short walks aren't rounded to whole minutes
function plannedDuration(leg) {
  const planned = new Date(leg.to.plannedTime).getTime() - new Date(leg.from.plannedTime).getTime();
  return Number.isFinite(planned) ? planned : (leg.minutes || 0) * MINUTE;
}

// True when a ride arrives too late to reach the next ride, counting the walks and transfers between them
function missesTransfer(legs) {
  let previousArrival = null;
  let between = 0;
  for (const leg of legs) {
    if (leg.kind !== "ride") {
      between += plannedDuration(leg);
      continue;
    }
    const departure = new Date(leg.from.time).getTime();
    if (previousArrival !== null && previousArrival + between > departure) return true;
    previousArrival = new Date(leg.to.time).getTime();
    between = 0;
  }
  return false;
}

// SL has no estimated time for a walk at the end, so a late last ride makes the whole trip arrive later
function expectedArrival(trip) {
  function isRideCB(leg) {
    return leg.kind === "ride";
  }
  const arrival = new Date(trip.arrival).getTime();
  const lastRide = trip.legs.findLastIndex(isRideCB);
  if (lastRide === -1) return arrival;
  let fromRide = new Date(trip.legs[lastRide].to.time).getTime();
  for (const leg of trip.legs.slice(lastRide + 1)) fromRide += plannedDuration(leg);
  return Number.isFinite(fromRide) ? Math.max(arrival, fromRide) : arrival;
}

export function tripDisruption(trip, meetup, uid) {
  function isRideCB(leg) {
    return leg.kind === "ride";
  }
  function mostDelayedCB(worst, leg) {
    return leg.delay > worst.delay ? leg : worst;
  }
  function otherJoinedCB(other) {
    return other !== uid && meetup.answers?.[other] === "join";
  }

  const rides = trip.legs.filter(isRideCB);
  const mostDelayed = rides.length > 0 ? rides.reduce(mostDelayedCB) : null;
  const line = mostDelayed && mostDelayed.delay > 0 ? mostDelayed : null;
  const arrival = expectedArrival(trip);
  const plannedArrival = new Date(trip.legs.at(-1)?.to.plannedTime).getTime();
  const lateRide = Number.isFinite(plannedArrival) ? Math.round((arrival - plannedArrival) / MINUTE) : 0;
  const delay = Math.max(trip.delay || 0, lateRide, 0);

  // SL doesn't plan a new trip when a delay breaks a transfer, so the arrival time can't be trusted
  if (missesTransfer(trip.legs)) {
    return { line, title: "Transfer at risk", arrival: null, outcome: null, detail: "A delay may make you miss a transfer. Check the trip below" };
  }
  if ((!line && delay === 0) || !Number.isFinite(arrival)) return null;

  const title = delay > 0 ? "SL delay · ~" + delay + " min" : "Departure delayed ~" + line.delay + " min";
  const result = { line, title, arrival, outcome: null, detail: "" };
  if (delay === 0) return { ...result, detail: "Your arrival is not affected" };

  const slExcuse = meetup.slExcuse !== false;
  if (meetup.repOn === false) return { ...result, detail: "No rep on this meetup" };
  if (!meetup.liveEnabled) {
    return { ...result, detail: slExcuse ? "If someone reports you late, SL excuses it" : "SL delays aren't excused in this meetup" };
  }
  if (!Object.keys(meetup.answers || {}).some(otherJoinedCB)) return { ...result, detail: "No rep until someone else joins" };

  const minutesLate = Math.ceil((arrival - onTimeUntil(meetup)) / MINUTE);
  // the delay saved on the meetup is the one rep uses, and it doesn't change after a trip has been started
  const excuse = slExcuse ? excusableDelay(meetup.delays?.[uid]) : 0;
  if (minutesLate <= 0) {
    return { ...result, outcome: "onTime", detail: "If you check in when you arrive: " + (arrival > meetup.startTime ? "on time, within the grace period" : "on time") };
  }
  if (minutesLate <= excuse) return { ...result, outcome: "excused", detail: "If you check in when you arrive: late, but excused by SL" };
  if (!slExcuse) return { ...result, outcome: "late", detail: "If you check in when you arrive: late, and SL delays aren't excused in this meetup" };
  if (delay > MAX_EXCUSE) return { ...result, outcome: "late", detail: "If you check in when you arrive: late. SL excuses at most " + MAX_EXCUSE + " min" };
  return { ...result, outcome: "late", detail: "If you check in when you arrive: about " + (minutesLate - excuse) + " min later than SL's delay explains" };
}
