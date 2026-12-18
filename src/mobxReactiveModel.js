import { model } from "./BtbModel";
import { observable, configure, reaction } from "mobx";
import { nextMeetup } from "./utilities";
import { connectToPersistence } from "./firestoreModel";
import { connectFriendsToPersistence } from "./FriendsPersistence";
import { connectMeetupsToPersistence } from "./MeetupsPersistence";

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

function tickACB() {
  reactiveModel.tick();
}
setInterval(tickACB, 30*1000)


// Makes the model available in the browser console as "myModel"
// used only as debugging
window.myModel = reactiveModel; // TODO: remove this before prod

// login and saving/reading the user's data in Firestore
connectToPersistence(reactiveModel, reaction);
connectFriendsToPersistence(reactiveModel, reaction);
connectMeetupsToPersistence(reactiveModel, reaction);

// When SL answers with a new trip, save my delay on the next meetup
function nextTripDataACB() {
  return [reactiveModel.nextTripPromiseState.data, reactiveModel.chosenTripIndex]; // so mobx reacts to both not only the promise state
}
function saveDelayACB() {
  reactiveModel.saveNextTripDelay();
}
reaction(nextTripDataACB, saveDelayACB);

// When the next meetup or the home stop changes, plan a new trip.
// A string is returned since a new array would never equal the last one and replan on every tick
function tripInputsACB() {
  const next = reactiveModel.profile && nextMeetup(reactiveModel.meetups, reactiveModel.now, reactiveModel.profile.uid);
  return (next ? next.id : "") + "|" + (reactiveModel.homeStop ? reactiveModel.homeStop.id : "");
}
function planTripACB() {
  reactiveModel.resetRoute(); // so chosenTripIndex does not point at a trip for a previous meetup
  reactiveModel.planNextTrip();
}
reaction(tripInputsACB, planTripACB);

// When the GPS position arrives, or the user stops using it, plan the trip again from the new start
function myLocationACB() {
  const location = reactiveModel.myLocationPromiseState.data;
  return reactiveModel.useMyLocation && location ? location.join(",") : "";
}
reaction(myLocationACB, planTripACB);


// When the GPS answers (or is turned off), look up the name of the place so the user sees where routes start
function myLocationDataACB() {
  return reactiveModel.myLocationPromiseState.data;
}
function lookUpMyPlaceACB() {
  reactiveModel.lookUpMyPlace();
}
reaction(myLocationDataACB, lookUpMyPlaceACB);

// When the New meetup page is opened, make sure the draft's date isn't in the past
function currentPathACB() {
  return reactiveModel.currentPath;
}
function newMeetupOpenedACB(path) {
  if (path === "/new") reactiveModel.refreshNewMeetupDate();
}
reaction(currentPathACB, newMeetupOpenedACB);

// When the user types in the place field of the New meetup form, search for matching places.
// The timer restarts on every letter, so the search runs once the user pauses typing
let placeSearchTimer = null;
function placeSearchTextACB() {
  return reactiveModel.placeSearchText;
}
function searchPlacesACB() {
  reactiveModel.searchPlaces();
}
function placeChangedACB() {
  clearTimeout(placeSearchTimer);
  placeSearchTimer = setTimeout(searchPlacesACB, 400);
}
reaction(placeSearchTextACB, placeChangedACB);

// Same as above for the home stop search on the You page
let homeStopTimer = null;
function homeStopSearchTextACB() {
  return reactiveModel.homeStopSearchText;
}
function searchHomeStopsACB() {
  reactiveModel.searchHomeStops();
}
function homeStopTextChangedACB() {
  clearTimeout(homeStopTimer);
  homeStopTimer = setTimeout(searchHomeStopsACB, 400);
}
reaction(homeStopSearchTextACB, homeStopTextChangedACB);

// TODO: the trip (and the delay) is only fetched again when the next meetup changes.
// It should also refresh every few minutes so the delay stays up to date.

// When dark mode is switched, set the theme on the page so the CSS can change colors
function darkModeACB() {
  return reactiveModel.darkMode;
}
function applyThemeACB(darkMode) {
  document.documentElement.dataset.theme = darkMode ? "dark" : "light";
}
reaction(darkModeACB, applyThemeACB, { fireImmediately: true });

// After logging out, the next login should start on Home and not on the page the last user was on
function userACB() {
  return reactiveModel.user;
}
function userChangedACB(user) {
  if (user === null) window.location.hash = "#/";
}
reaction(userACB, userChangedACB);
