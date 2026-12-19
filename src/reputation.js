import { meetupPhase, onTimeUntil, excusedUntil } from "./LiveMeetupModel";

// reputationChange: how much one meetup changes a user's reputation.
//
// Cases:
// 1. Not finished, rep is turned off, or nobody else joined  -> 0
// 2. On time                                                 -> +1
// 3. Late, but no more than the SL delay explains            -> 0
// 4. Later than that, or never checked in                    -> -1
// Older meetups have no check-in, there the reports decide who was late.
export function reputationChange(meetup, now, uid) {
  function isReportedCB(report) {
    return report.about === uid;
  }
  function otherJoinedCB(other) {
    return other !== uid && meetup.answers[other] === "join";
  }

  if (meetupPhase(meetup, now) !== "finished" || meetup.repOn === false) {
    return 0;
  }

  // a meetup alone gives nothing, otherwise rep could be collected without meeting anyone
  if (!Object.keys(meetup.answers).some(otherJoinedCB)) {
    return 0;
  }

  const onTime = onTimeUntil(meetup);
  const excused = excusedUntil(meetup, uid);

  if (!meetup.liveEnabled) {
    if (!meetup.reports.some(isReportedCB)) return 1;
    return excused > onTime ? 0 : -1;
  }

  const arrivedAt = meetup.progress?.[uid]?.arrivedAt;
  if (!arrivedAt) {
    // the host finished while an SL delay still excused me, so I never got the chance to check in
    return excused > onTime && meetup.finishedAt <= excused ? 0 : -1;
  }
  if (arrivedAt <= onTime) return 1;
  return arrivedAt <= excused ? 0 : -1;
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
