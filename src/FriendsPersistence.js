import { doc, setDoc, deleteDoc, collection, query, where, onSnapshot, writeBatch } from "firebase/firestore";
import { db } from "./FirestorePersistence";
import { isReadableUser } from "./RemoteDataPersistence";

const REQUESTS = "friendRequests";
const FRIENDSHIPS = "friendships";

export function connectFriendsToPersistence(model, watchFunction) {
    let unsubscribers = [];
    let remoteSent = [];
    let remoteIncoming = [];
    let remoteFriendships = [];

    function uidCB(user) {
        return user.uid;
    }

    function hasUidCB(user) {
        return Boolean(user.uid);
    }

    // only what other users are allowed to see
    function publicInfo(user) {
        return { uid: user.uid, username: user.username, friendCode: user.friendCode || "" };
    }

    function saveErrorACB(error) {
        console.error("Could not save friends to Firestore:", error);
    }

    function listenErrorACB(error) {
        console.error("Could not read friends from Firestore:", error);
    }

    function friendsErrorACB(error) {
        listenErrorACB(error);
        model.setSyncError("friendsListener", "Could not load your friends. Reload to try again.");
    }

    // Start listening when a user is logged in and their data is read, stop when they log out
    function loggedInUidACB() {
        return model.user && model.ready ? model.user.uid : null;
    }

    function loginChangedACB(uid) {
        stopListening();
        if (uid) startListening(uid);
    }

    function stopListening() {
        function unsubscribeCB(unsubscribe) {
            unsubscribe();
        }
        unsubscribers.forEach(unsubscribeCB);
        unsubscribers = [];
        remoteSent = [];
        remoteIncoming = [];
        remoteFriendships = [];
    }

    function startListening(uid) {
        const requests = collection(db, REQUESTS);
        const friendships = collection(db, FRIENDSHIPS);

        unsubscribers = [
            onSnapshot(query(requests, where("toUid", "==", uid)), incomingACB, listenErrorACB),
            onSnapshot(query(requests, where("fromUid", "==", uid)), sentACB, listenErrorACB),
            onSnapshot(query(friendships, where("uids", "array-contains", uid)), { includeMetadataChanges: true }, friendshipsACB, friendsErrorACB),
        ];
    }

    // Requests sent to me. Requests from blocked users are left out
    function incomingACB(snapshot) {
        function senderCB(requestDoc) {
            // fromUid is checked by the Firestore rules
            const { from, fromUid } = requestDoc.data();
            return { ...from, uid: fromUid, rep: model.friendReputations[fromUid] ?? null };
        }
        const blockedUids = model.blockedUsers.map(uidCB);
        function notBlockedCB(user) {
            return !blockedUids.includes(user.uid);
        }

        const senders = snapshot.docs.map(senderCB).filter(isReadableUser);
        remoteIncoming = senders.map(uidCB);
        model.setFriendRequests(senders.filter(notBlockedCB));
    }

    // Requests I have sent that are not answered yet
    function sentACB(snapshot) {
        function receiverCB(requestDoc) {
            return requestDoc.data().to;
        }

        const receivers = snapshot.docs.map(receiverCB);
        remoteSent = receivers.map(uidCB);
        model.setSentRequests(receivers);
    }

    function friendshipsACB(snapshot) {
        const me = model.user.uid;

        function toFriendshipCB(friendshipDoc) {
            const data = friendshipDoc.data();
            const otherUid = data.uids[0] === me ? data.uids[1] : data.uids[0];
            return { uid: otherUid, id: friendshipDoc.id, user: data.users?.[otherUid], createdAt: data.createdAt };
        }
        function isReadableCB(friendship) {
            return isReadableUser(friendship.user);
        }
        function toFriendCB(friendship) {
            return { ...friendship.user, uid: friendship.uid, rep: model.friendReputations[friendship.uid] ?? null, lastInteraction: friendship.createdAt };
        }

        remoteFriendships = snapshot.docs.map(toFriendshipCB).filter(isReadableCB);
        model.setFriends(remoteFriendships.map(toFriendCB));
        if (!snapshot.metadata.fromCache) model.setFriendsLoaded();
    }

    // Send and cancel: compare my sent requests in the model with what Firestore has
    function sentUidsACB() {
        return model.sentRequests.map(uidCB).join(",");
    }

    function syncSentACB() {
        if (!loggedInUidACB()) return;
        const me = model.user.uid;
        const sentUids = model.sentRequests.map(uidCB);

        function isNewCB(user) {
            return !remoteSent.includes(user.uid);
        }
        function sendCB(user) {
            remoteSent = [...remoteSent, user.uid];
            setDoc(doc(db, REQUESTS, me + "_" + user.uid), {
                fromUid: me,
                toUid: user.uid,
                from: publicInfo(model.profile),
                to: publicInfo(user),
                createdAt: Date.now(),
            }).catch(saveErrorACB);
        }

        function isCancelledCB(uid) {
            return !sentUids.includes(uid);
        }
        function cancelCB(uid) {
            function isOtherCB(other) {
                return other !== uid;
            }
            remoteSent = remoteSent.filter(isOtherCB);
            deleteDoc(doc(db, REQUESTS, me + "_" + uid)).catch(saveErrorACB);
        }

        model.sentRequests.filter(hasUidCB).filter(isNewCB).forEach(sendCB);
        remoteSent.filter(isCancelledCB).forEach(cancelCB);
    }

    // Accept, decline, remove and block: compare my requests and friends in the model with what Firestore has
    function requestsAndFriendsACB() {
        return model.friendRequests.map(uidCB).join(",") + "|" + model.friends.map(uidCB).join(",");
    }

    function syncRequestsAndFriendsACB() {
        if (!loggedInUidACB()) return;
        const me = model.user.uid;
        const requestUids = model.friendRequests.map(uidCB);
        const friendUids = model.friends.map(uidCB);

        function isAnsweredCB(uid) {
            return !requestUids.includes(uid);
        }
        function answerCB(uid) {
            function isOtherCB(other) {
                return other !== uid;
            }
            function isFriendCB(friend) {
                return friend.uid === uid;
            }
            remoteIncoming = remoteIncoming.filter(isOtherCB);

            const id = uid + "_" + me;
            const batch = writeBatch(db);
            const friend = model.friends.find(isFriendCB);
            if (friend) {
                remoteFriendships = [...remoteFriendships, { uid: uid, id: id }];
                batch.set(doc(db, FRIENDSHIPS, id), {
                    uids: [uid, me],
                    users: { [uid]: publicInfo(friend), [me]: publicInfo(model.profile) },
                    createdAt: Date.now(),
                });
            }
            batch.delete(doc(db, REQUESTS, id));
            batch.commit().catch(saveErrorACB);
        }

        function isRemovedCB(friendship) {
            return !friendUids.includes(friendship.uid);
        }
        function removeCB(friendship) {
            function isOtherCB(other) {
                return other.id !== friendship.id;
            }
            remoteFriendships = remoteFriendships.filter(isOtherCB);
            deleteDoc(doc(db, FRIENDSHIPS, friendship.id)).catch(saveErrorACB);
        }

        remoteIncoming.filter(isAnsweredCB).forEach(answerCB);
        remoteFriendships.filter(isRemovedCB).forEach(removeCB);
    }

    watchFunction(loggedInUidACB, loginChangedACB);
    watchFunction(sentUidsACB, syncSentACB);
    watchFunction(requestsAndFriendsACB, syncRequestsAndFriendsACB);
}