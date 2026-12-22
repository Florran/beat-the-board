// Documents from other users can contain anything if their client was changed.
// They are checked here, so a broken one can't crash the page for everyone else.

function isText(value) {
  return typeof value === "string";
}

function isMap(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// A position is [lat, lon]
export function isCoord(value) {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
    && Math.abs(value[0]) <= 90 && Math.abs(value[1]) <= 180;
}

// Someone with a name that can be shown, the friend code may be missing
export function isReadableUser(user) {
  return isMap(user) && isText(user.username) && (user.friendCode === undefined || isText(user.friendCode));
}

export function isReadableMeetup(meetup) {
  return isText(meetup.title) && isText(meetup.place) && isText(meetup.host)
    && Number.isFinite(meetup.startTime)
    && Array.isArray(meetup.members) && meetup.members.every(isText) && Array.isArray(meetup.reports)
    && isMap(meetup.names) && isMap(meetup.answers) && isMap(meetup.delays);
}

// Fills in what the views need: a name for every member, an icon name,
// and a coordinate that is either valid or missing
export function repairedMeetup(meetup) {
  function addNameCB(names, uid) {
    return { ...names, [uid]: isText(meetup.names[uid]) ? meetup.names[uid] : "Unknown" };
  }
  // The first version saved a list of people, after the meetup when nobody could change their check-in
  function toVoteCB(uid) {
    return [uid, meetup.progress?.[uid]?.arrivedAt];
  }
  function readVotesCB([voter, votes]) {
    return [voter, Array.isArray(votes) ? Object.fromEntries(votes.map(toVoteCB)) : votes];
  }
  function hasVotesCB([, votes]) {
    return isMap(votes);
  }
  return {
    ...meetup,
    lateVotes: Object.fromEntries(Object.entries(meetup.lateVotes || {}).map(readVotesCB).filter(hasVotesCB)),
    names: [...meetup.members, meetup.host].reduce(addNameCB, {}),
    icon: isText(meetup.icon) ? meetup.icon : "calendar-days",
    coord: isCoord(meetup.coord) ? meetup.coord : null,
  };
}
