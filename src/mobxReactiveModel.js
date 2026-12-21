import { connectReputationToPersistence } from "./ReputationPersistence";
import { model } from "./BtbModel";
import { observable, configure, reaction } from "mobx";
import { nextMeetup, roundedLocation } from "./utilities";
import { connectLocationWatch, scheduleLocationSharing } from "./locationService";
import { connectToPersistence } from "./FirestorePersistence";
import { connectFriendsToPersistence } from "./FriendsPersistence";
import { connectMeetupsToPersistence } from "./MeetupsPersistence";
import { connectSharingPreference } from "./SharingPreferencePersistence";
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
connectSharingPreference(reactiveModel, reaction);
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
// A trip I have started goes on until I stop it or it ends.
// A string is returned since a new array would never equal the last one and replan on every tick
function tripInputsACB() {
  const next = reactiveModel.profile && nextMeetup(reactiveModel.meetups, reactiveModel.now, reactiveModel.profile.uid);
  return (next ? next.id : "") + "|" + (reactiveModel.homeStop ? reactiveModel.homeStop.id : "");
}
function planTripACB() {
  reactiveModel.chooseTrip(0); // the old choice belongs to trips from before the change
  reactiveModel.planNextTrip();
}
reaction(tripInputsACB, planTripACB);

// The started trip isn't always to the next meetup, so its end is noticed separately
function tripEndedACB() {
  return reactiveModel.hasEndedTrip();
}
function stopEndedTripACB(ended) {
  if (ended) reactiveModel.stopTrip();
}
reaction(tripEndedACB, stopEndedTripACB);

scheduleLocationSharing(reactiveModel, reaction);

connectLocationWatch(reactiveModel, reaction);

// Plan the trip again when I have moved more than 100 m from where it was planned,
// stop using my location or choose another start for the meetup.
// Never during the trip they are for, but when it ends the options have to start from where I start now
function tripStartACB() {
  return [reactiveModel.startedTripMeetupId, reactiveModel.useMyLocation, reactiveModel.myLocation, reactiveModel.tripStarts];
}
function replanFromStartACB() {
  if (reactiveModel.isOnTripTo(reactiveModel.plannedMeetupId) || !reactiveModel.hasNewTripStart()) return;
  reactiveModel.chooseTrip(0); // the old choice belongs to trips from another start
  reactiveModel.planNextTrip();
}
reaction(tripStartACB, replanFromStartACB);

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

// Same as above for the starting location
let startSearchTimer = null;
function startSearchTextACB() {
  return reactiveModel.startSearchText;
}
function searchStartsACB() {
  reactiveModel.searchStarts();
}
function startTextChangedACB() {
  clearTimeout(startSearchTimer);
  startSearchTimer = setTimeout(searchStartsACB, 400);
}
reaction(startSearchTextACB, startTextChangedACB);

// Same as above for changing the start on the route page
let routeStartTimer = null;
function routeStartTextACB() {
  return reactiveModel.routeStartText;
}
function searchRouteStartsACB() {
  reactiveModel.searchRouteStarts();
}
function routeStartTextChangedACB() {
  clearTimeout(routeStartTimer);
  routeStartTimer = setTimeout(searchRouteStartsACB, 400);
}
reaction(routeStartTextACB, routeStartTextChangedACB);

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

// Copy a friend or meetup code during the click.
function copyAttemptACB() {
  return reactiveModel.copyAttempt;
}
function copyCodeACB(attempt) {
  if (!attempt) return;

  function copiedACB() {
    reactiveModel.setCodeCopied(attempt, true);
  }
  function copyFailedACB() {
    reactiveModel.setCodeCopied(attempt, false);
  }

  // the clipboard is missing on pages without https
  if (!navigator.clipboard) {
    copyFailedACB();
    return;
  }
  navigator.clipboard.writeText(attempt.code).then(copiedACB).catch(copyFailedACB);
}
reaction(copyAttemptACB, copyCodeACB);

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
