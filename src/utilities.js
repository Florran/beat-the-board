export function pendingInvites(meetups) {
  return meetups.filter(m => m.myAnswer === null);
}

export function pastMeetups(meetups, now) {
  function isPastCB(meetup) {
    return meetup.startTime < now && meetup.myAnswer === "join";
  }
  return meetups.filter(isPastCB);
}

export function formatDayTime(ms) {
  const day = new Date(ms).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return day + " " + formatTime(ms);
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// All joined meetups that haven't happened yet, soonest first
export function upcomingMeetups(meetups, now) {
  function isUpcomingJoinedCB(meetup) {
    return meetup.startTime > now && meetup.myAnswer === "join";
  }
  function byStartCB(a, b) {
    return a.startTime - b.startTime;
  }
  return meetups.filter(isUpcomingJoinedCB).sort(byStartCB);
}

export function nextMeetup(meetups, now) {
  return upcomingMeetups(meetups, now)[0];
}

// Turns "today"/"tomorrow" + "18:45" into a timestamp. Gives NaN if the time is empty.
export function meetupStartTime(day, time, now) {
  const parts = time.split(":");
  const start = new Date(now);
  if (day === "tomorrow") start.setDate(start.getDate() + 1);
  start.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
  return start.getTime();
}

// True if the "New meetup" draft has a title, a place and a start time in the future
export function isValidMeetupDraft(draft, now) {
  const start = meetupStartTime(draft.day, draft.time, now);
  return draft.title.trim() !== "" && draft.place.trim() !== "" && start > now;
}
