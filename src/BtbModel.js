import {
  journeyKey, tripWithArrival, canShareProgress, canStartTrip, isTooEarlyForTrip, tripOpensAt,
  canCheckIn, canUndoCheckIn, canFinish, canCancel, canLeave, isOver, meetupPhase, hasArrived, currentProgress, excusableDelay,
} from "./LiveMeetupModel";
import { STALE_AFTER } from "./LiveArrivalsModel";
import { resolvePromise } from "./resolvePromise";
import { cancelTripSearch, requestTrips, searchTrips, searchPlaces } from "./slService";
import { tripDeparted, canCatch, lastDeparture, tripProgress, nextMeetup, distanceInMeters, meetupStartTime, isValidMeetupDraft, toDateInput, makeJoinCode } from "./utilities";
import { cleanFeedText, canPostInFeed, FEED_MAX } from "./MeetupFeedModel";
import { canVoteLate, reputationResult } from "./ReputationModel";

const MINUTE = 60 * 1000;
const EARLY_REFRESH = 5 * MINUTE;
const NEAR_DEPARTURE = 15 * MINUTE;

// An empty "New meetup" form
function emptyMeetupDraft() {
  const now = new Date();
  const time = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  return {
    title: "", place: "", date: toDateInput(now.getTime()), time: time, timeChosen: false, invited: [],
    coord: null, // set by choosing a place from the search or by tapping the map
    coordFromSearch: false, // true while coord belongs to the chosen search hit
    showProblems: false, // true after trying to create the meetup too early
    problemsOpen: false, // the popup about it, which can be closed while the fields stay marked
    graceMinutes: 0,
    slExcuse: true,
    repOn: true, // false for casual meetups that don't change anyone's reputation
  };
}

// Firestore can't save undefined, and some SL hits have no coordinate
function savedPlace(place) {
  return place.coord ? { id: place.id, name: place.name, coord: place.coord } : { id: place.id, name: place.name };
}

// "No places found" or an error belongs to the old text, so it goes away when the text changes. Hits stay until the new ones arrive
function dropEmptySearch(promiseState) {
  if (!promiseState.data?.length) resolvePromise(null, promiseState);
}

// What went wrong with Firestore, kept apart so that one error doesn't hide another
function emptySyncErrors() {
  return { meetups: null, meetupsListener: null, positions: null, sharingPreference: null, positionsListener: null, reputation: null, feedListener: null, friendsListener: null };
}

export const model = {
  user: undefined, // undefined until Firebase knows if someone is logged in, null == signed out
  ready: false, // for persistence and remote updates etc
  authError: null, // error from login or from reading the user's data
  signInAttempt: 0, // goes up on every sign in click, the persistence then opens the popup
  signingOut: false, // the persistence signs the user out when this turns true
  signOutError: null,

  profile: null, // sub object like: {username, friendCode, ...}
  friends: [],
  friendsLoaded: false,
  friendRequests: [],
  foundUsers: [], // profiles from the latest friend search, filled in by the persistence
  sentRequests: [],
  friendSearchText: "",
  friendSearching: false, // true from typing until the search for that text is done
  friendSearchFailed: false,
  addFriendMessage: null,
  copyAttempt: null, // the friend or meetup code and the clipboard result
  friendToRemove: null,
  currentFriendUid: null,
  friendToBlock: null,
  blockedUsers: [],
  openSections: [],
  friendSort: "recent",
  friendFilterText: "",
  meetups: [],
  meetupsLoaded: false,
  historyReady: false,
  openChatIds: [], // meetups where the server knows that I may chat, a new one is missing until it is saved
  friendReputations: {},
  currentMeetupId: null,
  meetupToExit: null, // the meetup I am asked to confirm cancelling or leaving
  meetupToFinish: null, // the meetup I am asked to confirm finishing
  leftMeetupId: null, // the meetup I last left or said no to, Home tells how to join it again
  unsentMeetupIds: [], // meetups with changes that Firestore has not got yet, e.g. when offline
  joinCodeText: "",
  joinCode: null, // the code the persistence should join, null when not joining
  joinMessage: null,

  tripOptions: null, // keep the route visible while SL refreshes it
  liveEtaError: null,
  syncErrors: emptySyncErrors(),
  plannedMeetupId: null, // the meetup the SL trips were planned for
  lastTripSearch: 0,
  replan: null, // {meetupId, at, from}, when I replanned and the departure of a delayed trip I could still catch. Kept on refresh and reload
  plannedStart: null, // where the SL trips were planned from, see tripStart
  tripDelay: null, // {meetupId, minutes}, my latest SL delay, also kept if Firestore could not save it
  delayFloor: null, // minutes already earned on a departed journey before replanning
  manualLegIndex: null,
  chosenTripIndex: 0, // which of the SL options the user picked on the route page
  savedTrip: null, // the trip from before a reload, until it is used, see tripToKeep
  autoShareLocation: false,
  sharingChanged: false, // true when I turned on sharing before it started 2 hours ahead, so I must choose again
  stoppedLocationIds: [],
  removingPosition: false, // true while my last shared position is being deleted
  // What the user has typed in the "New meetup" form so far
  newMeetup: emptyMeetupDraft(),
  now: Date.now(), // This is so mobX can know when to re-render because some of our ui is based on what the time is

  homeStop: null, // {id, name, coord} of the SL stop routes start from, private to the user
  homeStopSearchText: "",
  homeStopSearchPromiseState: {},
  tripStarts: {}, // private starting points by meetup id
  defaultStart: "home", // "home", "gps" or a saved place
  myLocation: null,
  locationFix: null, // local accuracy and time for route matching
  myLocationError: null, // set when the browser can't or won't share the location
  myLocationAttempt: 0, // goes up on "Try again", which starts the GPS again
  meetupLive: [], // {uid, coord, eta, updatedAt} for everyone sharing where they are with the open meetup

  currentPath: "/",
  upcomingExpanded: false, // whether Home shows all upcoming meetups or only the first few
  pastExpanded: false, // the same for past meetups
  darkMode: false,
  nextTripPromiseState: {},
  routePreview: null,
  placeSearchText: "", // what the user typed in the place field, empty when there is nothing to search for
  placeSearchPromiseState: {},
  routeStartMeetupId: null, // the meetup I am changing the start for on the route page, null when not changing it
  routeStartText: "",
  routeStartPromiseState: {},
  meetupFeed: [], // the chat of the open meetup, from Firestore
  meetupFeedLoaded: false,
  feedText: "",
  feedPostRequest: null, // a new { id, meetupId, uid, text } for every message the persistence should post
  feedPostCount: 0, // gives every request its own id
  failedFeedPosts: [], // the requests Firestore refused, until they are sent again or removed

  tick() {
    this.now = Date.now();
  },

  toggleDarkMode() {
    this.darkMode = !this.darkMode;
  },

  setUser(user) {
    this.user = user;
  },

  setReady(ready) {
    this.ready = ready;
  },

  setAuthError(error) {
    this.authError = error;
  },

  signIn() {
    this.authError = null;
    this.signInAttempt = this.signInAttempt + 1;
  },

  signOut() {
    this.signingOut = true;
    this.signOutError = null;
  },

  setSignOutError(error) {
    this.signingOut = false;
    this.signOutError = error;
  },

  // clears everything that belongs to the logged in user
  resetUserData() {
    this.signingOut = false;
    this.signOutError = null;
    this.autoShareLocation = false;
    this.sharingChanged = false;
    this.stoppedLocationIds = [];
    this.savedTrip = null;
    this.tripOptions = null;
    this.liveEtaError = null;
    this.syncErrors = emptySyncErrors();
    this.removingPosition = false;
    this.profile = null;
    this.friends = [];
    this.friendsLoaded = false;
    this.foundUsers = [];
    this.friendRequests = [];
    this.sentRequests = [];
    this.friendSearchText = "";
    this.friendSearching = false;
    this.friendSearchFailed = false;
    this.addFriendMessage = null;
    this.copyAttempt = null;
    this.friendToRemove = null;
    this.currentFriendUid = null;
    this.friendToBlock = null;
    this.blockedUsers = [];
    this.openSections = [];
    this.friendSort = "recent";
    this.friendFilterText = "";
    this.meetups = [];
    this.meetupsLoaded = false;
    this.historyReady = false;
    this.openChatIds = [];
    this.friendReputations = {};
    this.currentMeetupId = null;
    this.meetupToExit = null;
    this.meetupToFinish = null;
    this.leftMeetupId = null;
    this.unsentMeetupIds = [];
    this.joinCodeText = "";
    this.joinCode = null;
    this.joinMessage = null;
    this.routePreview?.controller.abort();
    this.routePreview = null;
    this.plannedMeetupId = null;
    this.plannedStart = null;
    this.lastTripSearch = 0;
    this.replan = null;
    this.tripDelay = null;
    this.delayFloor = null;
    this.manualLegIndex = null;
    this.chosenTripIndex = 0;
    this.newMeetup = emptyMeetupDraft();
    this.placeSearchText = "";
    this.tripStarts = {};
    this.editRouteStart(null);
    this.upcomingExpanded = false;
    this.pastExpanded = false;
    this.homeStopSearchText = "";
    this.homeStop = null;
    this.defaultStart = "home";
    this.setMyLocation(null);
    this.meetupLive = [];
    cancelTripSearch();
    resolvePromise(null, this.nextTripPromiseState);
    resolvePromise(null, this.placeSearchPromiseState);
    resolvePromise(null, this.homeStopSearchPromiseState);
    this.meetupFeed = [];
    this.meetupFeedLoaded = false;
    this.feedText = "";
    this.feedPostRequest = null;
    this.failedFeedPosts = [];
  },

  toggleUpcomingExpanded() {
    this.upcomingExpanded = !this.upcomingExpanded;
  },

  togglePastExpanded() {
    this.pastExpanded = !this.pastExpanded;
  },

  setCurrentPath(path) {
    if (path !== this.currentPath) {
      this.editRouteStart(null);
      if (this.joinMessage?.type === "success") this.joinMessage = null; // the form is on every page on desktop
    }
    this.currentPath = path;
    this.meetupToFinish = null;
    this.copyAttempt = null;
  },

  setCurrentMeetupId(id) {
    if (id !== this.currentMeetupId) {
      this.copyAttempt = null;
      this.feedText = "";
    }
    this.currentMeetupId = id;
    this.meetupToExit = null;
    this.meetupToFinish = null;
  },

  setNewMeetupTitle(title) {
    this.newMeetup = { ...this.newMeetup, title: title };
  },

  // A changed text no longer matches the chosen search hit, but a position tapped on the map can get any name
  setNewMeetupPlace(place) {
    const { coord, coordFromSearch } = this.newMeetup;
    this.newMeetup = { ...this.newMeetup, place: place, coord: coordFromSearch ? null : coord, coordFromSearch: false };
    this.placeSearchText = place;
    dropEmptySearch(this.placeSearchPromiseState);
  },

  // Choosing a search hit fills in its name, which should not start a new search
  chooseNewMeetupPlace(place) {
    this.newMeetup = { ...this.newMeetup, place: place.name, coord: place.coord, coordFromSearch: true };
    this.placeSearchText = "";
    resolvePromise(null, this.placeSearchPromiseState);
  },

  setNewMeetupCoord(coord) {
    this.newMeetup = { ...this.newMeetup, coord: coord, coordFromSearch: false };
  },

  searchPlaces() {
    const text = this.placeSearchText.trim();
    if (text.length < 2) {
      resolvePromise(null, this.placeSearchPromiseState);
      return;
    }

    resolvePromise(searchPlaces(text), this.placeSearchPromiseState);
  },

  // Opens the search for another start of the route to a meetup, null closes it
  editRouteStart(meetupId) {
    this.routeStartMeetupId = meetupId;
    this.routeStartText = "";
    resolvePromise(null, this.routeStartPromiseState);
  },

  setRouteStartText(text) {
    this.routeStartText = text;
    dropEmptySearch(this.routeStartPromiseState);
  },

  searchRouteStarts() {
    const text = this.routeStartText.trim();
    resolvePromise(text.length < 2 ? null : searchPlaces(text), this.routeStartPromiseState);
  },

  chooseRouteStart(start, remember) {
    const id = this.routeStartMeetupId;
    if (!id) return;
    const choice = start && typeof start === "object" ? savedPlace(start) : start;
    if (remember && id !== this.plannedMeetupId) this.keepCurrentStart();
    const starts = this.neededTripStarts();
    if (remember) this.defaultStart = choice;
    if (remember || !choice) delete starts[id];
    else starts[id] = choice;
    this.tripStarts = starts;
    this.editRouteStart(null);
    this.replanTrip(id);
  },

  // Changing my usual start must not replace a trip I am already on
  keepCurrentStart() {
    const id = this.plannedMeetupId;
    const start = this.routeStart();
    if (start && tripDeparted(this.chosenTrip(), Date.now())) this.tripStarts = { ...this.tripStarts, [id]: start };
  },

  replanTrip(id = this.plannedMeetupId) {
    if (id !== this.plannedMeetupId) {
      if (this.routeStart(id) === "gps" && this.myLocationError) this.retryMyLocation();
      this.updateRoutePreview(true);
      return;
    }
    const meetup = this.findMeetup(this.plannedMeetupId);
    if (!meetup || !canShareProgress(meetup, this.profile.uid, this.now)) return;
    const changed = this.plannedStart?.id !== this.tripStart()?.id;
    const now = Date.now();
    const trip = this.chosenTrip();
    if (this.routeStart() === "gps" && this.myLocationError) this.retryMyLocation();
    // only the refresh failed, so keep the trip while SL is asked again
    if (trip && this.nextTripPromiseState.error && !changed && !tripDeparted(trip, now)) {
      this.searchNextTrip(meetup);
      return;
    }
    // the same after a reload, when the trip is not found at SL again yet
    if (!trip && this.savedTrip && !changed) {
      this.planNextTrip(meetup, this.replan);
      return;
    }
    const late = tripDeparted(trip, now) || this.replan || now >= meetup.startTime;
    function isDelayedCB(option) {
      return Date.parse(option.legs[0].from.plannedTime) < now && lastDeparture(option) > now;
    }
    function plannedCB(option) {
      return Date.parse(option.legs[0].from.plannedTime);
    }
    // SL searches by timetable, so a delayed trip I can still catch is only found from its planned departure
    const delayed = (this.tripOptions || []).filter(isDelayedCB).map(plannedCB);
    // without a trip the last search failed, so try the same departure again
    const from = changed ? now : Math.min(now, ...(trip ? delayed : [this.replan?.from ?? now]));
    // A retry invalidates the old ETA, but is not evidence that an SL delay ended.
    this.clearTripProgress(meetup, !changed);
    this.savedTrip = null;
    this.planNextTrip(meetup, late ? { meetupId: meetup.id, at: now, from } : null);
  },

  setTripStarts(starts, defaultStart = "home") {
    this.tripStarts = starts;
    this.defaultStart = defaultStart;
  },

  routeStart(meetupId = this.plannedMeetupId) {
    const choice = this.tripStarts[meetupId] || this.defaultStart;
    return choice === "home" ? this.homeStop : choice;
  },

  // used when reading from Firestore
  setHomeStop(stop) {
    this.homeStop = stop;
  },

  setHomeStopSearchText(text) {
    this.homeStopSearchText = text;
    dropEmptySearch(this.homeStopSearchPromiseState);
  },

  searchHomeStops() {
    const text = this.homeStopSearchText.trim();
    if (text.length < 2) {
      resolvePromise(null, this.homeStopSearchPromiseState);
      return;
    }

    resolvePromise(searchPlaces(text, true), this.homeStopSearchPromiseState);
  },

  setMyLocation(location, accuracy, timestamp) {
    this.locationFix = location ? { coord: location, accuracy, timestamp } : null;
    this.myLocation = location;
    this.myLocationError = null;
  },

  setMyLocationError(error) {
    this.setMyLocation(null);
    this.myLocationError = error;
  },

  nextSharingStart() {
    if (!this.autoShareLocation || !this.profile) return null;
    const next = this.nextMeetup();
    return next && tripOpensAt(next) > this.now ? tripOpensAt(next) : null;
  },

  needsMyLocation() {
    if (this.sharingMeetupId()) return true;
    const open = this.openRouteMeetup();
    if (open?.coord && this.routeStart(open.id) === "gps" && !hasArrived(open, this.profile.uid)) return true;
    const meetup = this.findMeetup(this.plannedMeetupId);
    if (!this.profile || !meetup?.coord || this.routeStart() !== "gps" || this.signingOut) return false;
    const viewing = this.currentPath === "/route";
    return canShareProgress(meetup, this.profile.uid, this.now) &&
      (viewing || canStartTrip(meetup, this.profile.uid, this.now));
  },

  retryMyLocation() {
    this.myLocationError = null;
    this.myLocationAttempt = this.myLocationAttempt + 1;
  },

  tripStart(meetupId) {
    const start = this.routeStart(meetupId);
    if (start === "gps") return this.myLocation ? { coord: this.myLocation } : null;
    return start ? { id: start.id } : null;
  },

  // True when the trips must be planned again, moving less than 100 m doesn't count
  hasNewTripStart(meetup, elapsed) {
    const start = this.tripStart();
    const planned = this.plannedStart;
    // Once underway, GPS updates track progress instead of restarting the trip.
    // Before the first fix after a reload there is nothing to compare with
    if (planned?.coord && this.routeStart() === "gps" && (!start || this.tripDeparted())) return false;
    if (!start || !planned) return start !== planned;
    if (start.coord && planned.coord) {
      if (elapsed < MINUTE || isTooEarlyForTrip(meetup, this.now)) return false;
      return distanceInMeters(start.coord, planned.coord) >= 100;
    }
    return start.id !== planned.id;
  },

  // where I start on the way to a meetup, for showing on the map
  startCoord(meetupId = this.plannedMeetupId) {
    const start = this.routeStart(meetupId);
    if (start === "gps") {
      if (meetupId === this.plannedMeetupId) return this.plannedStart?.coord;
      return this.routePreview?.id === meetupId ? this.routePreview.origin : null;
    }
    return start?.coord || null;
  },

  chooseHomeStop(place) {
    this.keepCurrentStart();
    this.homeStop = savedPlace(place);
    this.homeStopSearchText = "";
    resolvePromise(null, this.homeStopSearchPromiseState);
  },

  setNewMeetupDate(date) {
    this.tick();
    this.newMeetup = { ...this.newMeetup, date: date };
  },

  // Moves the draft's date to today if it is in the past (e.g. the tab stayed open past midnight)
  refreshNewMeetupDate() {
    this.tick();
    const today = toDateInput(this.now);
    if (this.newMeetup.date < today) this.setNewMeetupDate(today);
    if (!this.newMeetup.timeChosen) {
      this.newMeetup = { ...this.newMeetup, time: emptyMeetupDraft().time };
    }
  },

  setNewMeetupTime(time) {
    this.tick();
    this.newMeetup = { ...this.newMeetup, time: time, timeChosen: true };
  },

  setNewMeetupGraceMinutes(value) {
    this.newMeetup = { ...this.newMeetup, graceMinutes: value === "" ? "" : Number(value) };
  },

  setNewMeetupSlExcuse(enabled) {
    this.newMeetup = { ...this.newMeetup, slExcuse: enabled };
  },

  setNewMeetupRepOn(repOn) {
    this.newMeetup = { ...this.newMeetup, repOn: repOn };
  },

  // Adds the friend to the invite list, or removes them if already there
  toggleNewMeetupInvite(uid) {
    function isOtherCB(other) {
      return other !== uid;
    }

    const invited = this.newMeetup.invited;
    if (invited.includes(uid)) {
      this.newMeetup = { ...this.newMeetup, invited: invited.filter(isOtherCB) };
    } else {
      this.newMeetup = { ...this.newMeetup, invited: [...invited, uid] };
    }
  },

  resetNewMeetup() {
    this.newMeetup = emptyMeetupDraft();
    this.placeSearchText = "";
  },

  closeMeetupProblems() {
    this.newMeetup = { ...this.newMeetup, problemsOpen: false };
  },

  // Creates a meetup from the draft, adds it to meetups and clears the draft.
  // Returns false and shows what is missing if the draft isn't ready
  createMeetup() {
    this.tick(); // the start time may have passed while the form was open
    const draft = this.newMeetup;
    if (!isValidMeetupDraft(draft, this.now)) {
      this.newMeetup = { ...draft, showProblems: true, problemsOpen: true };
      return false;
    }

    const me = this.profile.uid;

    function isInvitedCB(friend) {
      return draft.invited.includes(friend.uid);
    }
    function uidCB(friend) {
      return friend.uid;
    }
    function addNameCB(names, friend) {
      return { ...names, [friend.uid]: friend.username };
    }

    const invited = this.friends.filter(isInvitedCB); // without friends removed while the form was open
    const meetup = {
      id: makeJoinCode(), // also the code others use to join
      icon: "calendar-days",
      title: draft.title.trim(),
      place: draft.place.trim(),
      coord: draft.coord, // without a coordinate no trip can be planned for the meetup
      startTime: meetupStartTime(draft.date, draft.time),
      host: me,
      liveEnabled: true,
      progress: {},
      members: [me, ...invited.map(uidCB)], // everyone who can see the meetup
      names: invited.reduce(addNameCB, { [me]: this.profile.username }), // so names can be shown without reading profiles
      answers: { [me]: "join" }, // no answer yet means invited
      reports: [],
      delays: {}, // used by the SL delay feature
      repOn: draft.repOn,
      graceMinutes: draft.graceMinutes,
      slExcuse: draft.slExcuse,
    };

    this.meetups = [...this.meetups, meetup];
    this.resetNewMeetup();
    return true;
  },

  // Without the starting locations of meetups that are over. A meetup that isn't read yet keeps its own
  neededTripStarts() {
    const isNeededCB = ([meetupId]) => {
      const meetup = this.findMeetup(meetupId);
      return !meetup || !isOver(meetup, this.now);
    };
    return Object.fromEntries(Object.entries(this.tripStarts).filter(isNeededCB));
  },

  setProfile(profile) {
    this.profile = profile;
  },

  setPersistedMeetups(meetups, loaded) {
    this.meetupsLoaded = loaded;
    // Pending writes after the first load should not hide the card.
    if (loaded) this.historyReady = true;
    this.meetups = meetups;
  },

  setOpenChatIds(ids) {
    this.openChatIds = ids;
  },

  isChatOpen(meetupId) {
    return this.openChatIds.includes(meetupId);
  },

  setFriendReputation(uid, rep) {
    this.friendReputations = { ...this.friendReputations, [uid]: rep };
    function updateCB(user) {
      return user.uid === uid ? { ...user, rep } : user;
    }
    this.friends = this.friends.map(updateCB);
    this.friendRequests = this.friendRequests.map(updateCB);
  },

  // replaces the meetup with a changed copy instead of changing it
  updateMeetup(meetupId, changes) {
    function replaceMeetupCB(meetup) {
      return meetup.id === meetupId ? { ...meetup, ...changes } : meetup;
    }
    this.meetups = this.meetups.map(replaceMeetupCB);
  },

  findMeetup(meetupId) {
    function isMeetupCB(meetup) {
      return meetup.id === meetupId;
    }
    return this.meetups.find(isMeetupCB);
  },

  setJoinCodeText(text) {
    this.joinCodeText = text;
    this.joinMessage = null;
  },

  joinMeetup() {
    const letters = this.joinCodeText.toUpperCase().replace(/[^A-Z0-9]/g, ""); // so K7Q2MX works like K7Q-2MX
    if (!letters) {
      this.joinMessage = { type: "error", text: "Type a join code" };
      return;
    }
    const code = letters.slice(0, 3) + "-" + letters.slice(3);
    const meetup = this.findMeetup(code);
    if (meetup?.cancelledAt) {
      this.joinMessage = { type: "error", text: "That meetup is cancelled" };
      return;
    }
    // someone who was invited or has left can still join
    if (meetup?.answers[this.profile.uid] === "join") {
      this.joinMessage = { type: "error", text: "You are already in that meetup" };
      return;
    }
    this.joinCode = code;
  },

  // called by the persistence when the join is done or failed
  finishJoin(message) {
    this.joinCode = null;
    this.joinMessage = message;
    if (message.type === "success") this.joinCodeText = "";
  },

  answerInvite(meetupId, answer) {
    this.tick(); // the rules in Firestore use the exact time, now can be 30 seconds old
    const meetup = this.findMeetup(meetupId);
    if (!meetup || isOver(meetup, this.now) || meetup.startTime <= this.now) return;
    this.updateMeetup(meetupId, { answers: { ...meetup.answers, [this.profile.uid]: answer } });
    if (answer !== "cant") return;
    this.joinMessage = null;
    this.leftMeetupId = meetupId;
  },

  requestExcuse(meetupId, text) {
    const reason = text.trim();
    const me = this.profile.uid;
    const meetup = this.findMeetup(meetupId);
    this.tick();
    if (!meetup || !reason || reason.length > 300) return;
    const result = reputationResult(meetup, this.now, me);
    if (!result?.canRequest) return;
    this.updateMeetup(meetupId, {
      excuseRequests: { ...meetup.excuseRequests, [me]: { reason, votes: {} } },
    });
  },

  voteOnExcuse(meetupId, uid, approve) {
    const me = this.profile.uid;
    const meetup = this.findMeetup(meetupId);
    this.tick();
    if (uid === me || meetup?.answers[me] !== "join" || typeof approve !== "boolean") return;
    const result = reputationResult(meetup, this.now, uid);
    if (!result?.voting || me in result.request.votes) return;
    const votes = { ...result.request.votes, [me]: approve };
    this.updateMeetup(meetupId, {
      excuseRequests: { ...meetup.excuseRequests, [uid]: { ...result.request, votes } },
    });
  },

  // Votes that someone who checked in was not there in time, or takes the vote back
  toggleLateVote(meetupId, uid) {
    const me = this.profile.uid;
    const meetup = this.findMeetup(meetupId);
    this.tick();
    if (!meetup || !canVoteLate(meetup, this.now, me, uid)) return;
    const { arrivedAt } = meetup.progress[uid];
    const mine = { ...meetup.lateVotes?.[me] };
    if (mine[uid] === arrivedAt) delete mine[uid];
    else mine[uid] = arrivedAt;
    this.updateMeetup(meetupId, { lateVotes: { ...meetup.lateVotes, [me]: mine } });
  },

  // The host invites someone who said no again, so the invite shows up for them again
  inviteAgain(meetupId, uid) {
    this.tick(); // the rules in Firestore use the exact time, now can be 30 seconds old
    const meetup = this.findMeetup(meetupId);
    if (!meetup || meetup.host !== this.profile.uid || meetup.answers[uid] !== "cant") return;
    if (isOver(meetup, this.now) || meetup.startTime <= this.now) return;
    const answers = { ...meetup.answers };
    delete answers[uid]; // no answer means invited
    this.updateMeetup(meetupId, { answers });
  },

  reportLate(meetupId, uid) {
    const meetup = this.findMeetup(meetupId);
    const me = this.profile.uid;

    function isSameReportCB(report) {
      return report.from === me && report.about === uid;
    }

    // Don't add the same report twice (e.g. if the button is clicked again)
    if (meetup.reports.find(isSameReportCB)) return;

    this.updateMeetup(meetupId, { reports: [...meetup.reports, { from: me, about: uid }] });
  },

  openRouteMeetup() {
    if (!this.profile || this.signingOut || !["/meetup", "/meetup/route"].includes(this.currentPath)) return null;
    const meetup = this.findMeetup(this.currentMeetupId);
    return meetup?.answers[this.profile.uid] === "join" && !isOver(meetup, this.now) ? meetup : null;
  },

  // Browsing another meetup must not replace the journey used for live ETA and check-in.
  updateRoutePreview(retry = false) {
    const meetup = this.openRouteMeetup();
    const old = this.routePreview;
    const from = meetup && this.tripStart(meetup.id);
    if (!meetup?.coord || !from || meetup.id === this.plannedMeetupId || hasArrived(meetup, this.profile.uid)) {
      old?.controller.abort();
      this.routePreview = null;
      return;
    }
    const key = JSON.stringify([meetup.id, meetup.coord, meetup.startTime, from.id]);
    const sameStart = !from.coord || (old?.origin && distanceInMeters(from.coord, old.origin) < 100);
    if (!retry && old?.key === key && sameStart) return;

    const now = Date.now();
    const departed = old?.id === meetup.id && tripDeparted(this.routeFor(meetup.id).trip, now);
    const departures = departed || now >= meetup.startTime ? [now] : [];
    old?.controller.abort();
    const controller = new AbortController();
    this.routePreview = { id: meetup.id, key, origin: from.coord, controller, state: {}, index: 0, manualLegIndex: null };
    const search = requestTrips(from, meetup.coord, meetup.startTime, departures, controller.signal);
    resolvePromise(search, this.routePreview.state);
  },

  routeFor(id) {
    if (id === this.plannedMeetupId) {
      return { state: this.nextTripPromiseState, trips: this.tripOptions, trip: this.chosenTrip() };
    }
    const preview = this.routePreview;
    if (preview?.id !== id) return { state: {} };
    const trips = preview.state.data;
    return { state: preview.state, trips, trip: trips?.[preview.index] };
  },

  // Plan again when the meetup or starting point changes. Once under way, keep the same journey.
  updateTrip(next) {
    if (this.signingOut) return;
    if ((next?.id ?? null) !== this.plannedMeetupId) return this.planNextTrip(next, this.replan);
    if (!next || hasArrived(next, this.profile.uid)) return;

    const elapsed = Date.now() - this.lastTripSearch;
    if (this.hasNewTripStart(next, elapsed)) {
      // GPS fixes can move or disappear without changing the chosen origin.
      if (this.plannedStart?.id !== this.tripStart()?.id) this.clearTripProgress(next);
      // the old search time doesn't fit the new start
      const now = Date.now();
      return this.planNextTrip(next, this.replan && { meetupId: next.id, at: now, from: now });
    }
    if (!canStartTrip(next, this.profile.uid, this.now)) return;

    const trip = this.chosenTrip();
    const early = Date.parse(trip?.departure) - this.now > NEAR_DEPARTURE;
    const waitingForEstimate = !currentProgress(next, this.profile.uid) || trip?.updatedAt < this.lastTripSearch;
    const interval = early && !waitingForEstimate ? EARLY_REFRESH : MINUTE;
    if (elapsed >= interval) this.searchNextTrip(next);
  },

  planNextTrip(next, replan) {
    if (this.delayFloor && this.delayFloor.meetupId !== next?.id) this.delayFloor = null;
    this.replan = replan && replan.meetupId === next?.id ? replan : null;
    cancelTripSearch();
    this.plannedMeetupId = next?.id ?? null;
    this.plannedStart = this.tripStart();
    this.manualLegIndex = null;
    this.chosenTripIndex = 0;
    this.tripOptions = null;
    this.liveEtaError = null;
    resolvePromise(null, this.nextTripPromiseState);
    this.continueSavedTrip();
    if (next && !hasArrived(next, this.profile.uid)) this.searchNextTrip(next);
  },

  // The trip a reload should continue, with what is needed to find it at SL again
  tripToKeep() {
    if (!this.chosenTrip()) {
      const meetup = this.findMeetup(this.savedTrip?.meetupId);
      return this.historyReady && (!meetup || isOver(meetup, this.now)) ? null : this.savedTrip;
    }
    return {
      meetupId: this.plannedMeetupId, start: this.plannedStart, replan: this.replan,
      trips: this.tripOptions, index: this.chosenTripIndex,
    };
  },

  // Read after my data from Firestore, so a later replan on another device goes first
  setSavedTrip(saved) {
    const replanned = saved && this.replan?.meetupId === saved.meetupId && this.replan.at > saved.trips[saved.index].updatedAt;
    this.savedTrip = replanned ? null : saved;
  },

  // After a reload, a trip that has left goes on as before. One that hasn't is looked up again, see receiveTrips
  continueSavedTrip() {
    const saved = this.savedTrip;
    if (!saved) return;
    if (saved.meetupId !== this.plannedMeetupId) {
      if (this.historyReady) this.savedTrip = null;
      return;
    }
    const sameStart = this.routeStart() === "gps" ? !!saved.start.coord : !!saved.start.id && saved.start.id === this.plannedStart?.id;
    if (!sameStart) {
      this.savedTrip = null;
      return;
    }
    if (!tripDeparted(saved.trips[saved.index], Date.now())) return;
    this.plannedStart = saved.start;
    this.replan = saved.replan;
    this.tripOptions = saved.trips;
    this.chosenTripIndex = saved.index;
    this.savedTrip = null;
  },

  searchNextTrip(meetup) {
    const { promise, data, error } = this.nextTripPromiseState;
    if (!meetup.coord || !this.plannedStart || (promise && !data && !error)) return;
    this.lastTripSearch = Date.now();
    const departures = this.replan ? [...new Set([this.replan.at, this.replan.from])] : [];
    const search = searchTrips(this.plannedStart, meetup.coord, meetup.startTime, departures);
    resolvePromise(search, this.nextTripPromiseState);
  },

  // SL can return different options on refresh. Only update the journey I picked.
  receiveTrips() {
    const { data, error } = this.nextTripPromiseState;
    if (!data && !error) return;
    if (!this.chosenTrip()) this.continueSavedTrip(); // it can have left while SL was answering
    const chosen = this.chosenTrip();
    if (!chosen) {
      const { replan, savedTrip } = this;
      const now = Date.now();
      const meetup = this.findMeetup(this.plannedMeetupId);
      if (!data || !meetup) {
        this.tripOptions = data;
        return;
      }
      const shared = currentProgress(meetup, this.profile.uid);
      const savedKey = savedTrip && journeyKey(savedTrip.trips[savedTrip.index]);
      function isSavedCB(trip) {
        return journeyKey(trip) === savedKey;
      }
      // Another device doesn't have the saved trip, but the ETA I share tells which one it is
      function isSharedCB(trip) {
        const moved = Date.parse(trip.arrival) - shared?.eta;
        const movedInTimetable = moved - (trip.delay - shared?.delay) * MINUTE;
        return Math.abs(moved) < MINUTE || Math.abs(movedInTimetable) < MINUTE;
      }
      function canTakeCB(trip) {
        return canCatch(trip, replan ? replan.at : now) || isSavedCB(trip) || isSharedCB(trip);
      }
      const options = data.filter(canTakeCB);
      // When the meetup starts sooner than the trip takes, SL only finds trips that have left, so look for the next ones.
      // With a shared ETA I can be on a trip that wasn't found, so then I have to ask for it
      if (!replan && !shared && data.length > 0 && options.length === 0) {
        this.planNextTrip(meetup, { meetupId: meetup.id, at: now, from: now });
        return;
      }
      const chosenBefore = options.find(isSavedCB) || options.find(isSharedCB);
      this.tripOptions = options;
      this.chosenTripIndex = Math.max(0, options.indexOf(chosenBefore));
      this.savedTrip = null;
      return;
    }

    function sameJourneyCB(trip) {
      return journeyKey(trip) === journeyKey(chosen);
    }
    const match = data?.find(sameJourneyCB);
    if (!match) {
      this.liveEtaError = "Could not refresh your selected journey. Your last ETA may be out of date.";
      return;
    }
    this.liveEtaError = null;
    this.tripOptions[this.chosenTripIndex] = tripWithArrival(match, chosen);
  },

  // The planned arrival is shared right away. Closer to the meetup only a recent answer from SL counts
  tripToShare() {
    const meetup = this.findMeetup(this.plannedMeetupId);
    const uid = this.profile?.uid;
    if (!meetup || this.signingOut || meetup.answers[uid] !== "join") return null;
    if (!canShareProgress(meetup, uid, this.now)) return null;
    const trip = this.chosenTrip();
    if (trip && isTooEarlyForTrip(meetup, this.now)) return trip;
    if (!trip || trip.updatedAt < this.lastTripSearch || this.now - trip.updatedAt >= MINUTE) return null;
    // After a reload or GPS replan, a timetable alone cannot cancel a recorded delay, unless it is locked in anyway.
    if (!trip.hasEstimate && this.delayFor(meetup) > this.delayFloorFor(meetup)) return null;
    return trip;
  },

  nextMeetup() {
    return this.profile ? nextMeetup(this.meetups, this.now, this.profile.uid, this.replan) : undefined;
  },

  setReplan(replan) {
    this.replan = replan;
  },

  setDelayFloor(floor) {
    this.delayFloor = floor;
  },

  delayFloorFor(meetup) {
    return this.delayFloor?.meetupId === meetup.id ? excusableDelay(this.delayFloor.minutes) : 0;
  },

  // The delay to remember after a reload. Once the trip has departed, a new trip from SL can't take it back
  delayToKeep() {
    const isPlanned = this.tripDelay && this.tripDelay.meetupId === this.plannedMeetupId;
    return isPlanned && this.tripDelay.minutes > 0 && this.tripDeparted() ? this.tripDelay : this.delayFloor;
  },

  delayFor(meetup) {
    if (this.tripDelay?.meetupId === meetup.id) return this.tripDelay.minutes;
    return Math.max(this.delayFloorFor(meetup), meetup.delays[this.profile.uid] || 0);
  },

  clearTripProgress(meetup, keepDelay = false) {
    if (!meetup) return;
    const uid = this.profile.uid;
    if (meetup.answers[uid] !== "join" || !canShareProgress(meetup, uid, this.now)) return;
    // Lock in the delay only when leaving a departed journey, not on ordinary SL refreshes.
    const minutes = this.delayFor(meetup);
    if (tripDeparted(this.chosenTrip(), Date.now()) && minutes > this.delayFloorFor(meetup)) {
      this.delayFloor = { meetupId: meetup.id, minutes };
    }
    if (this.delayFloorFor(meetup) > 0) keepDelay = true;
    if (!keepDelay && this.tripDelay?.meetupId === meetup.id) this.tripDelay = null;
    if (!meetup.progress?.[uid] && (keepDelay || !meetup.delays[uid])) return;
    const progress = { ...meetup.progress };
    delete progress[uid];
    const delays = keepDelay ? meetup.delays : { ...meetup.delays, [uid]: 0 };
    this.updateMeetup(meetup.id, { progress, delays });
  },

  shareTripProgress(trip) {
    const meetup = this.findMeetup(this.plannedMeetupId);
    const uid = this.profile.uid;
    const changes = {};
    // a delay hours ahead says nothing about the trip, so it can't excuse anyone
    if (!isTooEarlyForTrip(meetup, this.now)) {
      const minutes = Math.max(this.delayFloorFor(meetup), excusableDelay(trip.delay));
      this.tripDelay = { meetupId: meetup.id, minutes };
      changes.delays = { ...meetup.delays, [uid]: minutes };
    }
    if (meetup.liveEnabled) {
      const progress = { eta: Date.parse(trip.arrival), delay: trip.delay, updatedAt: trip.updatedAt, arrivedAt: null };
      changes.progress = { ...meetup.progress, [uid]: progress };
    }
    this.updateMeetup(meetup.id, changes);
  },

  setAutoShareLocation(enabled, stoppedIds = this.stoppedLocationIds, changed = false) {
    this.autoShareLocation = enabled;
    this.sharingChanged = changed;
    this.stoppedLocationIds = stoppedIds;
  },

  // The meetup my location belongs to right now. From 2 hours before the start the next one goes first, so
  // opening another meetup never moves it. Earlier than that it is only shared while the meetup's map is open
  meetupToShareWith() {
    const uid = this.profile?.uid;
    if (!uid || this.signingOut || !this.autoShareLocation || !this.historyReady) return null;
    const now = this.now;
    function canShareCB(meetup) {
      return !!meetup && meetup.answers[uid] === "join" && canShareProgress(meetup, uid, now);
    }

    const next = this.nextMeetup();
    if (canShareCB(next) && canStartTrip(next, uid, now)) return next;

    let open = null;
    if (this.currentPath === "/meetup" || this.currentPath === "/meetup/route") open = this.findMeetup(this.currentMeetupId);
    if (this.currentPath === "/route") open = next;
    return canShareCB(open) && open.coord && open.liveEnabled ? open : null;
  },

  sharingMeetupId() {
    const meetup = this.meetupToShareWith();
    return meetup && !this.stoppedLocationIds.includes(meetup.id) ? meetup.id : null;
  },

  // The meetup I would share with if I had not pressed Stop
  stoppedMeetupId() {
    const meetup = this.meetupToShareWith();
    return meetup && this.stoppedLocationIds.includes(meetup.id) ? meetup.id : null;
  },

  stopSharing() {
    const meetupId = this.sharingMeetupId();
    if (meetupId) this.stoppedLocationIds = [...this.stoppedLocationIds, meetupId];
  },

  shareAgain(meetupId) {
    function isOtherCB(id) {
      return id !== meetupId;
    }
    this.stoppedLocationIds = this.stoppedLocationIds.filter(isOtherCB);
  },

  setRemovingPosition(removing) {
    this.removingPosition = removing;
  },

  // When I arrive according to the trip I chose, null without a recent ETA
  myEta(meetupId = this.plannedMeetupId) {
    const meetup = this.findMeetup(meetupId);
    const progress = meetup && currentProgress(meetup, this.profile?.uid);
    if (!progress || progress.arrivedAt || this.now - progress.updatedAt > STALE_AFTER) return null;
    return new Date(progress.eta).toISOString();
  },

  setMeetupLive(entries) {
    this.meetupLive = entries;
  },

  progressFor(trip, id = this.plannedMeetupId) {
    if (id !== this.plannedMeetupId) {
      return tripProgress(trip, this.now, null, this.routePreview?.manualLegIndex);
    }
    return tripProgress(trip, this.now, this.locationFix, this.manualLegIndex);
  },

  selectLeg(index, id = this.plannedMeetupId) {
    const plan = id === this.plannedMeetupId ? this : this.routePreview;
    if (plan) plan.manualLegIndex = index === plan.manualLegIndex ? null : index;
  },

  chooseTrip(index, id = this.plannedMeetupId) {
    if (id !== this.plannedMeetupId) {
      if (this.routePreview?.id === id) {
        this.routePreview.index = index;
        this.routePreview.manualLegIndex = null;
      }
      return;
    }
    if (index === this.chosenTripIndex) return;
    this.clearTripProgress(this.findMeetup(this.plannedMeetupId));
    this.manualLegIndex = null;
    this.chosenTripIndex = index;
    this.liveEtaError = null;
  },

  // Why the next meetup has no trip, null while searching or when there is one
  tripProblem() {
    const meetup = this.findMeetup(this.plannedMeetupId);
    if (!meetup?.coord || this.chosenTrip()) return null;
    if (this.nextTripPromiseState.error) return this.nextTripPromiseState.error.message;
    if (this.tripOptions) return "SL found no route from your starting point";
    if (!this.tripStart() && this.routeStart() !== "gps") return "Choose a starting location to see your trip";
    return null;
  },

  // For when the meetups can't be shown at all
  meetupsError() {
    const message = this.syncErrors.meetupsListener;
    return message ? new Error(message) : null;
  },

  tripTo(meetupId) {
    return meetupId === this.plannedMeetupId ? this.chosenTrip() : null;
  },

  liveEtaErrorFor(meetupId) {
    return this.plannedMeetupId === meetupId ? this.liveEtaError : null;
  },

  tripDeparted() {
    return tripDeparted(this.chosenTrip(), this.now);
  },

  chosenTrip() {
    return this.tripOptions?.[this.chosenTripIndex] ?? null;
  },

  checkIn(meetupId) {
    this.tick();
    const meetup = this.findMeetup(meetupId);
    const uid = this.profile?.uid;
    if (!meetup?.liveEnabled || !canCheckIn(meetup, uid, this.now)) return;

    // the delay is sent again, in case an earlier save of it failed
    const delay = this.delayFor(meetup);
    const arrived = { eta: this.now, delay, updatedAt: this.now, arrivedAt: this.now };
    this.updateMeetup(meetupId, {
      progress: { ...meetup.progress, [uid]: arrived },
      delays: { ...meetup.delays, [uid]: delay },
    });
  },

  // Goes back to being on the way, so the trip can be planned again
  undoCheckIn(meetupId) {
    this.tick();
    const meetup = this.findMeetup(meetupId);
    const uid = this.profile?.uid;
    if (!meetup || !canUndoCheckIn(meetup, uid, this.now)) return;
    this.updateMeetup(meetupId, { progress: { ...meetup.progress, [uid]: { ...meetup.progress[uid], arrivedAt: 0 } } });

    // The trip is gone after a reload or if the next meetup was planned meanwhile, but the delay so far still counts
    const trip = this.tripTo(meetupId);
    const minutes = excusableDelay(meetup.delays[uid]);
    if (minutes > 0 && (!trip || this.tripDeparted())) this.setDelayFloor({ meetupId, minutes });
    if (!trip && this.now >= meetup.startTime) {
      this.planNextTrip(this.findMeetup(meetupId), { meetupId, at: this.now, from: this.now });
    }
  },

  setMeetupToFinish(meetupId) {
    this.meetupToFinish = meetupId;
  },

  finishMeetup(meetupId) {
    this.tick();
    this.meetupToFinish = null;
    const meetup = this.findMeetup(meetupId);
    if (!meetup || !canFinish(meetup, this.profile?.uid, this.now)) return;
    this.updateMeetup(meetupId, { finishedAt: this.now });
  },

  setMeetupToExit(meetupId) {
    this.meetupToExit = meetupId;
  },

  cancelMeetup(meetupId) {
    this.tick();
    this.meetupToExit = null;
    const meetup = this.findMeetup(meetupId);
    if (!meetup || !canCancel(meetup, this.profile?.uid, this.now)) return;
    this.updateMeetup(meetupId, { cancelledAt: this.now });
  },

  leaveMeetup(meetupId) {
    this.tick();
    this.meetupToExit = null;
    const meetup = this.findMeetup(meetupId);
    if (!meetup) return;
    if (!canLeave(meetup, this.profile?.uid, this.now)) {
      this.joinMessage = { type: "error", text: "It's too late to leave " + meetup.title };
      return;
    }
    this.answerInvite(meetupId, "cant");
  },

  // Shown as long as it is true, so not when I have joined again or Firestore refused my answer
  leaveMessage() {
    const meetup = this.findMeetup(this.leftMeetupId);
    if (!meetup || meetup.answers[this.profile?.uid] !== "cant" || meetupPhase(meetup, this.now) !== "planned") return null;
    if (this.unsentMeetupIds.includes(meetup.id)) {
      return { type: "pending", text: "Your answer to " + meetup.title + " is not sent yet, keep the app open" };
    }
    return { type: "success", text: "You are not going to " + meetup.title + ". Changed your mind? Join with the code " + meetup.id };
  },

  setUnsentMeetupIds(ids) {
    this.unsentMeetupIds = ids;
  },

  // source is one of the keys in syncErrors
  setSyncError(source, message) {
    this.syncErrors = { ...this.syncErrors, [source]: message };
  },

  clearSyncError(source) {
    this.setSyncError(source, null);
  },

  setFriends(friends) {
    this.friends = friends;
  },

  setFriendsLoaded() {
    this.friendsLoaded = true;
    this.clearSyncError("friendsListener");
  },

  setFriendRequests(requests) {
    this.friendRequests = requests;
  },

  setSentRequests(requests) {
    this.sentRequests = requests;
  },

  acceptRequest(request) {
    function isOtherRequestCB(r) {
      return r.uid !== request.uid;
    }
    this.friendRequests = this.friendRequests.filter(isOtherRequestCB);
    this.friends = [...this.friends, { ...request, lastInteraction: Date.now() }];
  },

  declineRequest(request) {
    function isOtherRequestCB(r) {
      return r.uid !== request.uid;
    }
    this.friendRequests = this.friendRequests.filter(isOtherRequestCB);
  },

  setFoundUsers(users) {
    this.foundUsers = users;
    this.friendSearching = false;
    this.friendSearchFailed = false;
    if (this.addFriendMessage?.type === "pending") this.addFriendMessage = null;
  },

  setFriendSearchFailed() {
    this.foundUsers = [];
    this.friendSearching = false;
    this.friendSearchFailed = true;
    this.addFriendMessage = { type: "error", text: "Could not search for users. Check your internet connection and try again" };
  },

  setFriendSearchText(text) {
    this.friendSearchText = text;
    this.friendSearching = text.trim().replace("@", "").length >= 2;
    this.friendSearchFailed = false;
    this.addFriendMessage = null;
  },

  // Sends a friend request to the user matching the search text
  sendFriendRequest() {
    const search = this.friendSearchText.trim().replace("@", "").toLowerCase();

    function matchesCB(user) {
      return user.username.toLowerCase() === search || (user.friendCode || "").toLowerCase() === search;
    }

    if (!search) {
      this.addFriendMessage = { type: "error", text: "Type a username or friend code" };
      return;
    }

    // only the code counts since others can have the same username
    if ((this.profile.friendCode || "").toLowerCase() === search) {
      this.addFriendMessage = { type: "error", text: "That's your own code" };
      return;
    }

    // the hits still belong to an older text
    if (this.friendSearching) {
      this.addFriendMessage = { type: "pending", text: "Still searching, try again in a moment" };
      return;
    }

    if (this.friendSearchFailed) {
      this.setFriendSearchFailed();
      return;
    }

    // names are not unique and anyone can copy a code, so several matches have to be told apart by the user
    const matches = this.foundUsers.filter(matchesCB);
    if (matches.length > 1) {
      this.addFriendMessage = { type: "error", text: "Several users match, type the username and pick from the list" };
      return;
    }
    const user = matches[0];
    if (!user) {
      this.addFriendMessage = { type: "error", text: "No user found with that name or code" };
      return;
    }
    this.sendFriendRequestTo(user);
  },

  // Sends to exactly this user, also when it is picked from the suggestions
  sendFriendRequestTo(user) {
    function sameUserCB(other) {
      return other.uid === user.uid;
    }

    if (this.friends.find(sameUserCB)) {
      this.addFriendMessage = { type: "error", text: user.username + " is already your friend" };
      return;
    }

    if (this.sentRequests.find(sameUserCB)) {
      this.addFriendMessage = { type: "error", text: "Request already sent to " + user.username };
      return;
    }

    if (this.blockedUsers.find(sameUserCB)) {
      this.addFriendMessage = { type: "error", text: user.username + " is blocked, unblock them below first" };
      return;
    }

    if (this.friendRequests.find(sameUserCB)) {
      this.addFriendMessage = { type: "error", text: user.username + " already sent you a request, accept it below" };
      return;
    }

    this.sentRequests = [...this.sentRequests, user];
    this.friendSearchText = "";
    this.addFriendMessage = { type: "success", text: "Request sent to " + user.username };
  },

  // The reaction that copies runs during the click, which the browser requires
  copyCode(code) {
    this.copyAttempt = { code, copied: null };
  },

  setCodeCopied(attempt, copied) {
    if (this.copyAttempt === attempt) attempt.copied = copied;
  },

  cancelSentRequest(user) {
    function isOtherUserCB(u) {
      return u.uid !== user.uid;
    }
    this.sentRequests = this.sentRequests.filter(isOtherUserCB);
  },

  setFriendToRemove(uid) {
    this.friendToRemove = uid;
  },

  // Removes a friend and closes the confirmation
  removeFriend(uid) {
    function isOtherFriendCB(friend) {
      return friend.uid !== uid;
    }
    this.friends = this.friends.filter(isOtherFriendCB);
    this.friendToRemove = null;
  },

  setCurrentFriend(uid) {
    this.currentFriendUid = uid;
    this.friendToRemove = null;
    this.friendToBlock = null;
  },


  setFriendToBlock(uid) {
    this.friendToBlock = uid;
  },

  // Blocks a user, remove them from friend list, and requests and hides them from search
  blockUser(user) {
    function isOtherUserCB(u) {
      return u.uid !== user.uid;
    }
    this.friends = this.friends.filter(isOtherUserCB);
    this.friendRequests = this.friendRequests.filter(isOtherUserCB);
    this.sentRequests = this.sentRequests.filter(isOtherUserCB);
    this.blockedUsers = [...this.blockedUsers.filter(isOtherUserCB), user];
    this.friendToBlock = null;
  },

  unblockUser(user) {
    function isOtherUserCB(u) {
      return u.uid !== user.uid;
    }
    this.blockedUsers = this.blockedUsers.filter(isOtherUserCB);
  },

  setBlockedUsers(users) {
    this.blockedUsers = users;
  },

  toggleSection(name) {
    function isOtherSectionCB(section) {
      return section !== name;
    }

    if (this.openSections.includes(name)) {
      this.openSections = this.openSections.filter(isOtherSectionCB);
    } else {
      this.openSections = [...this.openSections, name];
    }
  },

  setFriendSort(sort) {
    this.friendSort = sort;
  },

  setFriendFilterText(text) {
    this.friendFilterText = text;
  },

  setMeetupFeed(posts, loaded) {
    this.meetupFeed = posts;
    this.meetupFeedLoaded = loaded;
  },

  setFeedText(text) {
    this.feedText = text.slice(0, FEED_MAX);
  },

  // Without a working listener a sent message would not be shown, so nothing is sent then
  canSendFeedPost(meetup) {
    return !!meetup && this.isChatOpen(meetup.id) && !this.syncErrors.feedListener
      && canPostInFeed(meetup, this.profile?.uid, this.now);
  },

  // Without a text the typed message is sent. A quick message leaves what is typed alone
  sendFeedPost(quickText) {
    this.tick();
    const typed = quickText === undefined;
    const text = cleanFeedText(typed ? this.feedText : quickText);
    const meetup = this.findMeetup(this.currentMeetupId);
    const uid = this.profile?.uid;
    if (!text || !this.canSendFeedPost(meetup)) return;

    this.requestFeedPost(meetup.id, uid, text);
    if (typed) this.feedText = "";
  },

  requestFeedPost(meetupId, uid, text) {
    this.feedPostCount++;
    this.feedPostRequest = { id: this.feedPostCount, meetupId, uid, text };
  },

  // Called by the persistence when Firestore said no, the message is kept so it isn't lost
  feedPostFailed(request) {
    this.failedFeedPosts = [...this.failedFeedPosts, request];
  },

  removeFailedFeedPost(id) {
    function isOtherCB(request) {
      return request.id !== id;
    }
    this.failedFeedPosts = this.failedFeedPosts.filter(isOtherCB);
  },

  retryFeedPost(id) {
    function isRequestCB(request) {
      return request.id === id;
    }
    this.tick();
    const request = this.failedFeedPosts.find(isRequestCB);
    const meetup = request && this.findMeetup(request.meetupId);
    if (!this.canSendFeedPost(meetup)) return;

    this.removeFailedFeedPost(id);
    this.requestFeedPost(request.meetupId, request.uid, request.text);
  },
};
