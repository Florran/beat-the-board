import { resolvePromise } from "./resolvePromise";
import { searchTrips } from "./slService";
import { nextMeetup } from "./utilities";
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
  now: Date.now(), // This is so mobX can know when to re-render because some of our ui is based on what the time is

  currentPath: "/",

  nextTripPromiseState: {},

  setCurrentPath(path) {
    this.currentPath = path;
  },

  setCurrentMeetupId(id) {
    this.currentMeetupId = id;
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
    if (!next) {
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
