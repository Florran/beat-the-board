import { observer } from "mobx-react-lite";
import { feedItems, canPostInFeed, canUseQuickMessages, cleanFeedText, FEED_MAX, FEED_WARN, QUICK_MESSAGES } from "../MeetupFeedModel";
import { MeetupFeedView } from "../views/MeetupFeedView";

const MeetupFeed = observer(
  function MeetupFeedRenderer(props) {
    const meetup = props.model.findMeetup(props.model.currentMeetupId);
    if (!meetup) return null;

    const me = props.model.profile.uid;
    const now = props.model.now;
    const text = props.model.feedText;

    function textChangeACB(newText) {
      props.model.setFeedText(newText);
    }
    function sendACB() {
      props.model.sendFeedPost();
    }
    function quickACB(message) {
      props.model.sendFeedPost(message);
    }

    return (
      <MeetupFeedView
        items={feedItems(props.model.meetupFeed, meetup, me, now)}
        loading={!props.model.meetupFeedLoaded}
        open={canPostInFeed(meetup, me, now)}
        text={text}
        maxLength={FEED_MAX}
        showCount={text.length >= FEED_WARN}
        canSend={cleanFeedText(text) !== null}
        quickMessages={canUseQuickMessages(meetup, me, now) ? QUICK_MESSAGES : []}
        errors={[props.model.syncErrors.feedListener, props.model.feedSendError]}
        onTextChange={textChangeACB}
        onSend={sendACB}
        onQuick={quickACB}
      />
    );
  }
);

export { MeetupFeed };
