import { doc, getDoc, setDoc, updateDoc, arrayUnion, collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "./firestoreModel";

const MEETUPS = "meetups";
const SAVE_ERROR = "Could not save your meetup update. Check your connection and that your clock is right, then reload and try again.";

export function connectMeetupsToPersistence(model, watchFunction) {
    let unsubscribe = null;
    let remoteMeetups = []; // what Firestore last sent us

    function saveErrorACB(error) {
        console.error("Could not save meetup to Firestore:", error);
        model.setMeetupSyncError(SAVE_ERROR);
    }

    function savedACB() {
        model.clearMeetupSyncError(SAVE_ERROR);
    }

    function listenErrorACB(error) {
        console.error("Could not read meetups from Firestore:", error);
        model.setMeetupSyncError("Live updates are disconnected. Reload to reconnect.");
    }

    // Start listening when a user is logged in and their data is read, stop when they log out
    function loggedInUidACB() {
        return model.user && model.ready ? model.user.uid : null;
    }

    function loginChangedACB(uid) {
        if (unsubscribe) unsubscribe();
        unsubscribe = null;
        remoteMeetups = [];
        if (!uid) return;

        const myMeetups = query(collection(db, MEETUPS), where("members", "array-contains", uid));
        unsubscribe = onSnapshot(myMeetups, { includeMetadataChanges: true }, meetupsACB, listenErrorACB);
    }

    function meetupsACB(snapshot) {
        function toMeetupCB(meetupDoc) {
            return { ...meetupDoc.data(), id: meetupDoc.id };
        }

        remoteMeetups = snapshot.docs.map(toMeetupCB);
        model.setPersistedMeetups(remoteMeetups, !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites);
    }

    function meetupsChangedACB() {
        return model.meetups;
    }

    // writes what the user changed in the model to Firestore
    function syncMeetupsACB() {
        if (!loggedInUidACB()) return;
        const me = model.user.uid;

        function syncMeetupCB(meetup) {
            function isSameMeetupCB(other) {
                return other.id === meetup.id;
            }
            const remote = remoteMeetups.find(isSameMeetupCB);
            const meetupRef = doc(db, MEETUPS, meetup.id);

            if (!remote) {
                setDoc(meetupRef, meetup).then(savedACB).catch(saveErrorACB);
                return;
            }

            function isMyNewReportCB(report) {
                function isSameReportCB(other) {
                    return other.from === report.from && other.about === report.about;
                }
                return report.from === me && !remote.reports.find(isSameReportCB);
            }

            // only my own fields, so two members answering at once don't overwrite each other
            const changes = {};
            const myProgress = meetup.progress?.[me];
            if (myProgress && JSON.stringify(myProgress) !== JSON.stringify(remote.progress?.[me])) changes["progress." + me] = myProgress;
            if (meetup.host === me && meetup.finishedAt && !remote.finishedAt) changes.finishedAt = meetup.finishedAt;
            if (meetup.answers[me] !== remote.answers[me]) changes["answers." + me] = meetup.answers[me];
            if (meetup.delays[me] !== remote.delays[me]) changes["delays." + me] = meetup.delays[me];
            const newReports = meetup.reports.filter(isMyNewReportCB);
            if (newReports.length > 0) changes.reports = arrayUnion(...newReports);

            if (Object.keys(changes).length > 0) updateDoc(meetupRef, changes).then(savedACB).catch(saveErrorACB);
        }

        model.meetups.forEach(syncMeetupCB);
        remoteMeetups = model.meetups; // so nothing is written twice
    }

    function joinCodeACB() {
        return model.joinCode;
    }

    // the listener above picks up the meetup once I am a member
    function joinCodeChangedACB(code) {
        if (!code) return;
        const me = model.user.uid;
        const meetupRef = doc(db, MEETUPS, code);

        function joinedACB() {
            model.finishJoin({ type: "success", text: "You joined the meetup" });
        }

        function meetupFoundACB(snapshot) {
            if (!snapshot.exists()) {
                model.finishJoin({ type: "error", text: "No meetup with that code" });
                return;
            }
            if (snapshot.data().startTime < Date.now()) {
                model.finishJoin({ type: "error", text: "That meetup has already started" });
                return;
            }
            return updateDoc(meetupRef, {
                members: arrayUnion(me),
                ["names." + me]: model.profile.username,
                ["answers." + me]: "join",
            }).then(joinedACB);
        }

        function joinErrorACB(error) {
            console.error("Could not join meetup:", error);
            model.finishJoin({ type: "error", text: "Could not join the meetup" });
        }

        getDoc(meetupRef).then(meetupFoundACB).catch(joinErrorACB);
    }

    watchFunction(loggedInUidACB, loginChangedACB);
    watchFunction(meetupsChangedACB, syncMeetupsACB);
    watchFunction(joinCodeACB, joinCodeChangedACB);
}
