// reputationChange: how much one meetup changes a user's reputation.
//
// Cases:
// 1. Meetup hasn't happened yet              -> 0
// 2. Rep is turned off for the meetup        -> 0
// 3. Reported late, but SL was delayed       -> 0
// 4. Reported late (or didn't show up)       -> -1
// 5. Meetup is over, nobody reported them    -> +1

export function reputationChange(meetup, now, username) {
  function validReportCB(report) {
    return report.about === username;
  }

  const myReports = meetup.reports.filter(validReportCB);

  if (meetup.startTime > now) {
    return 0;
  }

  if (meetup.repOn === false) {
    return 0;
  }

    if (myReports.length > 0 && meetup.delays[username] > 0) {
    return 0;
  }

  if (myReports.length > 0) {
    return -1;
  }

  return 1;
}

// totalReputation: the user's total reputation from all their meetups.
// Only meetups where myAnswer is "join" count.

export function totalReputation(meetups, now, username) {
  function isJoinedCB(meetup) {
    return meetup.myAnswer === "join"; // TODO: use user should use database
  }

  function addReputationCB(sum, meetup) {
    return sum + reputationChange(meetup, now, username);
  }

  const joined = meetups.filter(isJoinedCB);
  return joined.reduce(addReputationCB, 0);



}
