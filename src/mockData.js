// TODO:
// - make sure this file is not used at all when we go prod

export const mockProfile = {
  username: "du",
  friendCode: "DU-4821",
  rep: 92,
  streak: 7,
};

const DAY = 24 * 60 * 60 * 1000;

export const mockMeetups = [
  { id: "m1", emoji: "🍕", title: "Pizza night", place: "Hornstull",
    startTime: Date.now() + 2 * DAY, host: "Moa", going: 3, myAnswer: null },
  { id: "m2", emoji: "📚", title: "Study session", place: "KTH Library",
    startTime: Date.now() + 4 * DAY, host: "Erik", going: 4, myAnswer: "join" },
];
