import { onTimeUntil, excusedUntil, excusableDelay } from "./LiveMeetupModel";
import { formatTime } from "./utilities";

const MINUTE = 60 * 1000;
export const STALE_AFTER = 2 * MINUTE; // the same limit as for my own ETA

// How late a moment is after the grace period, in whole minutes rounded up
function minutesLate(meetup, time) {
  return Math.ceil((time - onTimeUntil(meetup)) / MINUTE);
}

// What the SL delay means for this person, so the number never contradicts the pill
function delayText(meetup, uid, progress, excuseOn) {
  const saved = excusableDelay(meetup.delays?.[uid]);
  if (excuseOn && saved > 0) return "SL excuses " + saved + " min";
  if (progress?.delay > 0) return "SL +" + progress.delay + " min" + (excuseOn ? "" : ", not excused here");
  return "";
}

// How one person's arrival looks right now, with the same limits as reputation.js.
// tone is "ok", "info", "late" or "neutral", and the label always says it in words
export function arrivalStatus(meetup, uid, now) {
  const progress = meetup.progress?.[uid];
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
  // past the last moment that still counts, so the rep can't be saved any more
  if (now > excused) return { key: "missed", tone: lateTone, label: "not checked in", time: "", detail };
  if (!progress) return { key: "notSharing", tone: "neutral", label: "not sharing ETA", time: "", detail: "" };

  const time = "ETA " + formatTime(progress.eta);
  if (now - progress.updatedAt > STALE_AFTER) {
    return { key: "stale", tone: "neutral", label: "ETA out of date", time, detail: "Updated " + formatTime(progress.updatedAt) };
  }
  if (progress.eta < now) return { key: "awaiting", tone: "neutral", label: "awaiting check-in", time, detail };
  if (progress.eta <= onTime) return { key: "onTime", tone: "ok", label: "on time", time, detail };
  if (progress.eta <= excused) return { key: "excused", tone: "info", label: "excused by SL", time, detail };
  return { key: "late", tone: lateTone, label: "about " + minutesLate(meetup, progress.eta) + " min late", time, detail };
}

// Everyone going, arrived first in arrival order, then by ETA, then those not sharing
export function arrivalRows(meetup, me, now) {
  function isGoingCB(uid) {
    return meetup.answers?.[uid] === "join";
  }
  function toRowCB(uid, index) {
    return {
      uid,
      name: meetup.names?.[uid] || "Someone",
      isMe: uid === me,
      isHost: uid === meetup.host,
      index,
      ...arrivalStatus(meetup, uid, now),
    };
  }
  function sortKey(row) {
    const progress = meetup.progress?.[row.uid];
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
