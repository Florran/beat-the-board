import { doc, getDoc, setDoc, updateDoc, arrayUnion, deleteField, collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "./FirestorePersistence";
import { isReadableMeetup, repairedMeetup } from "./RemoteDataPersistence";
import { canShareProgress } from "./LiveMeetupModel";
import { canReadFeed } from "./MeetupFeedModel";

const MEETUPS = "meetups";
const SAVE_ERROR = "Could not save your meetup update. Check your connection and that your clock is right, then reload and try again.";

export function connectMeetupsToPersistence(model, watchFunction) {
    let unsubscribe = null;
    let remoteMeetups = []; // what Firestore last sent us

    let cancelledIds = []; // the cancelled meetups according to Firestore
    let failedSaves = new Set(); // a new set for every login, so a late answer can't reach the next user

    function forgetFailed(saves) {
        function removeCB(save) {
            failedSaves.delete(save);
        }
        if (failedSaves.size === 0) return;
        saves.forEach(removeCB);
        if (failedSaves.size === 0) model.clearSyncError("meetups");
    }

    // a save that lost the race against a cancellation no longer matters
    function forgetCancelled() {
        function isCancelledCB(save) {
            return cancelledIds.includes(save.split(" ")[0]); // a save starts with the meetup's id
        }
        forgetFailed([...failedSaves].filter(isCancelledCB));
    }

    function etaSave(meetup) {
        return meetup.id + " eta"; // the ETA and its delay belong together
    }

    // The error stays until everything that failed is saved, a new ETA must not hide a failed check-in.
    // done is what no longer matters once this is saved
    function watchSave(promise, saves, done = saves) {
        const failed = failedSaves;

        function addCB(save) {
            failed.add(save);
        }
        function savedACB() {
            if (failed === failedSaves) forgetFailed(done);
        }
        function saveErrorACB(error) {
            console.error("Could not save meetup to Firestore:", error);
            if (failed !== failedSaves) return;
            saves.forEach(addCB);
            model.setSyncError("meetups", SAVE_ERROR);
            forgetCancelled();
        }
        promise.then(savedACB).catch(saveErrorACB);
    }

    function listenErrorACB(error) {
        console.error("Could not read meetups from Firestore:", error);
        model.setSyncError("meetupsListener", "Live updates are disconnected. Reload to reconnect.");
    }

    // Start listening when a user is logged in and their data is read, stop when they log out
    function loggedInUidACB() {
        return model.user && model.ready ? model.user.uid : null;
    }

    function loginChangedACB(uid) {
        if (unsubscribe) unsubscribe();
        unsubscribe = null;
        remoteMeetups = [];
        cancelledIds = [];
        failedSaves = new Set();
        if (!uid) return;

        const myMeetups = query(collection(db, MEETUPS), where("members", "array-contains", uid));
        unsubscribe = onSnapshot(myMeetups, { includeMetadataChanges: true }, meetupsACB, listenErrorACB);
    }

    function meetupsACB(snapshot) {
        function toMeetupCB(meetupDoc) {
            return { ...meetupDoc.data(), id: meetupDoc.id };
        }
        function toIdCB(meetupDoc) {
            return meetupDoc.id;
        }
        // once the server has let me in, later changes of the meetup don't matter until I leave
        function isChatOpenCB(meetupDoc) {
            return isReadableMeetup(meetupDoc.data()) && canReadFeed(meetupDoc.data(), model.user?.uid)
                && (!meetupDoc.metadata.hasPendingWrites || model.openChatIds.includes(meetupDoc.id));
        }

        remoteMeetups = snapshot.docs.map(toMeetupCB).filter(isReadableMeetup).map(repairedMeetup);
        function isCancelledCB(meetupDoc) {
            return meetupDoc.data().cancelledAt && !meetupDoc.metadata.hasPendingWrites;
        }
        function idCB(meetupDoc) {
            return meetupDoc.id;
        }
        function isUnsentCB(meetupDoc) {
            return meetupDoc.metadata.hasPendingWrites;
        }
        cancelledIds = snapshot.docs.filter(isCancelledCB).map(idCB);
        model.setUnsentMeetupIds(snapshot.docs.filter(isUnsentCB).map(idCB));
        forgetCancelled();

        // no ETA can be saved any more when I have arrived or the meetup is over
        function isOverCB(meetup) {
            return !canShareProgress(meetup, model.user?.uid, Date.now());
        }
        forgetFailed(remoteMeetups.filter(isOverCB).map(etaSave));
        model.setOpenChatIds(snapshot.docs.filter(isChatOpenCB).map(toIdCB));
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
                watchSave(setDoc(meetupRef, meetup), [meetup.id + " created"]);
                return;
            }

            // the host invites someone who said no again, one write per person so the rules can check it
            function isInvitedAgainCB(uid) {
                return remote.answers[uid] === "cant" && !(uid in meetup.answers);
            }
            function inviteAgainCB(uid) {
                watchSave(updateDoc(meetupRef, { ["answers." + uid]: deleteField() }), [meetup.id + " invite " + uid]);
            }
            if (meetup.host === me) Object.keys(remote.answers).filter(isInvitedAgainCB).forEach(inviteAgainCB);

            function isMyNewReportCB(report) {
                function isSameReportCB(other) {
                    return other.from === report.from && other.about === report.about;
                }
                return report.from === me && !remote.reports.find(isSameReportCB);
            }

            // only my own fields, so two members answering at once don't overwrite each other
            const changes = {};
            const myProgress = meetup.progress?.[me];
            let remoteProgress = remote.progress?.[me];
            // The rules only let 0 undo a check-in, and a new ETA can already have replaced it here, so it is sent first
            if (remoteProgress?.arrivedAt && !myProgress?.arrivedAt) {
                remoteProgress = { ...remoteProgress, arrivedAt: 0 };
                watchSave(updateDoc(meetupRef, { ["progress." + me]: remoteProgress }), [meetup.id + " undo check-in"]);
            }
            if (!myProgress && remoteProgress) changes["progress." + me] = deleteField();
            if (myProgress && JSON.stringify(myProgress) !== JSON.stringify(remoteProgress)) changes["progress." + me] = myProgress;
            if (meetup.host === me && meetup.finishedAt && !remote.finishedAt) changes.finishedAt = meetup.finishedAt;
            if (meetup.host === me && meetup.cancelledAt && !remote.cancelledAt) changes.cancelledAt = meetup.cancelledAt;
            if (meetup.answers[me] !== remote.answers[me]) changes["answers." + me] = meetup.answers[me];
            if (meetup.delays[me] !== remote.delays[me]) changes["delays." + me] = meetup.delays[me];
            // Write one field per voter so simultaneous votes don't replace each other.
            for (const [uid, request] of Object.entries(meetup.excuseRequests || {})) {
                const previous = remote.excuseRequests?.[uid];
                if (uid === me && !previous) {
                    changes["excuseRequests." + uid] = request;
                    changes.excuseUid = uid;
                } else if (previous && me in request.votes && !(me in previous.votes)) {
                    changes["excuseRequests." + uid + ".votes." + me] = request.votes[me];
                    changes.excuseUid = uid;
                }
            }
            // the same for the votes about check-ins, one is changed at a time
            const myLateVotes = meetup.lateVotes?.[me] || {};
            const savedLateVotes = remote.lateVotes?.[me] || {};
            for (const uid of Object.keys({ ...savedLateVotes, ...myLateVotes })) {
                if (myLateVotes[uid] === savedLateVotes[uid]) continue;
                changes["lateVotes." + me + "." + uid] = myLateVotes[uid] ?? deleteField();
                changes.lateVoteUid = uid;
            }
            const newReports = meetup.reports.filter(isMyNewReportCB);
            if (newReports.length > 0) changes.reports = arrayUnion(...newReports);

            function toSaveCB(field) {
                if (field === "progress." + me && myProgress?.arrivedAt) return checkIn;
                return field === "progress." + me || field === "delays." + me ? eta : meetup.id + " " + field;
            }
            const checkIn = meetup.id + " check-in";
            const eta = etaSave(meetup);
            const saves = Object.keys(changes).map(toSaveCB);
            const done = saves.includes(checkIn) ? [...saves, eta] : saves; // the check-in replaces the ETA and sends the delay again
            if (saves.length > 0) watchSave(updateDoc(meetupRef, changes), saves, done);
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
            if (snapshot.data().cancelledAt) {
                model.finishJoin({ type: "error", text: "That meetup is cancelled" });
                return;
            }
            if (snapshot.data().startTime < Date.now()) {
                model.finishJoin({ type: "error", text: "That meetup has already started" });
                return;
            }
            // someone who was invited or has left is still a member, then only the answer changes
            const isMember = snapshot.data().members.includes(me);
            const newMember = { members: arrayUnion(me), ["names." + me]: model.profile.username };
            return updateDoc(meetupRef, { ...(isMember ? {} : newMember), ["answers." + me]: "join" }).then(joinedACB);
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
