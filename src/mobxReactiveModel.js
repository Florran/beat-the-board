import { connectReputationToPersistence } from "./ReputationPersistence";
import { model } from "./BtbModel";
import { observable, configure, reaction } from "mobx";
import { nextMeetup, roundedLocation } from "./utilities";
import { watchMyLocation } from "./locationService";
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
document.addEventListener("visibilitychange", tickACB);

// login and saving/reading the user's data in Firestore
connectToPersistence(reactiveModel, reaction);
connectFriendsToPersistence(reactiveModel, reaction);
connectMeetupsToPersistence(reactiveModel, reaction);
connectReputationToPersistence(reactiveModel, reaction);
connectSharingPreference(reactiveModel, reaction);
connectLiveLocationToPersistence(reactiveModel, reaction);
connectMeetupFeedToPersistence(reactiveModel, reaction);

// Sharing starts with the meetup, so wake up then instead of at the next tick
let startTimer = null;
function upcomingStartACB() {
  const { autoShareLocation, profile, meetups, now } = reactiveModel;
  const next = autoShareLocation && profile && nextMeetup(meetups, now, profile.uid);
  return next && next.startTime > now ? next.startTime : null;
}
function wakeACB() {
  reactiveModel.tick();
  scheduleStartACB(upcomingStartACB());
}
function scheduleStartACB(start) {
  clearTimeout(startTimer);
  if (start) startTimer = setTimeout(wakeACB, Math.min(2147483647, Math.max(0, start - Date.now()))); // the longest time a timer can wait
}
reaction(upcomingStartACB, scheduleStartACB, { fireImmediately: true });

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
reaction(myLocationWatchACB, myLocationWatchChangedACB, { fireImmediately: true });

// The timer and changes to my starting point use the same planning rules.
function tripInputsACB() {
  const { profile, meetups, now, homeStop, tripStarts, useMyLocation, myLocation } = reactiveModel;
  const next = profile && nextMeetup(meetups, now, profile.uid);
  return [next, now, homeStop, tripStarts, useMyLocation, myLocation, reactiveModel.chosenTripIndex];
}
function updateTripACB([next]) {
  if (!document.hidden) reactiveModel.updateTrip(next);
}
reaction(tripInputsACB, updateTripACB);

function tripAnswerACB() {
  const { data, error } = reactiveModel.nextTripPromiseState;
  return [data, error];
}
function receiveTripsACB() {
  reactiveModel.receiveTrips();
}
reaction(tripAnswerACB, receiveTripsACB);

function chosenTripACB() {
  const trip = reactiveModel.tripToShare();
  return document.hidden ? null : trip;
}
function shareTripACB(trip) {
  if (trip) reactiveModel.shareTripProgress(trip);
}
reaction(chosenTripACB, shareTripACB);

// Look up the name of where I am while the You page shows it, again after moving about 100 m
function myPlaceACB() {
  const location = reactiveModel.myLocation;
  return !document.hidden && reactiveModel.currentPath === "/you" && reactiveModel.useMyLocation && location ? roundedLocation(location) : "";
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
