// honorChange: how much one meetup changes a user's honor.
//
// Cases:
// 1. Meetup hasn't happened yet              -> 0
// 2. Reported late, but SL was delayed       -> 0
// 3. Reported late (or didn't show up)       -> -1
// 4. Meetup is over, nobody reported them    -> +1

export function honorChange(meetup, now, username) {
  function validReportCB(report) {
    return report.about === username;
  }

  const myReports = meetup.reports.filter(validReportCB);

  if (meetup.startTime > now) {
    return 0;
  }

  if (myReports.length > 0 && meetup.slDelayed) { // TODO:fix so its for a singular person
    return 0;
  }

  if (myReports.length > 0) {
    return -1;
  }

  return 1;
}

// totalHonor: the user's total honor from all their meetups.
// Only meetups where myAnswer is "join" count.

export function totalHonor(meetups, now, username) {
  function isJoinedCB(meetup) {
    return meetup.myAnswer === "join"; // TODO: use user should use database
  }

  function addHonorCB(sum, meetup) {
    return sum + honorChange(meetup, now, username);
  }

  const joined = meetups.filter(isJoinedCB);
  return joined.reduce(addHonorCB, 0);
}
