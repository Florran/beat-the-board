import { model } from "./BtbModel";
import { observable, configure, reaction } from "mobx";


// "observed" (default): All state that is observed somewhere needs to be changed through actions.
// This is the default, and the recommended strictness mode in non-trivial applications.
// https://mobx.js.org/configuration.html#enforceactions
configure({ enforceActions: "observed" });
export const reactiveModel = observable(model);

// hashChangedACB keeps the model up to date on the current hash path
// using a event listener on the hashchange event.
// The initial hashChangedACB call is for the first page load
function hashChangedACB() {
  reactiveModel.setCurrentPath(window.location.hash.slice(1) || "/");
}
window.addEventListener("hashchange", hashChangedACB);
hashChangedACB();


// Makes the model available in the browser console as "myModel"
// used only as debugging
window.myModel = reactiveModel; // TODO: remove this before prod

// TODO: remove everything around mockData from this file before prod
import { mockMeetups, mockProfile, mockFriends, mockFriendRequests } from "./mockData";
reactiveModel.setProfile(mockProfile);
reactiveModel.setMeetups(mockMeetups);

// This should be called at start in prod but it relies on mockData right now
// hence it needs to be called down here after the import
reactiveModel.setFriends(mockFriends);
reactiveModel.setFriendRequests(mockFriendRequests);
// When SL answers with a new trip, save my delay on the next meetup
function nextTripDataACB() {
  return reactiveModel.nextTripPromiseState.data;
}
function saveDelayACB() {
  reactiveModel.saveNextTripDelay();
}
reaction(nextTripDataACB, saveDelayACB);
// TODO: planNextTrip only runs once at app start, so the delay is never updated.
// It should run again when meetups change or every few minutes.
reactiveModel.planNextTrip();
