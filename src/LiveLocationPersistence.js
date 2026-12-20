import { doc, setDoc, deleteDoc, collection, onSnapshot } from "firebase/firestore";
import { db, registerLogoutCleanup } from "./FirestorePersistence";
import { distanceInMeters } from "./utilities";
import { isCoord } from "./RemoteDataPersistence";
import { isOver } from "./LiveMeetupModel";

const MEETUPS = "meetups";
const LIVE = "live"; // meetups/{meetupId}/live/{uid}, one document per member on the way
const RETRY_AFTER = 5000; // ms
const SHARE_ERROR = "Could not update shared location. Your last position may still be visible. Please retry.";

// Members on the way to a meetup share where they are and when SL says they arrive.
// A listener keeps the open meetup's positions live, and a reaction writes my own.
export function connectLiveLocationToPersistence(model, watchFunction) {
    let unsubscribe = null;
    let retryTimer = null;
    let shared = null;
    let written = null;
    let session = {}; // replaced when the user changes, so old work can be recognized
    let queue = Promise.resolve(); // one write at a time, so a late write can't bring back a removed position

    // only those who are going may read the positions
    function openMeetupACB() {
        const meetup = model.user && model.ready && model.findMeetup(model.currentMeetupId);
        const isGoing = meetup && meetup.answers[model.user.uid] === "join" && !isOver(meetup, model.now);
        return isGoing ? meetup.id : null;
    }

    function openMeetupChangedACB(meetupId) {
        if (unsubscribe) unsubscribe();
        unsubscribe = null;
        clearTimeout(retryTimer);
        model.setMeetupLive([]);
        model.clearSyncError("positionsListener");
        if (meetupId) listen(meetupId, false);
    }

    // Firestore says no until my answer is saved, so the first error only leads to a new try
    function listen(meetupId, isRetry) {
        function listenErrorACB(error) {
            console.error("Could not read live positions from Firestore:", error);
            if (isRetry) model.setSyncError("positionsListener", "Live positions are disconnected. Trying to reconnect.");
            retryTimer = setTimeout(retryACB, RETRY_AFTER);
        }
        function retryACB() {
            listen(meetupId, true);
        }
        unsubscribe = onSnapshot(collection(db, MEETUPS, meetupId, LIVE), liveACB, listenErrorACB);
    }

    function liveACB(snapshot) {
        function toEntryCB(liveDoc) {
            return { ...liveDoc.data(), uid: liveDoc.id };
        }
        function hasCoordCB(entry) {
            return isCoord(entry.coord);
        }
        model.clearSyncError("positionsListener");
        model.setMeetupLive(snapshot.docs.map(toEntryCB).filter(hasCoordCB));
    }

    // Runs on every GPS position and every tick, but only writes when something is worth sending
    function myLiveACB() {
        const meetupId = model.user && model.ready ? model.sharingMeetupId() : null;
        return [meetupId, model.myLocation, model.myEta(), model.now];
    }

    function myLiveChangedACB() {
        const mySession = session;

        function syncCB() {
            return syncLiveACB(mySession);
        }
        function syncErrorACB(error) {
            console.error("Live location in Firestore failed:", error);
            if (mySession === session) model.setSyncError("positions", SHARE_ERROR); // not for someone else who has logged in since
        }
        queue = queue.then(syncCB).catch(syncErrorACB);
    }

    function userACB() {
        return model.user ? model.user.uid : null;
    }

    // A write that is still waiting for the network belongs to the old user and must not hold up the next one
    function userChangedACB() {
        session = {};
        queue = Promise.resolve();
        shared = null;
        written = null;
    }

    async function clearShared() {
        if (!shared) return;
        const removed = shared;
        await deleteDoc(doc(db, MEETUPS, removed.meetupId, LIVE, removed.uid));
        if (shared !== removed) return; // someone else logged in meanwhile
        shared = null;
        written = null;
        model.clearSyncError("positions");
    }

    async function logoutCleanupACB() {
        model.stopTrip();
        await queue;
        await clearShared();
    }

    async function syncLiveACB(mySession) {
        if (mySession !== session) return;
        const meetupId = model.user && model.ready ? model.sharingMeetupId() : null;

        // stopped sharing, or started a trip to another meetup
        if (shared && (shared.meetupId !== meetupId || shared.uid !== model.user?.uid || !model.myLocation)) {
            await clearShared();
        }
        // a lot can change while waiting, then a newer sync is already in the queue
        if (mySession !== session || meetupId !== model.sharingMeetupId()) return;
        if (!meetupId || !model.myLocation) return;

        // written when I have moved 100 m, when SL changes my arrival, and at least every 2 minutes
        // so the others can tell that I am still sharing
        const eta = model.myEta();
        const moved = !written || distanceInMeters(model.myLocation, written.coord) >= 100;
        const old = !written || Date.now() - written.at >= 2 * 60 * 1000;
        if (!moved && !old && written.eta === eta) return;

        const nextWritten = { coord: model.myLocation, eta: eta, at: Date.now() };
        const target = { meetupId: meetupId, uid: model.user.uid };
        shared = target;
        await setDoc(doc(db, MEETUPS, meetupId, LIVE, model.user.uid), {
            coord: model.myLocation,
            eta: eta,
            updatedAt: Date.now(),
        });
        if (shared !== target) return; // someone else logged in meanwhile
        written = nextWritten;
        model.clearSyncError("positions");
    }

    registerLogoutCleanup(logoutCleanupACB);
    watchFunction(userACB, userChangedACB);
    watchFunction(openMeetupACB, openMeetupChangedACB);
    watchFunction(myLiveACB, myLiveChangedACB);
}
