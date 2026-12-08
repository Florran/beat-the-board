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

export function matchingUsers(users, text, excludedUsernames) {
  const search = text.trim().replace("@", "").toLowerCase();

  function matchesCB(user) {
    return search !== ""
      && user.username.toLowerCase().startsWith(search)
      && !excludedUsernames.includes(user.username);
  }

  return users.filter(matchesCB);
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

// True if the "New meetup" draft has a title, a place and a start time in the future
export function isValidMeetupDraft(draft, now) {
  const start = meetupStartTime(draft.date, draft.time);
  return draft.title.trim() !== "" && draft.place.trim() !== "" && start > now;
}

// the profile a new user starts with, made from their Google account
export function makeProfile(user) {
  const name = user.displayName || user.email || "user";
  const username = name.split(" ")[0].split("@")[0];
  const digits = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return {
    username: username,
    friendCode: username.slice(0, 2).toUpperCase() + "-" + digits,
    streak: 0,
  };
}
