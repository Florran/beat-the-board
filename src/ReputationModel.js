import { excuseWindowOpen, lateVoteWindowOpen, meetupPhase, onTimeUntil, excusedUntil, hasArrived } from "./LiveMeetupModel";
import { goingPeople, pastMeetups } from "./utilities";

// reputationChange: how much one meetup changes a user's reputation.
//
// Cases:
// 1. Not finished, rep is turned off, or nobody else joined  -> 0
// 2. Nobody checked in                                       -> 0
// 3. On time                                                 -> +1
// 4. Late, but no more than the SL delay explains            -> 0 (if SL delays are excused)
// 5. Later than that, or not checked in when others did      -> -1
// 6. Checked in, but the group voted that it wasn't in time  -> -1
// Older meetups have no check-in, there the reports decide who was late.
export function reputationChange(meetup, now, uid) {
  return reputationResult(meetup, now, uid).rep;
}

// A strict majority of everyone else who joined must approve, including in a two-person meetup.
export function reputationResult(meetup, now, uid) {
  const result = arrivalResult(meetup, now, uid);
  if (result.rep !== -1 || !meetup.liveEnabled || meetup.answers[uid] !== "join") return result;
  const request = meetup.excuseRequests?.[uid];
  const open = excuseWindowOpen(meetup, now);
  if (!request) return { ...result, canRequest: open };

  function approvesCB(other) {
    return request.votes[other] === true;
  }
  const { voters, needed } = votersAbout(meetup, uid);
  const approvals = voters.filter(approvesCB).length;
  const approved = approvals >= needed;
  return { rep: approved ? 0 : -1, request, approvals, needed, approved, voting: open && !approved };
}

// Everyone else who joined, and how many of them it takes to decide something about uid
function votersAbout(meetup, uid) {
  function otherJoinedCB(other) {
    return other !== uid && meetup.answers[other] === "join";
  }
  const voters = Object.keys(meetup.answers).filter(otherJoinedCB);
  return { voters, needed: Math.floor(voters.length / 2) + 1 };
}

// The votes that someone who checked in was not there in time, and what the person me can do.
// A vote belongs to one check-in, so it doesn't count after that check-in is undone
export function lateVotesAbout(meetup, now, uid, me) {
  const arrivedAt = meetup.progress?.[uid]?.arrivedAt;
  function votedLateCB(voter) {
    return !!arrivedAt && meetup.lateVotes?.[voter]?.[uid] === arrivedAt;
  }
  const { voters, needed } = votersAbout(meetup, uid);
  const count = voters.filter(votedLateCB).length;
  return { count, needed, decided: count >= needed, mine: voters.includes(me) && votedLateCB(me), canVote: canVoteLate(meetup, now, me, uid) };
}

// Only a check-in that would count can be questioned, by someone else who joined
export function canVoteLate(meetup, now, me, uid) {
  return me !== uid && meetup.answers[me] === "join" && meetup.answers[uid] === "join"
    && lateVoteWindowOpen(meetup, uid, now)
    && meetup.progress[uid].arrivedAt <= excusedUntil(meetup, uid);
}

function arrivalResult(meetup, now, uid) {
  function isReportedCB(report) {
    return report.about === uid;
  }
  function otherJoinedCB(other) {
    return other !== uid && meetup.answers[other] === "join";
  }
  // someone who checked in and then left doesn't count
  function isThereCB(member) {
    return meetup.answers[member] === "join" && hasArrived(meetup, member);
  }

  if (meetupPhase(meetup, now) !== "finished" || meetup.repOn === false) {
    return { rep: 0 };
  }

  // a meetup alone gives nothing, otherwise rep could be collected without meeting anyone
  if (!Object.keys(meetup.answers).some(otherJoinedCB)) {
    return { rep: 0 };
  }

  const onTime = onTimeUntil(meetup);
  const excused = excusedUntil(meetup, uid);

  if (!meetup.liveEnabled) {
    if (!meetup.reports.some(isReportedCB)) return { rep: 1 };
    return excused > onTime ? { rep: 0, slExcused: true } : { rep: -1 };
  }

  // everyone forgot the check-in, so nobody can tell who was late
  if (!Object.keys(meetup.answers).some(isThereCB)) {
    return { rep: 0 };
  }

  const arrivedAt = meetup.progress?.[uid]?.arrivedAt;
  if (!arrivedAt) {
    // the host finished while I still had time to get there, so I never got the chance to check in
    return meetup.finishedAt <= excused ? { rep: 0, endedEarly: true } : { rep: -1 };
  }
  if (arrivedAt <= excused && lateVotesAbout(meetup, now, uid).decided) return { rep: -1 };
  if (arrivedAt <= onTime) return { rep: 1 };
  return arrivedAt <= excused ? { rep: 0, slExcused: true } : { rep: -1 };
}

// Only check-ins earn a place. Equal timestamps share the same place.
// canRequest and canVote say what the person me can do with each excuse
export function meetupResults(meetup, now, me) {
  function resultCB(person) {
    const result = reputationResult(meetup, now, person.uid);
    const isMe = person.uid === me;
    const arrivedAt = meetup.liveEnabled ? meetup.progress?.[person.uid]?.arrivedAt : null;
    return {
      ...person,
      ...result,
      canRequest: isMe && !!result.canRequest,
      canVote: !isMe && !!result.voting && meetup.answers[me] === "join" && !(me in result.request.votes),
      lateVotes: lateVotesAbout(meetup, now, person.uid, me),
      arrivedAt: arrivedAt || null,
      withinGrace: arrivedAt > meetup.startTime && arrivedAt <= onTimeUntil(meetup),
      place: null,
    };
  }

  function byArrivalCB(a, b) {
    if (!a.arrivedAt) return b.arrivedAt ? 1 : 0;
    if (!b.arrivedAt) return -1;
    return a.arrivedAt - b.arrivedAt;
  }

  const rows = goingPeople(meetup).map(resultCB).sort(byArrivalCB);
  function assignPlaceCB(row, index) {
    if (!row.arrivedAt) return;
    const previous = rows[index - 1];
    row.place = previous?.arrivedAt === row.arrivedAt ? previous.place : index + 1;
  }
  rows.forEach(assignPlaceCB);
  return rows;
}

// totalReputation: the user's total reputation from all their meetups.
// Only meetups the user answered "join" to count.

export function totalReputation(meetups, now, uid) {
  function isJoinedCB(meetup) {
    return meetup.answers[uid] === "join";
  }

  function addReputationCB(sum, meetup) {
    return sum + reputationChange(meetup, now, uid);
  }

  const joined = meetups.filter(isJoinedCB);
  return joined.reduce(addReputationCB, 0);
}

// How many meetups in a row the user was on time to, counted back from the latest.
// Meetups that gave 0, e.g. when SL was delayed, neither add to the streak nor break it.
export function onTimeStreak(meetups, now, uid) {
  function changeCB(meetup) {
    return reputationChange(meetup, now, uid);
  }
  function isCountedCB(change) {
    return change !== 0;
  }
  function isLateCB(change) {
    return change < 0;
  }

  const changes = pastMeetups(meetups, now, uid).map(changeCB).filter(isCountedCB);
  const latestLate = changes.findIndex(isLateCB);
  return latestLate === -1 ? changes.length : latestLate;
}

// The titles and the lowest reputation for each one, lowest first.
// Below the first limit the user keeps the first title
const TITLES = [
  { name: "Ghost", rep: -50 },
  { name: "Missed the train", rep: -15 },
  { name: "Running late", rep: -5 },
  { name: "Fresh start", rep: 0 },
  { name: "Regular", rep: 5 },
  { name: "Reliable", rep: 15 },
  { name: "Punctual", rep: 30 },
  { name: "On the dot", rep: 60 },
  { name: "Clockwork", rep: 100 },
];

function titleNameCB(title) {
  return title.name;
}
export const rankNames = TITLES.map(titleNameCB);

// The user's title, the next one and how far they have come towards it (0 to 1).
// next is null after the last title
export function titleProgress(rep) {
  function isReachedCB(title) {
    return rep >= title.rep;
  }
  function isAheadCB(title) {
    return rep < title.rep && title !== TITLES[0];
  }

  const current = TITLES.findLast(isReachedCB) ?? TITLES[0];
  const next = TITLES.find(isAheadCB);
  if (!next) return { title: current.name, next: null, repLeft: 0, progress: 1 };

  return {
    title: current.name,
    next: next.name,
    repLeft: next.rep - rep,
    progress: Math.max(0, (rep - current.rep) / (next.rep - current.rep)),
  };
}

// Share of meetups on time, and minutes checked in before the start in total.
// Only meetups that changed the reputation count, so onTimePercent is null before the first one
export function punctualityStats(meetups, now, uid) {
  function isCountedCB(meetup) {
    return reputationChange(meetup, now, uid) !== 0;
  }
  function isOnTimeCB(meetup) {
    return reputationChange(meetup, now, uid) > 0;
  }
  function addEarlyCB(sum, meetup) {
    const arrivedAt = meetup.progress?.[uid]?.arrivedAt;
    return arrivedAt && !lateVotesAbout(meetup, now, uid).decided ? sum + Math.max(0, meetup.startTime - arrivedAt) : sum;
  }

  const counted = pastMeetups(meetups, now, uid).filter(isCountedCB);
  return {
    onTimePercent: counted.length > 0 ? Math.round((100 * counted.filter(isOnTimeCB).length) / counted.length) : null,
    minutesEarly: Math.floor(counted.reduce(addEarlyCB, 0) / 60000),
  };
}

// The people I have reported as late to a meetup
export function reportedBy(meetup, uid) {
  function isMyReportCB(report) {
    return report.from === uid;
  }
  function aboutCB(report) {
    return report.about;
  }
  return meetup.reports.filter(isMyReportCB).map(aboutCB);
}
