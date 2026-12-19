import { connectReputationToPersistence } from "./ReputationPersistence";
import { model } from "./BtbModel";
import { observable, configure, reaction } from "mobx";
import { nextMeetup, roundedLocation, distanceInMeters } from "./utilities";
import { watchMyLocation } from "./locationService";
import { connectToPersistence } from "./firestoreModel";
import { connectFriendsToPersistence } from "./FriendsPersistence";
import { connectMeetupsToPersistence } from "./MeetupsPersistence";
import { connectLiveLocationToPersistence } from "./LiveLocationPersistence";
import { connectMeetupFeedToPersistence } from "./MeetupFeedPersistence";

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
setInterval(tickACB, 30 * 1000);

// login and saving/reading the user's data in Firestore
connectToPersistence(reactiveModel, reaction);
connectFriendsToPersistence(reactiveModel, reaction);
connectMeetupsToPersistence(reactiveModel, reaction);
connectReputationToPersistence(reactiveModel, reaction);
connectLiveLocationToPersistence(reactiveModel, reaction);
connectMeetupFeedToPersistence(reactiveModel, reaction);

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

// While "Start from my location" is on, or I share where I am on the way to a meetup, follow the GPS.
// "Try again" starts it again after an error
let stopMyLocation = null;
function myLocationWatchACB() {
  const needed = reactiveModel.useMyLocation || reactiveModel.sharingMeetupId();
  return needed ? "on " + reactiveModel.myLocationAttempt : "";
}
function gotMyLocationACB(location) {
  reactiveModel.setMyLocation(location);
}
function myLocationErrorACB(error) {
  reactiveModel.setMyLocationError(error);
}
function myLocationWatchChangedACB(on) {
  if (stopMyLocation) stopMyLocation();
  stopMyLocation = on ? watchMyLocation(gotMyLocationACB, myLocationErrorACB) : null;
  if (!on) reactiveModel.setMyLocation(null); // so an old position is never shared or used later
}
reaction(myLocationWatchACB, myLocationWatchChangedACB);

// Plan the trip again when I have moved more than 100 m from where it was planned, or stop using my location.
// Never when a trip starts, during it or when it ends, so the trip I am on stays the same
let plannedFrom = null; // the position the trip was last planned from, null when it starts at the home stop
function myLocationACB() {
  if (reactiveModel.startedTripMeetupId) return "started";
  return reactiveModel.useMyLocation ? reactiveModel.myLocation : null;
}
function replanFromMyLocationACB(location, previous) {
  if (location === "started" || previous === "started") return;
  if (location && plannedFrom && distanceInMeters(location, plannedFrom) < 100) return;
  plannedFrom = location;
  reactiveModel.chooseTrip(0); // the old choice belongs to trips from another start
  reactiveModel.planNextTrip();
}
reaction(myLocationACB, replanFromMyLocationACB);

// Look up the name of where I am while the You page shows it, again after moving about 100 m
function myPlaceACB() {
  const location = reactiveModel.myLocation;
  return reactiveModel.currentPath === "/you" && reactiveModel.useMyLocation && location ? roundedLocation(location) : "";
}
function lookUpMyPlaceACB(key) {
  if (key) reactiveModel.lookUpMyPlace();
}
reaction(myPlaceACB, lookUpMyPlaceACB);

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

// When dark mode is switched, set the theme on the page so the CSS can change colors
function darkModeACB() {
  return reactiveModel.darkMode;
}
function applyThemeACB(darkMode) {
  document.documentElement.dataset.theme = darkMode ? "dark" : "light";
}
reaction(darkModeACB, applyThemeACB, { fireImmediately: true });

// Copy my friend code when "Copy" is clicked
function copyAttemptACB() {
  return reactiveModel.copyAttempt;
}
function copyFriendCodeACB(attempt) {
  // an answer that comes after a new click or on another page no longer matters
  function showResult(copied) {
    if (reactiveModel.copyAttempt === attempt && reactiveModel.currentPath === "/you") reactiveModel.setFriendCodeCopied(copied);
  }
  function copiedACB() {
    showResult(true);
  }
  function copyFailedACB() {
    showResult(false);
  }

  // the clipboard is missing on pages without https
  if (!navigator.clipboard) {
    copyFailedACB();
    return;
  }
  navigator.clipboard.writeText(reactiveModel.profile.friendCode).then(copiedACB).catch(copyFailedACB);
}
reaction(copyAttemptACB, copyFriendCodeACB);

// After logging out, the next login should start on Home and not on the page the last user was on
function userACB() {
  return reactiveModel.user;
}
function userChangedACB(user) {
  if (user === null) window.location.hash = "#/";
}
reaction(userACB, userChangedACB);

// Refresh the selected journey while sharing an ETA
function refreshLiveEtaACB() {
  reactiveModel.refreshLiveEta();
}
setInterval(refreshLiveEtaACB, 60 * 1000);

function liveTripAnswerACB() {
  return [reactiveModel.liveTripPromiseState.data, reactiveModel.liveTripPromiseState.error];
}
function updateLiveEtaACB() {
  reactiveModel.updateLiveEta();
}
reaction(liveTripAnswerACB, updateLiveEtaACB);
