import { doc, setDoc, deleteDoc, collection, onSnapshot } from "firebase/firestore";
import { db, registerLogoutCleanup } from "./FirestorePersistence";
import { distanceInMeters } from "./utilities";
import { isCoord } from "./RemoteDataPersistence";
import { locationTabs } from "./LocationTabsService";
import { isOver } from "./LiveMeetupModel";

const MEETUPS = "meetups";
const LIVE = "live"; // meetups/{meetupId}/live/{uid}, one document per member on the way
const RETRY_AFTER = 5000; // ms
const SHARE_ERROR = "Could not update shared location. Your last position may still be visible. Retrying automatically.";

// Members on the way to a meetup share where they are and when SL says they arrive.
// A listener keeps the open meetup's positions live, and a reaction writes my own.
export function connectLiveLocationToPersistence(model, watchFunction) {
    let unsubscribe = null;
    let retryTimer = null;
    let shared = null;
    let pending = new Set();
    let restored = false;
    let removing = new Map();
    const tabs = locationTabs(markerRemovedACB);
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
        return { meetupId, uid: model.user?.uid, ready: model.ready, coord: model.myLocation, eta: model.myEta(), now: model.now };
    }

    function markerRemovedACB() {
        written = null;
        myLiveChangedACB(myLiveACB());
    }

    function myLiveChangedACB(current, previous) {
        if (current) tabs.follow(current.meetupId && current.coord ? current : null);
        const mySession = session;

        // Stop can happen after a reload, before this tab has acquired GPS or written anything.
        const ended = previous?.meetupId && previous.meetupId !== current.meetupId && previous.uid === current.uid
            ? { meetupId: previous.meetupId, uid: previous.uid } : null;
        // An offline write ahead of Stop in the queue can outlive this page.
        if (ended) {
            rememberRemoval(ended);
            model.setSyncError("positions", "Removing your last shared position…");
        }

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
        tabs.follow(null);
        removing = new Map();
        session = {};
        queue = Promise.resolve();
        shared = null;
        pending = new Set();
        restored = false;
        written = null;
    }

    // Map switches can queue several removals before an offline write completes.
    // Remember meetup IDs only, never coordinates.
    function storedRemovals(uid, action, id) {
        const key = "btb.removePosition." + uid;
        const result = new Set();
        for (const storageName of ["localStorage", "sessionStorage"]) {
            try {
                const storage = window[storageName];
                if (!storage) continue;
                const saved = storage.getItem(key);
                const ids = new Set(saved?.startsWith("[") ? JSON.parse(saved) : saved ? [saved] : []);
                if (action === "load") {
                    for (const value of ids) {
                        if (typeof value === "string" && value && !value.includes("/")) result.add(value);
                    }
                } else if (action === "save") {
                    ids.add(id);
                    storage.setItem(key, JSON.stringify([...ids]));
                    break;
                } else if (ids.delete(id)) {
                    if (ids.size) storage.setItem(key, JSON.stringify([...ids]));
                    else storage.removeItem(key);
                }
            } catch {
                // In-memory retries still work if storage is unavailable.
            }
        }
        return result;
    }

    function rememberRemoval(target) {
        pending.add(target.meetupId);
        storedRemovals(target.uid, "save", target.meetupId);
    }

    function forgetRemoval(target) {
        pending.delete(target.meetupId);
        storedRemovals(target.uid, "clear", target.meetupId);
        if (!pending.size) model.clearSyncError("positions");
    }

    function retireMarker() {
        if (!shared) return;
        rememberRemoval(shared);
        shared = null;
        written = null;
    }

    async function removeMarker(target, mySession) {
        const lastTab = await tabs.canRemove(target);
        if (mySession !== session) return;
        if (lastTab || model.stoppedLocationIds?.includes(target.meetupId)) {
            await deleteDoc(doc(db, MEETUPS, target.meetupId, LIVE, target.uid));
            if (mySession !== session) return;
            tabs.removed(target);
        }
        forgetRemoval(target);
    }

    function removeOnce(id, mySession) {
        if (removing.has(id)) return removing.get(id);
        const target = { meetupId: id, uid: model.user.uid };
        const operations = removing;
        function finishedACB() {
            operations.delete(id);
        }
        const operation = removeMarker(target, mySession).finally(finishedACB);
        operations.set(id, operation);
        return operation;
    }

    async function logoutCleanupACB() {
        const mySession = session;
        model.stopTrip();
        tabs.follow(null);
        await queue;
        if (mySession !== session || !model.user) return;
        retireMarker();
        await Promise.all([...pending].map(id => removeOnce(id, mySession)));
    }

    // Allow unrelated meetups to sync even when a deletion is waiting for the network.
    async function retryRemovals(mySession) {
        if (!model.user || !model.ready || !pending.size) return;
        const attempts = [];
        for (const id of pending) {
            if (id === model.sharingMeetupId() && model.myLocation) continue;
            const attempt = removeOnce(id, mySession);
            function failedACB() {
                if (mySession === session) model.setSyncError("positions", SHARE_ERROR);
            }
            attempts.push(attempt.catch(failedACB));
        }
        if (!attempts.length) return;
        let timer;
        const timeout = new Promise(resolve => { timer = setTimeout(resolve, 1000); });
        await Promise.race([Promise.all(attempts), timeout]);
        clearTimeout(timer);
    }

    async function syncLiveACB(mySession) {
        if (mySession !== session) return;
        const meetupId = model.user && model.ready ? model.sharingMeetupId() : null;

        if (!restored && model.ready && model.user) {
            restored = true;
            for (const id of storedRemovals(model.user.uid, "load")) pending.add(id);
            if (pending.size) model.setSyncError("positions", "Removing your last shared position…");
        }

        // stopped sharing, or started a trip to another meetup
        if (shared && (shared.meetupId !== meetupId || shared.uid !== model.user?.uid || !model.myLocation)) {
            retireMarker();
        }
        await retryRemovals(mySession);
        if (mySession !== session) return;
        if (removing.has(meetupId)) await removing.get(meetupId);
        // a lot can change while waiting, then a newer sync is already in the queue
        if (mySession !== session || meetupId !== model.sharingMeetupId()) return;
        if (!meetupId || !model.myLocation) return;

        // written when I have moved 100 m, when SL changes my arrival, and at least every 2 minutes
        // so the others can tell that I am still sharing
        const eta = model.myEta();
        const moved = !written || distanceInMeters(model.myLocation, written.coord) >= 100;
        const old = !written || Date.now() - written.at >= 2 * 60 * 1000;
        if (!moved && !old && written.eta === eta && !pending.has(meetupId)) return;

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
        if (model.sharingMeetupId() === target.meetupId) forgetRemoval(target);
    }

    registerLogoutCleanup(logoutCleanupACB);
    watchFunction(userACB, userChangedACB);
    watchFunction(openMeetupACB, openMeetupChangedACB);
    watchFunction(myLiveACB, myLiveChangedACB);
}
