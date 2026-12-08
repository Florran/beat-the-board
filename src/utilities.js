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
export function matchingUsers(users, text, excludedUsernames) {
  const search = text.trim().replace("@", "").toLowerCase();

  function matchesCB(user) {
    return search !== ""
      && user.username.toLowerCase().startsWith(search)
      && !excludedUsernames.includes(user.username);
  }

  return users.filter(matchesCB);
}