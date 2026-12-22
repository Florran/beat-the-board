import {
  journeyKey, tripWithArrival, canShareProgress, canStartTrip, isTooEarlyForTrip,
  canCheckIn, canFinish, canCancel, canLeave, isOver, meetupPhase, hasArrived, excusableDelay,
} from "./LiveMeetupModel";
import { STALE_AFTER } from "./LiveArrivalsModel";
import { resolvePromise } from "./resolvePromise";
import { searchTrips, searchPlaces, placeAt } from "./slService";
import { nextMeetup, distanceInMeters, meetupStartTime, isValidMeetupDraft, toDateInput, makeJoinCode } from "./utilities";
import { cleanFeedText, canPostInFeed, FEED_MAX } from "./MeetupFeedModel";
import { reputationResult } from "./ReputationModel";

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
    startText: "", start: null, // where I travel from, set by choosing a place from the search
    graceMinutes: 0,
    slExcuse: true,
    repOn: true, // false for casual meetups that don't change anyone's reputation
  };
}

// Firestore can't save undefined, and some SL hits have no coordinate
function savedPlace(place) {
  return place.coord ? { id: place.id, name: place.name, coord: place.coord } : { id: place.id, name: place.name };
}

function leavesAt(trip) {
  return Date.parse(trip?.legs[0]?.from.plannedTime || trip?.departure);
}

// What went wrong with Firestore, kept apart so that one error doesn't hide another
function emptySyncErrors() {
  return { meetups: null, meetupsListener: null, positions: null, sharingPreference: null, positionsListener: null, reputation: null, feedListener: null };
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
  friendRequests: [],
  foundUsers: [], // profiles from the latest friend search, filled in by the persistence
  sentRequests: [],
  friendSearchText: "",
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
  leftMeetupId: null, // the meetup I last left, Home tells how to join it again
  unsentMeetupIds: [], // meetups with changes that Firestore has not got yet, e.g. when offline
  joinCodeText: "",
  joinCode: null, // the code the persistence should join, null when not joining
  joinMessage: null,

  tripOptions: null, // keep the route visible while SL refreshes it
  liveEtaError: null,
  syncErrors: emptySyncErrors(),
  plannedMeetupId: null, // the meetup the SL trips were planned for
  lastTripSearch: 0,
  plannedStart: null, // where the SL trips were planned from, see tripStart
  tripDelay: null, // {meetupId, minutes}, my latest SL delay, also kept if Firestore could not save it
  chosenTripIndex: 0, // which of the SL options the user picked on the route page
  tripsLeaveAfter: null, // set after a missed trip, then the options leave after this time
  autoShareLocation: false,
  stoppedLocationIds: [],
  removingPosition: false, // true while my last shared position is being deleted
  // What the user has typed in the "New meetup" form so far
  newMeetup: emptyMeetupDraft(),
  now: Date.now(), // This is so mobX can know when to re-render because some of our ui is based on what the time is

  homeStop: null, // {id, name, coord} of the SL stop routes start from, private to the user
  homeStopSearchText: "",
  homeStopSearchPromiseState: {},
  tripStarts: {}, // {id, name, coord} by meetup id, where I start for that meetup only, private to the user
  useMyLocation: false, // start trips from the GPS position instead of the home stop
  myLocation: null, // [lat, lon] from the GPS while useMyLocation is on, null until it answers
  myLocationError: null, // set when the browser can't or won't share the location
  myLocationAttempt: 0, // goes up on "Try again", which starts the GPS again
  myPlacePromiseState: {},
  meetupLive: [], // {uid, coord, eta, updatedAt} for everyone sharing where they are with the open meetup

  currentPath: "/",
  upcomingExpanded: false, // whether Home shows all upcoming meetups or only the first few
  pastExpanded: false, // the same for past meetups
  darkMode: false,
  nextTripPromiseState: {},
  placeSearchText: "", // what the user typed in the place field, empty when there is nothing to search for
  placeSearchPromiseState: {},
  startSearchText: "", // the same for the starting location
  startSearchPromiseState: {},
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
    this.stoppedLocationIds = [];
    this.tripOptions = null;
    this.liveEtaError = null;
    this.syncErrors = emptySyncErrors();
    this.removingPosition = false;
    this.tripsLeaveAfter = null;
    this.profile = null;
    this.friends = [];
    this.foundUsers = [];
    this.friendRequests = [];
    this.sentRequests = [];
    this.friendSearchText = "";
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
    this.leftMeetupId = null;
    this.unsentMeetupIds = [];
    this.joinCodeText = "";
    this.joinCode = null;
    this.joinMessage = null;
    this.plannedMeetupId = null;
    this.plannedStart = null;
    this.lastTripSearch = 0;
    this.tripDelay = null;
    this.chosenTripIndex = 0;
    this.newMeetup = emptyMeetupDraft();
    this.placeSearchText = "";
    this.startSearchText = "";
    this.tripStarts = {};
    this.editRouteStart(null);
    this.upcomingExpanded = false;
    this.pastExpanded = false;
    this.homeStopSearchText = "";
    this.homeStop = null;
    this.useMyLocation = false;
    this.myLocation = null;
    this.myLocationError = null;
    this.meetupLive = [];
    resolvePromise(null, this.myPlacePromiseState);
    resolvePromise(null, this.nextTripPromiseState);
    resolvePromise(null, this.placeSearchPromiseState);
    resolvePromise(null, this.startSearchPromiseState);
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
    if (path !== this.currentPath) this.editRouteStart(null);
    this.currentPath = path;
    this.copyAttempt = null;
  },

  setCurrentMeetupId(id) {
    if (id !== this.currentMeetupId) {
      this.copyAttempt = null;
      this.feedText = "";
    }
    this.currentMeetupId = id;
    this.meetupToExit = null;
  },

  setNewMeetupTitle(title) {
    this.newMeetup = { ...this.newMeetup, title: title };
  },

  // A changed text no longer matches the chosen search hit, but a position tapped on the map can get any name
  setNewMeetupPlace(place) {
    const { coord, coordFromSearch } = this.newMeetup;
    this.newMeetup = { ...this.newMeetup, place: place, coord: coordFromSearch ? null : coord, coordFromSearch: false };
    this.placeSearchText = place;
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

  // A changed text no longer matches the chosen place
  setNewMeetupStart(text) {
    this.newMeetup = { ...this.newMeetup, startText: text, start: null };
    this.startSearchText = text;
  },

  chooseNewMeetupStart(place) {
    this.newMeetup = { ...this.newMeetup, startText: place.name, start: savedPlace(place) };
    this.startSearchText = "";
    resolvePromise(null, this.startSearchPromiseState);
  },

  searchStarts() {
    const text = this.startSearchText.trim();
    resolvePromise(text.length < 2 ? null : searchPlaces(text), this.startSearchPromiseState);
  },

  // Opens the search for another start of the route to a meetup, null closes it
  editRouteStart(meetupId) {
    this.routeStartMeetupId = meetupId;
    this.routeStartText = "";
    resolvePromise(null, this.routeStartPromiseState);
  },

  setRouteStartText(text) {
    this.routeStartText = text;
  },

  searchRouteStarts() {
    const text = this.routeStartText.trim();
    resolvePromise(text.length < 2 ? null : searchPlaces(text), this.routeStartPromiseState);
  },

  chooseRouteStart(place) {
    if (!this.routeStartMeetupId) return;
    this.changeRouteStarts({ ...this.neededTripStarts(), [this.routeStartMeetupId]: savedPlace(place) });
  },

  // Goes back to starting where I usually do
  resetRouteStart() {
    const starts = { ...this.tripStarts };
    delete starts[this.routeStartMeetupId];
    this.changeRouteStarts(starts);
  },

  // Plans right away, since a trip that has departed or failed isn't planned again by itself
  changeRouteStarts(starts) {
    const meetup = this.findMeetup(this.routeStartMeetupId);
    this.tripStarts = starts;
    this.editRouteStart(null);
    if (meetup && meetup.id === this.plannedMeetupId) this.planNextTrip(meetup, meetup.startTime <= this.now ? this.now : null);
  },

  // used when reading from Firestore
  setTripStarts(starts) {
    this.tripStarts = starts;
  },

  // The starting location I chose for a meetup, undefined without one
  tripStartFor(meetupId) {
    return this.tripStarts[meetupId];
  },

  // used when reading from Firestore
  setHomeStop(stop) {
    this.homeStop = stop;
  },

  setHomeStopSearchText(text) {
    this.homeStopSearchText = text;
  },

  searchHomeStops() {
    const text = this.homeStopSearchText.trim();
    if (text.length < 2) {
      resolvePromise(null, this.homeStopSearchPromiseState);
      return;
    }

    resolvePromise(searchPlaces(text, true), this.homeStopSearchPromiseState);
  },

  // Turning it on asks the browser where the user is, turning it off goes back to the home stop
  setUseMyLocation(use) {
    this.useMyLocation = use;
    if (!this.sharingMeetupId()) {
      this.myLocation = null;
      this.myLocationError = null;
    }
    resolvePromise(null, this.myPlacePromiseState);
  },

  setMyLocation(location) {
    this.myLocation = location;
    this.myLocationError = null;
  },

  // an old position is not used after an error, so the trip really starts at the home stop as the card says
  setMyLocationError(error) {
    this.myLocationError = error;
    this.myLocation = null;
  },

  retryMyLocation() {
    this.myLocationError = null;
    this.myLocationAttempt = this.myLocationAttempt + 1;
  },

  // Looks up a readable name for my position, so the user can see that the GPS works
  lookUpMyPlace() {
    resolvePromise(this.myLocation ? placeAt(this.myLocation) : null, this.myPlacePromiseState);
  },

  // Where the trip to the next meetup starts: the starting location chosen for it,
  // then my position if it is turned on and known, otherwise the home stop
  tripStart() {
    const chosen = this.tripStartFor(this.plannedMeetupId);
    if (chosen) return { id: chosen.id };
    if (this.useMyLocation && this.myLocation) return { coord: this.myLocation };
    if (this.homeStop) return { id: this.homeStop.id, stop: this.homeStop };
    return null;
  },

  // The name of where trips start when nothing else is chosen for the meetup, null without a start
  usualStartName() {
    if (this.plannedStart?.stop && this.tripDeparted()) return this.plannedStart.stop.name;
    if (this.useMyLocation && this.myLocation) return "My location";
    return this.homeStop ? this.homeStop.name : null;
  },

  // True when the trips must be planned again, moving less than 100 m doesn't count
  hasNewTripStart(meetup, elapsed) {
    const start = this.tripStart();
    const planned = this.plannedStart;
    if (!start || !planned) return start !== planned;
    if (start.coord && planned.coord) {
      if (elapsed < MINUTE || isTooEarlyForTrip(meetup, this.now)) return false;
      return distanceInMeters(start.coord, planned.coord) >= 100;
    }
    return start.id !== planned.id;
  },

  // where I start on the way to a meetup, for showing on the map
  startCoord(meetupId = this.plannedMeetupId) {
    const chosen = this.tripStartFor(meetupId);
    if (chosen) return chosen.coord || null;
    if (meetupId === this.plannedMeetupId && this.plannedStart?.stop && this.tripDeparted()) return this.plannedStart.stop.coord || null;
    if (this.useMyLocation && this.myLocation) return this.myLocation;
    return this.homeStop && this.homeStop.coord;
  },

  chooseHomeStop(place) {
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
    this.startSearchText = "";
    resolvePromise(null, this.startSearchPromiseState);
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

    // kept outside the meetup, since the other members can read everything in it
    if (draft.start) this.tripStarts = { ...this.neededTripStarts(), [meetup.id]: draft.start };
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
    this.leftMeetupId = null;
  },

  joinMeetup() {
    const code = this.joinCodeText.trim().toUpperCase();
    if (!code) {
      this.joinMessage = { type: "error", text: "Type a join code" };
      return;
    }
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

  // Plan again when the meetup or starting point changes. Once under way, keep the same journey.
  updateTrip(next) {
    if (this.signingOut) return;
    if ((next?.id ?? null) !== this.plannedMeetupId) return this.planNextTrip(next);
    if (!next || hasArrived(next, this.profile.uid)) return;

    const elapsed = this.now - this.lastTripSearch;
    if (!this.tripDeparted() && this.hasNewTripStart(next, elapsed)) return this.planNextTrip(next, this.tripsLeaveAfter && this.now);
    if (!canStartTrip(next, this.profile.uid, this.now)) return;

    const trip = this.chosenTrip();
    const early = Date.parse(trip?.departure) - this.now > NEAR_DEPARTURE;
    const waitingForEstimate = !next.progress?.[this.profile.uid] || trip?.updatedAt < this.lastTripSearch;
    const interval = early && !waitingForEstimate ? EARLY_REFRESH : MINUTE;
    if (elapsed >= interval) this.searchNextTrip(next);
  },

  // For when I missed the trip I was on, SL then looks for trips from now on
  findNewTrip(meetupId) {
    const meetup = this.findMeetup(meetupId);
    if (!meetup || meetupId !== this.plannedMeetupId || !canStartTrip(meetup, this.profile.uid, this.now)) return;
    this.tick();
    this.planNextTrip(meetup, this.now);
  },

  planNextTrip(next, leaveAfter = null) {
    this.tripsLeaveAfter = leaveAfter;
    this.plannedMeetupId = next?.id ?? null;
    this.plannedStart = this.tripStart();
    this.chosenTripIndex = 0;
    this.tripOptions = null;
    this.liveEtaError = null;
    resolvePromise(null, this.nextTripPromiseState);
    if (next && !hasArrived(next, this.profile.uid)) this.searchNextTrip(next);
  },

  searchNextTrip(meetup) {
    const { promise, data, error } = this.nextTripPromiseState;
    if (!meetup.coord || !this.plannedStart || (promise && !data && !error)) return;
    this.tick();
    this.lastTripSearch = this.now;
    const search = searchTrips(this.plannedStart, meetup.coord, meetup.startTime, this.tripsLeaveAfter);
    resolvePromise(search, this.nextTripPromiseState);
  },

  // SL can return different options on refresh. Only update the journey I picked.
  receiveTrips() {
    const { data, error } = this.nextTripPromiseState;
    if (!data && !error) return;
    const now = this.now;
    function withArrivalCB(trip) {
      return tripWithArrival(trip);
    }
    function canCatchCB(trip) {
      return leavesAt(trip) > now;
    }
    const chosen = this.chosenTrip();
    if (!chosen) {
      const trips = data && data.map(withArrivalCB);
      // SL can include a trip that left a minute ago, which can't replace a missed one
      const catchable = this.tripsLeaveAfter ? trips?.filter(canCatchCB) : null;
      this.tripOptions = catchable?.length ? catchable : trips;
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

  // Opening the sharing window can make an already planned trip eligible.
  tripToShare() {
    const meetup = this.findMeetup(this.plannedMeetupId);
    const uid = this.profile?.uid;
    if (!meetup || this.signingOut || meetup.answers[uid] !== "join") return null;
    if (isTooEarlyForTrip(meetup, this.now) || !canShareProgress(meetup, uid, this.now)) return null;
    const trip = this.chosenTrip();
    if (!trip || trip.updatedAt < this.lastTripSearch || this.now - trip.updatedAt >= MINUTE) return null;
    return trip;
  },

  shareTripProgress(trip) {
    const meetup = this.findMeetup(this.plannedMeetupId);
    const uid = this.profile.uid;
    const minutes = excusableDelay(trip.delay);
    this.tripDelay = { meetupId: meetup.id, minutes };
    const changes = { delays: { ...meetup.delays, [uid]: minutes } };
    if (meetup.liveEnabled) {
      const progress = { eta: Date.parse(trip.arrival), delay: trip.delay, updatedAt: trip.updatedAt, arrivedAt: null };
      changes.progress = { ...meetup.progress, [uid]: progress };
    }
    this.updateMeetup(meetup.id, changes);
  },

  setAutoShareLocation(enabled, stoppedIds = this.stoppedLocationIds) {
    this.autoShareLocation = enabled;
    this.stoppedLocationIds = stoppedIds;
  },

  // The meetup my location belongs to right now. The one that is live goes first, so opening another
  // meetup never moves it. Before the start it is only shared while the meetup's map is open
  meetupToShareWith() {
    const uid = this.profile?.uid;
    if (!uid || this.signingOut || !this.autoShareLocation || !this.historyReady) return null;
    const now = this.now;
    function canShareCB(meetup) {
      return !!meetup && meetup.answers[uid] === "join" && canShareProgress(meetup, uid, now);
    }

    const next = nextMeetup(this.meetups, now, uid);
    if (canShareCB(next) && meetupPhase(next, now) === "live") return next;

    let open = null;
    if (this.currentPath === "/meetup") open = this.findMeetup(this.currentMeetupId);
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
    const progress = meetup?.progress?.[this.profile?.uid];
    if (!progress || progress.arrivedAt || this.now - progress.updatedAt > STALE_AFTER) return null;
    return new Date(progress.eta).toISOString();
  },

  setMeetupLive(entries) {
    this.meetupLive = entries;
  },

  chooseTrip(index) {
    this.chosenTripIndex = index;
    this.liveEtaError = null;
  },

  tripTo(meetupId) {
    return meetupId === this.plannedMeetupId ? this.chosenTrip() : null;
  },

  liveEtaErrorFor(meetupId) {
    return this.plannedMeetupId === meetupId ? this.liveEtaError : null;
  },

  tripDeparted() {
    return leavesAt(this.chosenTrip()) <= this.now;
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
    const delay = this.tripDelay?.meetupId === meetupId ? this.tripDelay.minutes : meetup.delays[uid] || 0;
    const arrived = { eta: this.now, delay, updatedAt: this.now, arrivedAt: this.now };
    this.updateMeetup(meetupId, {
      progress: { ...meetup.progress, [uid]: arrived },
      delays: { ...meetup.delays, [uid]: delay },
    });
  },

  finishMeetup(meetupId) {
    this.tick();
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
    this.joinMessage = null;
    this.leftMeetupId = meetupId;
  },

  // Shown as long as it is true, so not when I have joined again or Firestore refused my answer
  leaveMessage() {
    const meetup = this.findMeetup(this.leftMeetupId);
    if (!meetup || meetup.answers[this.profile?.uid] !== "cant" || meetupPhase(meetup, this.now) !== "planned") return null;
    if (this.unsentMeetupIds.includes(meetup.id)) {
      return { type: "pending", text: "Leaving " + meetup.title + ". Not sent yet, keep the app open" };
    }
    return { type: "success", text: "You left " + meetup.title + ". Join again with the code " + meetup.id };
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
  },

  setFriendSearchText(text) {
    this.friendSearchText = text;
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
