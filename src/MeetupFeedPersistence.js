import { collection, doc, setDoc, query, orderBy, limitToLast, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "./FirestorePersistence";
import { remoteFeedPost } from "./MeetupFeedModel";

const MEETUPS = "meetups";
const FEED = "feed"; 
const FEED_SIZE = 50; 

// The chat of the open meetup is read live, and a reaction posts what the user sends
export function connectMeetupFeedToPersistence(model, watchFunction) {
  let unsubscribe = null;

  function openMeetupACB() {
    // Firestore refuses the chat, and ends the listener, until it knows that I am a member
    return model.user && model.ready && model.isChatOpen(model.currentMeetupId) ? model.currentMeetupId : null;
  }

  function openMeetupChangedACB(meetupId) {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
    model.setMeetupFeed([], false);
    model.clearSyncError("feedListener");
    if (!meetupId) return;

    let loaded = false; 

    function feedACB(snapshot) {
      function toPostCB(postDoc) {
        return remoteFeedPost(postDoc.id, postDoc.data({ serverTimestamps: "estimate" }), postDoc.metadata.hasPendingWrites);
      }
      function isPostCB(post) {
        return post !== null;
      }
      loaded = loaded || !snapshot.metadata.fromCache;
      model.setMeetupFeed(snapshot.docs.map(toPostCB).filter(isPostCB), loaded);
    }

    function listenErrorACB(error) {
      function isSentCB(post) {
        return !post.pending;
      }
      console.error("Could not read the meetup chat from Firestore:", error);
      model.setMeetupFeed(model.meetupFeed.filter(isSentCB), loaded); // nothing tells us any more if a pending one was sent
      model.setSyncError("feedListener", "The chat is disconnected. Reload to reconnect.");
    }

    const feed = query(collection(db, MEETUPS, meetupId, FEED), orderBy("createdAt"), limitToLast(FEED_SIZE));
    unsubscribe = onSnapshot(feed, { includeMetadataChanges: true }, feedACB, listenErrorACB);
  }

  function postRequestACB() {
    return model.feedPostRequest;
  }

  // Not waited for: offline the write only finishes when the connection is back,
  // and the chat shows the message as pending meanwhile
  function postRequestedACB(request) {
    if (!request) return;

    function sendErrorACB(error) {
      console.error("Could not post in the meetup chat:", error);
      if (model.user?.uid === request.uid) model.feedPostFailed(request);
    }

    const post = doc(collection(db, MEETUPS, request.meetupId, FEED));
    setDoc(post, { from: request.uid, text: request.text, createdAt: serverTimestamp() }).catch(sendErrorACB);
  }

  watchFunction(openMeetupACB, openMeetupChangedACB);
  watchFunction(postRequestACB, postRequestedACB);
}
