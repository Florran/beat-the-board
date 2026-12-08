import { observer } from "mobx-react-lite";
import { HomeHeaderView } from "../views/HomeHeaderView";
import { pendingInvites, pastMeetups } from "../utilities";
import { InvitesView } from "../views/InvitesView";
import { PastMeetupsView } from "../views/PastMeetupsView";
import { totalHonor, honorChange } from "../honor";
import { nextMeetup } from "../utilities"
import { NextMeetupView } from "../views/NextMeetupView";
import { SuspenseView } from "../views/SuspenseView";

const Home = observer(
  function HomeRenderer(props) {
    if (!props.model.profile) return null;

    function answerInviteACB(meetupId, answer) {
      props.model.answerInvite(meetupId, answer);

    }

    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }

    const invites = pendingInvites(props.model.meetups);
    const past = pastMeetups(props.model.meetups, props.model.now);
    function withHonorCB(meetup) {
      return { ...meetup, honor: honorChange(meetup, props.model.now, props.model.profile.username) };
    }
    const pastWithHonor = past.map(withHonorCB);

    const next = nextMeetup(props.model.meetups, props.model.now)
    const tripState = props.model.nextTripPromiseState;

    // Show only the loading dots until the next trip has loaded (or failed)
    if (next && !tripState.data && !tripState.error) {
      return <SuspenseView promise={tripState.promise} error={tripState.error} />;
    }

    return (
      <>
        <HomeHeaderView
          username={props.model.profile.username}
          streak={props.model.profile.streak}
          rep={totalHonor(props.model.meetups, props.model.now, props.model.profile.username)}
        />
        {next && (tripState.data || !tripState.promise
          ? <NextMeetupView meetup={next} trip={tripState.data && tripState.data[0]} now={props.model.now} />
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
        {invites.length > 0 && <InvitesView invites={invites} onAnswer={answerInviteACB} />}
        {past.length > 0 && <PastMeetupsView meetups={pastWithHonor} onMeetupSelect={meetupSelectACB} />}

      </>
    )
  }
);

export { Home };
