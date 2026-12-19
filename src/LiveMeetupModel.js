const MINUTE = 60 * 1000;
const CHECK_IN_OPENS = 30 * MINUTE; // "I'm here" works from 30 minutes before the start
const TRIP_OPENS = 2 * 60 * MINUTE; // a trip can be started from 2 hours before the start
const AUTO_FINISH = 3 * 60 * MINUTE; // a meetup the host never finishes is over 3 hours after the start
const MAX_EXCUSE = 60; // minutes, the same limit as in firestore.rules

// "planned", "live" or "finished". Meetups without liveEnabled are over when they start
export function meetupPhase(meetup, now) {
  if (meetup.finishedAt) return "finished";
  if (!meetup.liveEnabled) return meetup.startTime <= now ? "finished" : "planned";
  if (now > meetup.startTime + AUTO_FINISH) return "finished";
  return meetup.startTime <= now ? "live" : "planned";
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

// True until the user checks in or the meetup finishes
export function canShareProgress(meetup, uid, now) {
  return meetupPhase(meetup, now) !== "finished" && !hasArrived(meetup, uid);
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
