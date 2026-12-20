import { meetupPhase, onTimeUntil, excusedUntil, hasArrived } from "./LiveMeetupModel";
import { goingPeople, pastMeetups } from "./utilities";

// reputationChange: how much one meetup changes a user's reputation.
//
// Cases:
// 1. Not finished, rep is turned off, or nobody else joined  -> 0
// 2. Nobody checked in                                       -> 0
// 3. On time                                                 -> +1
// 4. Late, but no more than the SL delay explains            -> 0 (if SL delays are excused)
// 5. Later than that, or not checked in when others did      -> -1
// Older meetups have no check-in, there the reports decide who was late.
export function reputationChange(meetup, now, uid) {
  return reputationResult(meetup, now, uid).rep;
}

function reputationResult(meetup, now, uid) {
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
  if (arrivedAt <= onTime) return { rep: 1 };
  return arrivedAt <= excused ? { rep: 0, slExcused: true } : { rep: -1 };
}

// Only check-ins earn a place. Equal timestamps share the same place.
export function meetupResults(meetup, now) {
  function resultCB(person) {
    const arrivedAt = meetup.liveEnabled ? meetup.progress?.[person.uid]?.arrivedAt : null;
    return {
      ...person,
      ...reputationResult(meetup, now, person.uid),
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
