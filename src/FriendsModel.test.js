import { test, expect } from "vitest";
import { model } from "./BtbModel";
import { visibleFriends } from "./utilities";

const me = { uid: "me", username: "Melvin", rep: 2, isMe: true };
const friends = [
  { uid: "a", username: "Anna", rep: 1, lastInteraction: 10 },
  { uid: "b", username: "Bo", rep: 3, lastInteraction: 20 },
];

function uidCB(friend) {
  return friend.uid;
}

test("the leaderboard includes me and keeps the real rank when searching", function leaderboardCB() {
  expect(visibleFriends(friends, me, "rep", "").map(uidCB)).toEqual(["b", "me", "a"]);
  expect(visibleFriends(friends, me, "rep", "ann")).toEqual([{ ...friends[0], rank: 3 }]);
});

test("the recent list only shows friends, latest first", function recentCB() {
  expect(visibleFriends(friends, me, "recent", "").map(uidCB)).toEqual(["b", "a"]);
  expect(visibleFriends(friends, me, "recent", "ann").map(uidCB)).toEqual(["a"]);
});

test("a picked suggestion is added by code when usernames are the same", function suggestionCB() {
  const users = [
    { uid: "x", username: "Sam", friendCode: "SA-1111" },
    { uid: "y", username: "Sam", friendCode: "SA-2222" },
  ];
  const state = { ...model, profile: { uid: "me", friendCode: "ME-1" }, foundUsers: users };
  state.sendFriendRequestTo(users[1]);
  expect(state.sentRequests.map(uidCB)).toEqual(["y"]);
});
