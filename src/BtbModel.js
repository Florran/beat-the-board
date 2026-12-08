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
  allUsers: [],
  sentRequests: [],
  friendSearchText: "",
  addFriendMessage: null,
  friendCodeCopied: false,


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

  planNextTrip() {
    const next = nextMeetup(this.meetups, this.now);
    if (!next) {
      resolvePromise(null, this.nextTripPromiseState);
      return;
    }

    // TODO: make sure homeStopId is not hardcoded and that other stops can be used
    resolvePromise(searchTrips(this.profile.homeStopId, next.stopId, next.startTime), this.nextTripPromiseState)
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

  setAllUsers(users) {
    this.allUsers = users;
  },

  setFriendSearchText(text) {
    this.friendSearchText = text;
  },

  // Sends a friend request to the user matching the search text
  sendFriendRequest() {
    const search = this.friendSearchText.trim().replace("@", "").toLowerCase();

    function matchesSearchCB(user) {
      return user.username.toLowerCase() === search || user.friendCode.toLowerCase() === search;
    }

    if (!search) {
      this.addFriendMessage = { type: "error", text: "Type a username or friend code" };
      return;
    }

    if (matchesSearchCB(this.profile)) {
      this.addFriendMessage = { type: "error", text: "That's your own code" };
      return;
    }

    const friend = this.friends.find(matchesSearchCB);
    if (friend) {
      this.addFriendMessage = { type: "error", text: friend.username + " is already your friend" };
      return;
    }

    const sent = this.sentRequests.find(matchesSearchCB);
    if (sent) {
      this.addFriendMessage = { type: "error", text: "Request already sent to " + sent.username };
      return;
    }

    const user = this.allUsers.find(matchesSearchCB);
    if (!user) {
      this.addFriendMessage = { type: "error", text: "No user found with that name or code" };
      return;
    }

    this.sentRequests = [...this.sentRequests, user];
    this.friendSearchText = "";
    this.addFriendMessage = { type: "success", text: "Request sent to " + user.username };
  },

  setFriendCodeCopied(copied) {
    this.friendCodeCopied = copied;
  },

  cancelSentRequest(user) {
    function isOtherUserCB(u) {
      return u.username !== user.username;
    }
    this.sentRequests = this.sentRequests.filter(isOtherUserCB);
  },
};
