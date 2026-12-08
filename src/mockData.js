// TODO:
// - make sure this file is not used at all when we go prod

export const mockProfile = {
  username: "du",
  friendCode: "DU-4821",
  streak: 7,
  homeStopId: "9091001000009189" // Gullmarsplan

};

const DAY = 24 * 60 * 60 * 1000;

export const mockMeetups = [
  { id: "m1", emoji: "🍕", title: "Pizza night", place: "Hornstull",
    startTime: Date.now() + 2 * DAY, host: "Moa", going: 3, myAnswer: null,
    attendees: ["Moa", "Erik"],
    reports: [], slDelayed: false },
  { id: "m2", emoji: "📚", title: "Study session", place: "KTH Library",
    startTime: Date.now() + 4 * DAY, host: "Erik", going: 4, myAnswer: "join",
    attendees: ["du", "Erik", "Moa"],
    reports: [], slDelayed: false,
    stopId: "9091001000009204" // Tekniska högskolan
  },

  // Past meetups, for testing honorChange
  { id: "m3", emoji: "☕", title: "Fika", place: "Söder",
    startTime: Date.now() - 1 * DAY, host: "Moa", going: 2, myAnswer: "join",
    attendees: ["du", "Moa"],
    reports: [], slDelayed: false },              // on time      -> +1
  { id: "m4", emoji: "🎳", title: "Bowling", place: "Gärdet",
    startTime: Date.now() - 2 * DAY, host: "Erik", going: 5, myAnswer: "join",
    attendees: ["du", "Moa", "Erik"],
    reports: [{ from: "Moa", about: "du" }], slDelayed: false },   // late -> -1
  { id: "m5", emoji: "🎬", title: "Cinema", place: "Rival",
    startTime: Date.now() - 3 * DAY, host: "Erik", going: 3, myAnswer: "join",
    attendees: ["du", "Erik"],
    reports: [{ from: "Erik", about: "du" }], slDelayed: true },   // late, SL delay -> 0
];

// Mock data, the user's "friends"
export const mockFriends = [
  { username: "Ash", friendCode: "AS-1027", rep: 97 },
  { username: "Thermite", friendCode: "TH-4410", rep: 91 },
  { username: "Mute", friendCode: "MU-3308", rep: 88 },
  { username: "Valkyrie", friendCode: "VA-7731", rep: 84 },
  { username: "Jäger", friendCode: "JA-2209", rep: 79 },
  { username: "Sledge", friendCode: "SL-5512", rep: 73 },
  { username: "Caveira", friendCode: "CA-6680", rep: 66 },
  { username: "Thatcher", friendCode: "TC-1945", rep: 58 },
  { username: "Doc", friendCode: "DO-0042", rep: 51 },
  { username: "Tachanka", friendCode: "TA-1337", rep: 12 },
];


// Mock data, incoming friend requests
export const mockFriendRequests = [
  { username: "Bandit", friendCode: "BA-8020", rep: 71 },
  { username: "Kapkan", friendCode: "KA-3141", rep: 45 },
];

// Mock data, users  in the app that are not friends yet
export const mockUsers = [
  { username: "Smoke", friendCode: "SM-6611", rep: 69 },
  { username: "Hibana", friendCode: "HI-2024", rep: 82 },
  { username: "Lesion", friendCode: "LE-4040", rep: 47 },
  { username: "Sens", friendCode: "SE-5150", rep: 60 },
  { username: "Solis", friendCode: "SO-7070", rep: 55 },
  { username: "Skopós", friendCode: "SK-2525", rep: 63 },
  { username: "Striker", friendCode: "ST-1001", rep: 49 },
];