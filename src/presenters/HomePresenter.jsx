import { observer } from "mobx-react-lite";
import { HomeHeaderView } from "../views/HomeHeaderView";
import { pendingInvites, pastMeetups } from "../utilities";
import { InvitesView } from "../views/InvitesView";
import { PastMeetupsView } from "../views/PastMeetupsView";
import { totalReputation, reputationChange } from "../reputation";
import { nextMeetup, upcomingMeetups } from "../utilities";
import { NextMeetupView } from "../views/NextMeetupView";
import { SuspenseView } from "../views/SuspenseView";
import { UpcomingMeetupsView } from "../views/UpcomingMeetupsView";

const Home = observer(
  function HomeRenderer(props) {
    if (!props.model.profile) return null;

    function answerInviteACB(meetupId, answer) {
      props.model.answerInvite(meetupId, answer);

    }

    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }

    function toggleExpandedACB() {
      props.model.toggleUpcomingExpanded();
    }

    const invites = pendingInvites(props.model.meetups);
    const past = pastMeetups(props.model.meetups, props.model.now);
    function withReputationCB(meetup) {
      return { ...meetup, reputation: reputationChange(meetup, props.model.now, props.model.profile.username) };
    }
    const pastWithReputation = past.map(withReputationCB);

    const next = nextMeetup(props.model.meetups, props.model.now);
    // Everything after the next meetup, which already has its own card
    const upcoming = upcomingMeetups(props.model.meetups, props.model.now).slice(1);
    const tripState = props.model.nextTripPromiseState;

    return (
      <>
        <HomeHeaderView
          username={props.model.profile.username}
          streak={props.model.profile.streak}
          rep={totalReputation(props.model.meetups, props.model.now, props.model.profile.username)}
        />
        {next && (tripState.data || !tripState.promise
          ? <NextMeetupView meetup={next} trip={tripState.data && tripState.data[0]} now={props.model.now} />
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
        {invites.length > 0 && <InvitesView invites={invites} onAnswer={answerInviteACB} />}
        {upcoming.length > 0 && (
          <UpcomingMeetupsView
            meetups={upcoming}
            expanded={props.model.upcomingExpanded}
            onToggleExpanded={toggleExpandedACB}
          />
        )}
        {past.length > 0 && <PastMeetupsView meetups={pastWithReputation} onMeetupSelect={meetupSelectACB} />}

      </>
    )
  }
);

export { Home };
