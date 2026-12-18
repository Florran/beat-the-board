import { meetupPhase } from "./LiveMeetupModel";
// reputationChange: how much one meetup changes a user's reputation.
//
// Cases:
// 1. Meetup hasn't happened yet              -> 0
// 2. Rep is turned off for the meetup        -> 0
// 3. Reported late, but SL was delayed       -> 0
// 4. Reported late (or didn't show up)       -> -1
// 5. Meetup is over, nobody reported them    -> +1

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

  if (myReports.length > 0 && meetup.delays[uid] > 0) {
    return 0;
  }

  if (myReports.length > 0) {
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
