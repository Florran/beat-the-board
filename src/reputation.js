import { meetupPhase } from "./LiveMeetupModel";

// reputationChange: how much one meetup changes a user's reputation.
// Late means checked in after the grace period, or reported late without a check-in.
//
// Cases:
// 1. Meetup isn't finished yet               -> 0
// 2. Rep is turned off for the meetup        -> 0
// 3. Late, but excused by an SL delay        -> 0
// 4. Late                                    -> -1
// 5. On time                                 -> +1
export function reputationChange(meetup, now, uid) {
  function validReportCB(report) {
    return report.about === uid;
  }

  const myReports = meetup.reports.filter(validReportCB);

  if (meetupPhase(meetup, now) !== "finished") {
    return 0;
  }

  if (meetup.repOn === false) {
    return 0;
  }

  const arrivedAt = meetup.progress?.[uid]?.arrivedAt;
  const late = Number.isFinite(arrivedAt)
    ? arrivedAt > meetup.startTime + (meetup.graceMinutes || 0) * 60000
    : myReports.length > 0;

  if (late && meetup.slExcuse !== false && meetup.delays[uid] > 0) {
    return 0;
  }

  if (late) {
    return -1;
  }

  return 1;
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
