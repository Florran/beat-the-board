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
