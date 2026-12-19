// "planned", "live" or "finished". Meetups without liveEnabled are over when they start
export function meetupPhase(meetup, now) {
  if (meetup.finishedAt) return "finished";
  if (!meetup.liveEnabled) return meetup.startTime <= now ? "finished" : "planned";
  if (meetup.startTime <= now || Object.keys(meetup.progress || {}).length) return "live";
  return "planned";
}

// True until the user checks in or the meetup finishes
export function canShareProgress(meetup, uid, now) {
  return meetupPhase(meetup, now) !== "finished" && !meetup.progress?.[uid]?.arrivedAt;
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
  if (progress.eta > meetup.startTime + (meetup.graceMinutes || 0) * 60000) return "Late";
  if (progress.delay > 0) return "Delayed";
  return "On the way";
}
