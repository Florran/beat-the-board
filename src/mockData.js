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
  { id: "m1", icon: "pizza", title: "Pizza night", place: "Hornstull",
    startTime: Date.now() + 2 * DAY, host: "Moa", going: 3, myAnswer: null,
    attendees: ["Moa", "Erik"],
    reports: [], delays: {} },
  { id: "m2", icon: "book-open", title: "Study session", place: "KTH Library",
    startTime: Date.now() + 4 * DAY, host: "Erik", going: 4, myAnswer: "join",
    attendees: ["du", "Erik", "Moa"],
    reports: [], delays: {},
    stopId: "9091001000009204" // Tekniska högskolan
  },

  // Past meetups, for testing reputationChange
  { id: "m3", icon: "coffee", title: "Fika", place: "Söder",
    startTime: Date.now() - 1 * DAY, host: "Moa", going: 2, myAnswer: "join",
    attendees: ["du", "Moa"],
    reports: [], delays: {} },              // on time      -> +1
  { id: "m4", icon: "bowling", title: "Bowling", place: "Gärdet",
    startTime: Date.now() - 2 * DAY, host: "Erik", going: 5, myAnswer: "join",
    attendees: ["du", "Moa", "Erik"],
    reports: [{ from: "Moa", about: "du" }], delays: {} },   // late -> -1
  { id: "m5", icon: "clapperboard", title: "Cinema", place: "Rival",
    startTime: Date.now() - 3 * DAY, host: "Erik", going: 3, myAnswer: "join",
    attendees: ["du", "Erik"],
    reports: [{ from: "Erik", about: "du" }], delays: { du: 8 } },   // late, SL delay -> 0
];

// Mock data, the user's "friends". lastInteraction = when you last did something together
const hour = 60 * 60 * 1000;

export const mockFriends = [
  { username: "Ash", friendCode: "AS-1027", rep: 97, lastInteraction: Date.now() - 50 * hour },
  { username: "Thermite", friendCode: "TH-4410", rep: 91, lastInteraction: Date.now() - 2 * hour },
  { username: "Mute", friendCode: "MU-3308", rep: 88, lastInteraction: Date.now() - 120 * hour },
  { username: "Valkyrie", friendCode: "VA-7731", rep: 84, lastInteraction: Date.now() - 30 * hour },
  { username: "Jäger", friendCode: "JA-2209", rep: 79, lastInteraction: Date.now() - 5 * hour },
  { username: "Sledge", friendCode: "SL-5512", rep: 73, lastInteraction: Date.now() - 200 * hour },
  { username: "Caveira", friendCode: "CA-6680", rep: 66, lastInteraction: Date.now() - 75 * hour },
  { username: "Thatcher", friendCode: "TC-1945", rep: 58, lastInteraction: Date.now() - 1 * hour },
  { username: "Doc", friendCode: "DO-0042", rep: 51, lastInteraction: Date.now() - 300 * hour },
  { username: "Tachanka", friendCode: "TA-1337", rep: 12, lastInteraction: Date.now() - 90 * hour },
];

// Mock data, incoming friend requests. friends = the requester's own friends, used for mutual friends
export const mockFriendRequests = [
  { username: "Bandit", friendCode: "BA-8020", rep: 71, friends: ["Jäger", "Mute", "Kapkan", "Smoke"] },
  { username: "Kapkan", friendCode: "KA-3141", rep: 45, friends: ["Tachanka", "Glaz", "Bandit"] },
  { username: "Twitch", friendCode: "TW-3301", rep: 74, friends: ["Ash", "Thermite", "Doc", "Montagne"] },
  { username: "Rook", friendCode: "RO-1132", rep: 90, friends: ["Montagne", "Lion"] },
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
  { username: "Montagne", friendCode: "MO-1802", rep: 58 },
  { username: "Fuze", friendCode: "FU-6603", rep: 41 },
  { username: "Blitz", friendCode: "BL-4404", rep: 66 },
  { username: "IQ", friendCode: "IQ-1005", rep: 88 },
  { username: "Buck", friendCode: "BU-2706", rep: 61 },
  { username: "Blackbeard", friendCode: "BB-9907", rep: 52 },
  { username: "Capitão", friendCode: "CP-5508", rep: 57 },
  { username: "Jackal", friendCode: "JC-7709", rep: 79 },
  { username: "Ying", friendCode: "YI-1210", rep: 64 },
  { username: "Zofia", friendCode: "ZO-4411", rep: 83 },
  { username: "Dokkaebi", friendCode: "DK-3112", rep: 71 },
  { username: "Lion", friendCode: "LI-8213", rep: 35 },
  { username: "Finka", friendCode: "FI-6114", rep: 68 },
  { username: "Maverick", friendCode: "MV-9015", rep: 77 },
  { username: "Nomad", friendCode: "NO-2316", rep: 54 },
  { username: "Gridlock", friendCode: "GR-4517", rep: 46 },
  { username: "Nøkk", friendCode: "NK-7218", rep: 62 },
  { username: "Amaru", friendCode: "AM-3819", rep: 59 },
  { username: "Kali", friendCode: "KL-5620", rep: 73 },
  { username: "Iana", friendCode: "IA-1421", rep: 80 },
  { username: "Ace", friendCode: "AC-8822", rep: 85 },
  { username: "Zero", friendCode: "ZE-0023", rep: 70 },
  { username: "Flores", friendCode: "FL-6524", rep: 48 },
  { username: "Osa", friendCode: "OS-2925", rep: 56 },
  { username: "Grim", friendCode: "GM-7426", rep: 65 },
  { username: "Brava", friendCode: "BR-3627", rep: 75 },
  { username: "Ram", friendCode: "RA-9128", rep: 67 },
  { username: "Deimos", friendCode: "DE-6629", rep: 44 },
  { username: "Castle", friendCode: "CS-2130", rep: 53 },
  { username: "Pulse", friendCode: "PU-5531", rep: 72 },
  { username: "Frost", friendCode: "FR-4733", rep: 63 },
  { username: "Echo", friendCode: "EC-8334", rep: 58 },
  { username: "Mira", friendCode: "MI-2635", rep: 81 },
  { username: "Ela", friendCode: "EL-9736", rep: 50 },
  { username: "Vigil", friendCode: "VI-3437", rep: 69 },
  { username: "Alibi", friendCode: "AL-6238", rep: 42 },
  { username: "Clash", friendCode: "CL-1839", rep: 39 },
  { username: "Kaid", friendCode: "KD-7540", rep: 76 },
  { username: "Mozzie", friendCode: "MZ-4141", rep: 67 },
  { username: "Warden", friendCode: "WA-8642", rep: 51 },
  { username: "Goyo", friendCode: "GO-2343", rep: 57 },
  { username: "Wamai", friendCode: "WM-6944", rep: 74 },
  { username: "Oryx", friendCode: "OR-3545", rep: 60 },
  { username: "Melusi", friendCode: "ME-9246", rep: 86 },
  { username: "Aruni", friendCode: "AR-1747", rep: 78 },
  { username: "Thunderbird", friendCode: "TB-5348", rep: 70 },
  { username: "Thorn", friendCode: "TO-8049", rep: 55 },
  { username: "Azami", friendCode: "AZ-2650", rep: 82 },
  { username: "Fenrir", friendCode: "FE-7151", rep: 61 },
  { username: "Tubarão", friendCode: "TU-4352", rep: 47 },
  { username: "Sentry", friendCode: "SN-9953", rep: 52 },
];


// Mock data, users the user has blocked
export const mockBlockedUsers = [
  { username: "Glaz", friendCode: "GL-3141", rep: 38 },
  { username: "Maestro", friendCode: "MA-8008", rep: 29 },
];