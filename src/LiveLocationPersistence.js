import { doc, setDoc, deleteDoc, collection, onSnapshot } from "firebase/firestore";
import { db, registerLogoutCleanup } from "./FirestorePersistence";
import { distanceInMeters } from "./utilities";
import { isCoord } from "./RemoteDataPersistence";
import { locationTabs } from "./LocationTabsService";
import { isOver } from "./LiveMeetupModel";

const MEETUPS = "meetups";
const LIVE = "live"; // meetups/{meetupId}/live/{uid}, one document per member on the way
const RETRY_AFTER = 5000; // ms
const SIGN_OUT_PAUSE = 30000; // ms, longer than signing out can take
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
    const tabs = locationTabs(markerRemovedACB, otherTabSigningOutACB);
    let written = null;
    let removals = 0; // how many times another tab has removed the marker
    let pausedUntil = 0; // another tab is signing out, sharing goes on after this if it failed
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

    function mySharingId() {
        return model.user && model.ready && Date.now() >= pausedUntil ? model.sharingMeetupId() : null;
    }

    // Runs on every GPS position and every tick, but only writes when something is worth sending
    function myLiveACB() {
        const meetupId = mySharingId();
        return { meetupId, uid: model.user?.uid, ready: model.ready, coord: model.myLocation, eta: model.myEta(meetupId), now: model.now };
    }

    function markerRemovedACB() {
        removals++;
        written = null;
        myLiveChangedACB(myLiveACB());
    }

    // The removal is sent after any write on its way, and is retried at the next login if it is too late
    // Returns a promise for the removals, null without any
    function otherTabSigningOutACB(uid) {
        if (model.user?.uid !== uid) return null;
        pausedUntil = Date.now() + SIGN_OUT_PAUSE;
        tabs.follow(null);
        retireMarker();
        const mySession = session;
        async function removeCB(meetupId) {
            const target = { meetupId, uid };
            try {
                await deleteDoc(markerDoc(target));
                if (mySession === session) forgetRemoval(target);
            } catch (error) {
                console.error("Could not remove the shared position:", error);
            }
        }
        return pending.size ? Promise.all([...pending].map(removeCB)) : null;
    }

    function markerDoc(target) {
        return doc(db, MEETUPS, target.meetupId, LIVE, target.uid);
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
            model.setRemovingPosition(true);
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
        pausedUntil = 0;
    }

    // Map switches can queue several removals before an offline write completes.
    // Each one has its own key, so tabs can't overwrite each other's removals.
    // Remember meetup IDs only, never coordinates.
    function removalPrefix(uid) {
        return "btb.removePosition." + JSON.stringify(uid) + ".";
    }

    // Run the callback for each storage that works, until it returns true.
    // In-memory retries still work if storage is unavailable.
    function eachStorage(callback) {
        for (const storageName of ["localStorage", "sessionStorage"]) {
            try {
                const storage = window[storageName];
                if (storage && callback(storage)) return;
            } catch {
                // Try the next one.
            }
        }
    }

    function isMeetupIdCB(id) {
        return typeof id === "string" && id !== "" && !id.includes("/");
    }

    // Older versions kept all removals of an account in one key, as one ID or a list
    function oldRemovals(storage, uid) {
        const saved = storage.getItem("btb.removePosition." + uid);
        if (!saved) return [];
        try {
            return (saved.startsWith("[") ? JSON.parse(saved) : [saved]).filter(isMeetupIdCB);
        } catch {
            return [];
        }
    }

    function loadRemovals(uid) {
        const result = new Set();
        const prefix = removalPrefix(uid);
        function loadCB(storage) {
            const old = oldRemovals(storage, uid);
            for (const id of old) result.add(id);
            for (let i = 0; i < storage.length; i++) {
                const key = storage.key(i);
                const id = key?.startsWith(prefix) ? key.slice(prefix.length) : null;
                if (isMeetupIdCB(id)) result.add(id);
            }
            // the old key is only removed when every ID has been saved in the new way
            for (const id of old) storage.setItem(prefix + id, "1");
            storage.removeItem("btb.removePosition." + uid);
        }
        eachStorage(loadCB);
        return result;
    }

    function rememberRemoval(target) {
        pending.add(target.meetupId);
        function saveCB(storage) {
            storage.setItem(removalPrefix(target.uid) + target.meetupId, "1");
            return true;
        }
        eachStorage(saveCB);
    }

    function forgetRemoval(target) {
        pending.delete(target.meetupId);
        function clearCB(storage) {
            storage.removeItem(removalPrefix(target.uid) + target.meetupId);
        }
        eachStorage(clearCB);
        if (pending.size) return;
        model.clearSyncError("positions");
        model.setRemovingPosition(false);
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
        // signing out ends sharing in the other tabs too
        if (lastTab || model.signingOut || model.stoppedLocationIds?.includes(target.meetupId)) {
            await deleteDoc(markerDoc(target));
            tabs.removed(target);
            if (mySession !== session) return;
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
        tabs.follow(null);
        const otherTabs = model.user && tabs.signingOut(model.user.uid);
        await queue;
        if (mySession !== session || !model.user) return;
        retireMarker();
        function removeCB(id) {
            return removeOnce(id, mySession);
        }
        await Promise.all([...pending].map(removeCB));
        await otherTabs;
    }

    // Allow unrelated meetups to sync even when a deletion is waiting for the network.
    async function retryRemovals(mySession) {
        if (!model.user || !model.ready || !pending.size) return;
        const attempts = [];
        for (const id of pending) {
            if (id === mySharingId() && model.myLocation) continue;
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
        const meetupId = mySharingId();

        if (!restored && model.ready && model.user) {
            restored = true;
            for (const id of loadRemovals(model.user.uid)) pending.add(id);
            if (pending.size) model.setRemovingPosition(true);
        }

        // stopped sharing, or switched to another meetup
        if (shared && (shared.meetupId !== meetupId || shared.uid !== model.user?.uid || !model.myLocation)) {
            retireMarker();
        }
        await retryRemovals(mySession);
        if (mySession !== session) return;
        if (removing.has(meetupId)) await removing.get(meetupId);
        // a lot can change while waiting, then a newer sync is already in the queue
        if (mySession !== session || meetupId !== mySharingId()) return;
        if (!meetupId || !model.myLocation) return;

        // written when I have moved 100 m, when SL changes my arrival, and at least every 2 minutes
        // so the others can tell that I am still sharing
        const eta = model.myEta(meetupId);
        const moved = !written || distanceInMeters(model.myLocation, written.coord) >= 100;
        const old = !written || Date.now() - written.at >= 2 * 60 * 1000;
        if (!moved && !old && written.eta === eta && !pending.has(meetupId)) return;

        const nextWritten = { coord: model.myLocation, eta: eta, at: Date.now() };
        const target = { meetupId: meetupId, uid: model.user.uid };
        shared = target;
        const removalsBefore = removals;
        await setDoc(markerDoc(target), {
            coord: model.myLocation,
            eta: eta,
            updatedAt: Date.now(),
        });
        if (shared !== target) return; // someone else logged in meanwhile
        // the marker may have been removed after this write reached Firestore, then it is written again
        written = removals === removalsBefore ? nextWritten : null;
        if (mySharingId() === target.meetupId) forgetRemoval(target);
    }

    registerLogoutCleanup(logoutCleanupACB);
    watchFunction(userACB, userChangedACB);
    watchFunction(openMeetupACB, openMeetupChangedACB);
    watchFunction(myLiveACB, myLiveChangedACB);
}
