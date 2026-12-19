import { describe, test, expect } from "vitest";
import { cleanFeedText, canPostInFeed, canUseQuickMessages, remoteFeedPost, feedItems, FEED_MAX } from "./MeetupFeedModel";

const DAY = 24 * 60 * 60 * 1000;
const START = new Date(2026, 11, 20, 18, 0).getTime();
const meetup = {
    startTime: START,
    liveEnabled: true,
    members: ["me", "anna", "erik"],
    answers: { me: "join", anna: "join", erik: "no" },
    names: { me: "Fredrik", anna: "Anna" },
    progress: {},
};

describe("feed text", function feedTextCB() {
    test("is trimmed", function trimCB() {
        expect(cleanFeedText("  hi  ")).toBe("hi");
    });

    test("empty, only spaces or too long is not sent", function invalidCB() {
        expect(cleanFeedText("")).toBe(null);
        expect(cleanFeedText("   ")).toBe(null);
        expect(cleanFeedText("a".repeat(FEED_MAX + 1))).toBe(null);
        expect(cleanFeedText(undefined)).toBe(null);
    });

    test("exactly the limit is fine", function limitCB() {
        expect(cleanFeedText("a".repeat(FEED_MAX))).toHaveLength(FEED_MAX);
    });
});

describe("who can post", function whoCanPostCB() {
    test("members until a day after the start", function membersCB() {
        expect(canPostInFeed(meetup, "erik", START + DAY - 1)).toBe(true);
        expect(canPostInFeed(meetup, "erik", START + DAY)).toBe(false);
        expect(canPostInFeed(meetup, "stranger", START)).toBe(false);
    });

    test("quick messages only for those going, before the meetup is over", function quickCB() {
        expect(canUseQuickMessages(meetup, "anna", START - 1)).toBe(true);
        expect(canUseQuickMessages(meetup, "erik", START - 1)).toBe(false);
        expect(canUseQuickMessages({ ...meetup, finishedAt: START + 1 }, "anna", START + 2)).toBe(false);
    });
});

describe("posts from Firestore", function remoteCB() {
    test("broken posts are skipped", function brokenCB() {
        expect(remoteFeedPost("p1", { from: "anna", text: 5 }, false)).toBe(null);
        expect(remoteFeedPost("p1", { text: "hi" }, false)).toBe(null);
    });

    test("the time becomes milliseconds", function timeCB() {
        const createdAt = { toMillis: function toMillisCB() { return START; } };
        expect(remoteFeedPost("p1", { from: "anna", text: "hi", createdAt }, true))
            .toEqual({ id: "p1", from: "anna", text: "hi", createdAt: START, pending: true });
    });
});

describe("feed items", function itemsCB() {
    const posts = [
        { id: "a", from: "anna", text: "first", createdAt: START - 60000, pending: false },
        { id: "b", from: "me", text: "second", createdAt: START, pending: true },
        { id: "c", from: "ghost", text: "third", createdAt: START - DAY, pending: false },
    ];

    test("newest first, with You, names and Someone", function orderCB() {
        const items = feedItems(posts, meetup, "me", START);
        expect(items.map(function idCB(item) { return item.id; })).toEqual(["b", "a", "c"]);
        expect(items.map(function nameCB(item) { return item.name; })).toEqual(["You", "Anna", "Someone"]);
        expect(items[0].pending).toBe(true);
        expect(items[0].mine).toBe(true);
    });

    test("posts from another day show the day", function dayCB() {
        const items = feedItems(posts, meetup, "me", START);
        expect(items[1].time).toBe("17:59");
        expect(items[2].time).toMatch(/Sat/);
    });
});