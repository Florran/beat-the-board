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
  const day = new Date(ms).toLocaleDateString("en-GB", { weekday: "short" });
  return day + " " + formatTime(ms);
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function nextMeetup(meetups, now) {
  function isUpcomingJoinedCB(m) { return m.startTime > now && m.myAnswer === "join"; }
  function byStartCB(a, b) { return a.startTime - b.startTime; }
  return [...meetups].filter(isUpcomingJoinedCB).sort(byStartCB)[0];
}

// Turns a timestamp into "YYYY-MM-DD" (local time), the format <input type="date"> uses
export function toDateInput(ms) {
  const date = new Date(ms);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

// Turns "2026-12-08" + "18:45" into a timestamp. Gives NaN if the date or time is empty.
export function meetupStartTime(date, time) {
  return new Date(date + "T" + time).getTime();
}

// True if the "New meetup" draft has a title, a place and a start time in the future
export function isValidMeetupDraft(draft, now) {
  const start = meetupStartTime(draft.date, draft.time);
  return draft.title.trim() !== "" && draft.place.trim() !== "" && start > now;
}
