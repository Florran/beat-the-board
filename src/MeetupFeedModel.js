import { canShareProgress } from "./LiveMeetupModel";
import { formatTime, formatDayTime } from "./utilities";

export const FEED_MAX = 280; 
export const FEED_WARN = 250; 
export const QUICK_MESSAGES = ["On my way", "Running a few min late", "At the entrance"];
const FEED_OPEN = 24 * 60 * 60 * 1000; 

// The text to post, or null if it is empty or too long
export function cleanFeedText(text) {
    const clean = typeof text === "string" ? text.trim() : "";
    if (clean === "" || clean.length > FEED_MAX) return null;
    return clean;
}

// Everyone who is invited, except those who said no or left. The same as in firestore.rules
export function canReadFeed(meetup, uid) {
    return meetup.members.includes(uid) && meetup.answers[uid] !== "cant";
}

export function canPostInFeed(meetup, uid, now) {
    return canReadFeed(meetup, uid) && !meetup.cancelledAt && now < meetup.startTime + FEED_OPEN;
}

// "On my way" only makes sense for someone who is going and has not checked in, before the meetup is over
export function canUseQuickMessages(meetup, uid, now) {
    return meetup.answers[uid] === "join" && canShareProgress(meetup, uid, now);
}

// A post from Firestore in the shape the app uses, or null if it is broken
export function remoteFeedPost(id, data, pending) {
    if (typeof data.from !== "string" || typeof data.text !== "string") return null;
    const createdAt = data.createdAt && typeof data.createdAt.toMillis === "function" ? data.createdAt.toMillis() : null;
    return { id, from: data.from, text: data.text, createdAt, pending };
}

// The posts as the view shows them, newest first
export function feedItems(posts, meetup, me, now) {
    function isSameDay(ms) {
        return new Date(ms).toDateString() === new Date(now).toDateString();
    }
    function itemCB(post) {
        const name = post.from === me ? "You" : meetup.names[post.from] || "Someone";
        const time = post.createdAt === null ? "" : isSameDay(post.createdAt) ? formatTime(post.createdAt) : formatDayTime(post.createdAt);
        return { id: post.id, name, text: post.text, time, pending: post.pending, mine: post.from === me };
    }
    // a message being sent has its time from this computer, whose clock can be wrong
    function newestFirstCB(a, b) {
        if (a.pending !== b.pending) return a.pending ? -1 : 1;
        return (b.createdAt ?? 0) - (a.createdAt ?? 0);
    }
    return [...posts].sort(newestFirstCB).map(itemCB);
}
