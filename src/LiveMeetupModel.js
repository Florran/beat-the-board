const MINUTE = 60 * 1000;
const CHECK_IN_OPENS = 30 * MINUTE; // "I'm here" works from 30 minutes before the start
const TRIP_OPENS = 2 * 60 * MINUTE; // from 2 hours before the start the ETA is live and positions are shared without opening the map
const AUTO_FINISH = 3 * 60 * MINUTE; // a meetup the host never finishes is over 3 hours after the start
const LATE_VOTE_TIME = 30 * MINUTE; // the same limit as in firestore.rules
const MAX_EXCUSE = 60; // minutes, the same limit as in firestore.rules

// "planned", "live", "finished" or "cancelled". Meetups without liveEnabled are over when they start
export function meetupPhase(meetup, now) {
  if (meetup.cancelledAt) return "cancelled";
  if (meetup.finishedAt) return "finished";
  if (!meetup.liveEnabled) return meetup.startTime <= now ? "finished" : "planned";
  if (now > meetup.startTime + AUTO_FINISH) return "finished";
  return meetup.startTime <= now ? "live" : "planned";
}

// Excuses can be asked for and voted on until a day after the end
export function excuseWindowOpen(meetup, now) {
  const end = meetup.finishedAt ?? meetup.startTime + AUTO_FINISH;
  return meetup.liveEnabled && meetup.repOn !== false && meetupPhase(meetup, now) === "finished"
    && now < end + 24 * 60 * MINUTE;
}

// A check-in can be voted on right away, until half an hour after the grace period.
// Someone who checks in after the grace period can be voted on for half an hour too
export function lateVoteWindowOpen(meetup, uid, now) {
  const arrivedAt = meetup.progress?.[uid]?.arrivedAt;
  return !!meetup.liveEnabled && meetup.repOn !== false && !meetup.cancelledAt && !!arrivedAt
    && now < Math.max(onTimeUntil(meetup), arrivedAt) + LATE_VOTE_TIME;
}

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

// Someone's ETA or check-in. After an undone check-in there is none until SL gives a new ETA
export function currentProgress(meetup, uid) {
  const progress = meetup.progress?.[uid];
  return progress?.arrivedAt === 0 ? undefined : progress;
}

// For someone who checked in by mistake. The server still knows the check-in as 0, so an old tab can't remove a real one
export function canUndoCheckIn(meetup, uid, now) {
  return meetup.answers[uid] === "join" && hasArrived(meetup, uid) && !isOver(meetup, now);
}

// Too late, and nothing says that they are still on the way
export function hasMissed(meetup, uid, now) {
  const eta = currentProgress(meetup, uid)?.eta;
  return !hasArrived(meetup, uid) && now > excusedUntil(meetup, uid) && !(eta >= now);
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

export function tripOpensAt(meetup) {
  return meetup.startTime - TRIP_OPENS;
}

export function isTooEarlyForTrip(meetup, now) {
  return !!meetup.liveEnabled && now < tripOpensAt(meetup);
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

// How long a leg is meant to take, from SL's planned times, so short walks aren't rounded to whole minutes
export function plannedDuration(leg) {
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

// Keep the last estimate only when SL omits it for the same journey.
export function tripWithArrival(trip, previous) {
  const last = trip.legs.at(-1);
  function isRideCB(leg) {
    return leg.kind === "ride";
  }
  const ride = trip.legs.findLast(isRideCB);
  const planned = Date.parse(last.to.plannedTime);
  const hasEstimate = last.to.estimated || !!ride?.to.estimated;
  if (!hasEstimate && previous?.hasEstimate) {
    const { arrival, delay, updatedAt } = previous;
    return { ...trip, arrival, delay, updatedAt, hasEstimate: true };
  }
  const arrival = expectedArrival(trip);
  const delay = Math.max(0, Math.round((arrival - planned) / MINUTE) || 0);
  return { ...trip, arrival: new Date(arrival).toISOString(), delay, hasEstimate };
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
  const arrival = Date.parse(trip.arrival);
  const delay = trip.delay;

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
  const excuse = slExcuse ? excusableDelay(meetup.delays?.[uid]) : 0;
  if (minutesLate <= 0) {
    return { ...result, outcome: "onTime", detail: "If you check in when you arrive: " + (arrival > meetup.startTime ? "on time, within the grace period" : "on time") };
  }
  if (minutesLate <= excuse) return { ...result, outcome: "excused", detail: "If you check in when you arrive: late, but excused by SL" };
  if (!slExcuse) return { ...result, outcome: "late", detail: "If you check in when you arrive: late, and SL delays aren't excused in this meetup" };
  if (delay > MAX_EXCUSE) return { ...result, outcome: "late", detail: "If you check in when you arrive: late. SL excuses at most " + MAX_EXCUSE + " min" };
  return { ...result, outcome: "late", detail: "If you check in when you arrive: about " + (minutesLate - excuse) + " min later than SL's delay explains" };
}
