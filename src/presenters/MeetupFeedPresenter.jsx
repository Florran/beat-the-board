import { observer } from "mobx-react-lite";
import { feedItems, canReadFeed, canPostInFeed, canUseQuickMessages, cleanFeedText, FEED_MAX, FEED_WARN, QUICK_MESSAGES } from "../MeetupFeedModel";
import { MeetupFeedView } from "../views/MeetupFeedView";

const MeetupFeed = observer(
  function MeetupFeedRenderer(props) {
    const meetup = props.model.findMeetup(props.model.currentMeetupId);
    const me = props.model.profile?.uid;
    if (!meetup || !canReadFeed(meetup, me)) return null;

    const now = props.model.now;
    const text = props.model.feedText;
    const canSend = props.model.canSendFeedPost(meetup);

    function textChangeACB(newText) {
      props.model.setFeedText(newText);
    }
    function sendACB() {
      props.model.sendFeedPost();
    }
    function quickACB(message) {
      props.model.sendFeedPost(message);
    }

    function retryACB(id) {
      props.model.retryFeedPost(id);
    }
    function removeACB(id) {
      props.model.removeFailedFeedPost(id);
    }
    function isHereCB(request) {
      return request.meetupId === meetup.id;
    }

    return (
      <MeetupFeedView
        items={feedItems(props.model.meetupFeed, meetup, me, now)}
        loading={!props.model.meetupFeedLoaded}
        saved={props.model.isChatOpen(meetup.id)}
        failed={props.model.failedFeedPosts.filter(isHereCB)}
        open={canPostInFeed(meetup, me, now)}
        text={text}
        maxLength={FEED_MAX}
        showCount={text.length >= FEED_WARN}
        canSend={canSend && cleanFeedText(text) !== null}
        canRetry={canSend}
        quickMessages={canSend && canUseQuickMessages(meetup, me, now) ? QUICK_MESSAGES : []}
        error={props.model.syncErrors.feedListener}
        onTextChange={textChangeACB}
        onSend={sendACB}
        onQuick={quickACB}
        onRetry={retryACB}
        onRemove={removeACB}
      />
    );
  }
);

export { MeetupFeed };
