import { resolvePromise } from "./resolvePromise";
import { searchTrips } from "./slService";
import { nextMeetup, meetupStartTime, isValidMeetupDraft, toDateInput } from "./utilities";

// An empty "New meetup" form
function emptyMeetupDraft() {
  return { title: "", place: "", date: toDateInput(Date.now()), time: "18:00", invited: [] };
}

// TODO:
// - Fields for trips, like chosenTrip
// - Methods to change model state

export const model = {
  user: undefined, // undefined until auth has been added, null == signed out
  ready: false, // for persistence and remote updates etc

  profile: null, // sub object like: {username, friendCode, streak, ...}
  friends: [],
  friendRequests: [],

  meetups: [],
  currentMeetupId: null,
  // What the user has typed in the "New meetup" form so far
  newMeetup: emptyMeetupDraft(),
  now: Date.now(), // This is so mobX can know when to re-render because some of our ui is based on what the time is

  currentPath: "/",

  nextTripPromiseState: {},

  setCurrentPath(path) {
    this.currentPath = path;
  },

  setCurrentMeetupId(id) {
    this.currentMeetupId = id;
  },

  setNewMeetupTitle(title) {
    this.newMeetup = { ...this.newMeetup, title: title };
  },

  setNewMeetupPlace(place) {
    this.newMeetup = { ...this.newMeetup, place: place };
  },

  setNewMeetupDate(date) {
    this.newMeetup = { ...this.newMeetup, date: date };
  },

  // Moves the draft's date to today if it is in the past (e.g. the tab stayed open past midnight)
  refreshNewMeetupDate() {
    const today = toDateInput(Date.now());
    if (this.newMeetup.date < today) this.setNewMeetupDate(today);
  },

  setNewMeetupTime(time) {
    this.newMeetup = { ...this.newMeetup, time: time };
  },

  // Adds the friend to the invite list, or removes them if already there
  toggleNewMeetupInvite(username) {
    function isOtherCB(name) {
      return name !== username;
    }

    const invited = this.newMeetup.invited;
    if (invited.includes(username)) {
      this.newMeetup = { ...this.newMeetup, invited: invited.filter(isOtherCB) };
    } else {
      this.newMeetup = { ...this.newMeetup, invited: [...invited, username] };
    }
  },

  resetNewMeetup() {
    this.newMeetup = emptyMeetupDraft();
  },

  // Creates a meetup from the draft, adds it to meetups and clears the draft
  createMeetup() {
    const draft = this.newMeetup;
    const now = Date.now();
    if (!isValidMeetupDraft(draft, now)) {
      throw new Error("meetup needs a title, a place and a start time in the future");
    }

    const me = this.profile.username;
    // TODO: let the user pick an SL stop, without stopId no trip can be planned
    const meetup = {
      id: "m" + now,
      emoji: "📅",
      title: draft.title.trim(),
      place: draft.place.trim(),
      startTime: meetupStartTime(draft.date, draft.time),
      host: me,
      going: 1,
      myAnswer: "join",
      attendees: [me],
      invited: draft.invited,
      reports: [],
      delays: {}, // used by the SL delay feature (PR #9)
    };

    this.meetups = [...this.meetups, meetup];
    this.resetNewMeetup();
  },

  setProfile(profile) {
    this.profile = profile;
  },

  setMeetups(meetups) {
    this.meetups = meetups;
  },

  answerInvite(meetupId, answer) {
    const meetup = this.meetups.find(m => m.id === meetupId)
    meetup.myAnswer = answer;
  },

  reportLate(meetupId, username) {
    function isMeetupCB(meetup) {
      return meetup.id === meetupId;
    }

    const meetup = this.meetups.find(isMeetupCB);

    const me = this.profile.username;

    function isSameReportCB(report) {
      return report.from === me && report.about === username;
    }

    // Don't add the same report twice (e.g. if the button is clicked again)
    if (meetup.reports.find(isSameReportCB)) return;

    meetup.reports = [...meetup.reports, { from: me, about: username }];
  },

  recordDelay(meetupId, username, minutes) {
    function isMeetupCB(meetup) {
      return meetup.id === meetupId;
    }

    const meetup = this.meetups.find(isMeetupCB);
    meetup.delays = { ...meetup.delays, [username]: minutes };
  },

  // Saves my SL delay on the next meetup. Run by a reaction when a new trip arrives.
  saveNextTripDelay() {
    const trips = this.nextTripPromiseState.data;
    const next = nextMeetup(this.meetups, this.now);
    if (!trips || trips.length === 0 || !next) return;
    this.recordDelay(next.id, this.profile.username, trips[0].delay);
  },

  planNextTrip() {
    const next = nextMeetup(this.meetups, this.now);
    if (!next || !next.stopId) {
      resolvePromise(null, this.nextTripPromiseState);
      return;
    }

    // TODO: make sure homeStopId is not hardcoded and that other stops can be used
    resolvePromise(searchTrips(this.profile.homeStopId, next.stopId, next.startTime), this.nextTripPromiseState);
  },

  setFriends(friends) {
    this.friends = friends;
  },

  setFriendRequests(requests) {
    this.friendRequests = requests;
  },

  acceptRequest(request) {
    function isOtherRequestCB(r) {
      return r.username !== request.username;
    }
    this.friendRequests = this.friendRequests.filter(isOtherRequestCB);
    this.friends = [...this.friends, request];
  },

  declineRequest(request) {
    function isOtherRequestCB(r) {
      return r.username !== request.username;
    }
    this.friendRequests = this.friendRequests.filter(isOtherRequestCB);
  },
};
