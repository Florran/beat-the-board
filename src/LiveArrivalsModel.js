import { onTimeUntil, excusedUntil, excusableDelay, isTooEarlyForTrip, currentProgress } from "./LiveMeetupModel";
import { lateVotesAbout } from "./ReputationModel";
import { formatTime } from "./utilities";

const MINUTE = 60 * 1000;
const GPS_FRESH_FOR = 4 * MINUTE; // positions are written at least every 2 to 2.5 minutes
export const STALE_AFTER = 6 * MINUTE; // the same limit as for my own ETA

// How late a moment is after the grace period, in whole minutes rounded up
function minutesLate(meetup, time) {
  return Math.ceil((time - onTimeUntil(meetup)) / MINUTE);
}

// What the SL delay means for this person, so the number never contradicts the pill
function delayText(meetup, uid, progress, excuseOn) {
  const saved = excusableDelay(meetup.delays?.[uid]);
  if (excuseOn && saved > 0) return "SL excuses " + saved + " min";
  // without rep there is nothing to excuse
  const notExcused = meetup.slExcuse === false && meetup.repOn !== false;
  if (progress?.delay > 0) return "SL +" + progress.delay + " min" + (notExcused ? ", not excused here" : "");
  return "";
}

// How one person's arrival looks right now, with the same limits as reputation.js.
// tone is "ok", "info", "late" or "neutral", and the label always says it in words
export function arrivalStatus(meetup, uid, now) {
  const progress = currentProgress(meetup, uid);
  const onTime = onTimeUntil(meetup);
  const excuseOn = meetup.repOn !== false && meetup.slExcuse !== false;
  const excused = excuseOn ? excusedUntil({ ...meetup, delays: meetup.delays || {} }, uid) : onTime;
  const lateTone = meetup.repOn === false ? "neutral" : "late";
  const detail = delayText(meetup, uid, progress, excuseOn);

  if (progress?.arrivedAt) {
    const time = "Checked in " + formatTime(progress.arrivedAt);
    if (progress.arrivedAt <= onTime) return { key: "arrived", tone: "ok", label: "arrived", time, detail: "" };
    if (progress.arrivedAt <= excused) return { key: "arrivedExcused", tone: "info", label: "arrived · excused by SL", time, detail };
    return { key: "arrivedLate", tone: lateTone, label: "arrived " + minutesLate(meetup, progress.arrivedAt) + " min late", time, detail };
  }
  const time = progress ? "ETA " + formatTime(progress.eta) : "";
  // too late and nothing says they are still coming. Someone on the way keeps their ETA
  if (now > excused && !(progress?.eta >= now)) return { key: "missed", tone: lateTone, label: "not checked in", time, detail };
  if (!progress) return { key: "notSharing", tone: "neutral", label: "no ETA yet", time, detail: "" };

  // hours ahead the ETA is the planned trip, which SL isn't asked about again until later
  if (!isTooEarlyForTrip(meetup, now) && now - progress.updatedAt > STALE_AFTER) {
    return { key: "stale", tone: "neutral", label: "ETA out of date", time, detail: "Updated " + formatTime(progress.updatedAt) };
  }
  if (progress.eta < now) return { key: "awaiting", tone: "neutral", label: "awaiting check-in", time, detail };
  if (progress.eta <= onTime) return { key: "onTime", tone: "ok", label: "on time", time, detail };
  if (progress.eta <= excused) return { key: "excused", tone: "info", label: "excused by SL", time, detail };
  return { key: "late", tone: lateTone, label: "about " + minutesLate(meetup, progress.eta) + " min late", time, detail };
}

// Everyone going, arrived first in arrival order, then by ETA, then those not sharing
export function arrivalRows(meetup, me, now, positions = []) {
  function isGoingCB(uid) {
    return meetup.answers?.[uid] === "join";
  }
  function toRowCB(uid, index) {
    const status = arrivalStatus(meetup, uid, now);
    function isFreshPositionCB(position) {
      return position.uid === uid && now - position.updatedAt <= GPS_FRESH_FOR;
    }
    const gps = positions.find(isFreshPositionCB);
    // A current GPS fix does not refresh an old SL prediction.
    if (gps && (status.key === "stale" || status.key === "notSharing")) {
      status.label = "Live location";
      status.tone = "info";
      status.time = "GPS " + formatTime(gps.updatedAt);
      status.detail = "No current ETA";
    } else if (gps && !status.key.startsWith("arrived")) {
      if (status.key === "missed") status.time = "";
      status.gps = "GPS " + formatTime(gps.updatedAt);
    }
    const lateVotes = lateVotesAbout(meetup, now, uid, me);
    if (lateVotes.decided) {
      status.label = "voted not in time";
      status.tone = "late";
    }
    return {
      uid,
      lateVotes,
      name: meetup.names?.[uid] || "Someone",
      isMe: uid === me,
      isHost: uid === meetup.host,
      index,
      ...status,
    };
  }
  function sortKey(row) {
    const progress = currentProgress(meetup, row.uid);
    if (progress?.arrivedAt) return [0, progress.arrivedAt];
    if (progress) return [1, progress.eta];
    return [2, 0];
  }
  function arrivalOrderCB(a, b) {
    const [groupA, timeA] = sortKey(a);
    const [groupB, timeB] = sortKey(b);
    return groupA - groupB || timeA - timeB || a.index - b.index;
  }
  return (meetup.members || []).filter(isGoingCB).map(toRowCB).sort(arrivalOrderCB);
}

// The heading text for the rows from arrivalRows
export function arrivalSummary(rows, phase) {
  function hasArrivedCB(row) {
    return row.key.startsWith("arrived");
  }
  const arrived = rows.filter(hasArrivedCB).length;
  return {
    arrived,
    total: rows.length,
    text: rows.length === 0 ? "Nobody's going yet" : arrived + "/" + rows.length + " arrived",
    caption: phase === "live" ? "Live now" : "Getting ready",
  };
}
