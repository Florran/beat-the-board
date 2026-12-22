import { Sharing } from "./SharingPresenter";
import { observer } from "mobx-react-lite";
import { HomeHeaderView } from "../views/HomeHeaderView";
import { mapLayout, tripStatusText, pendingInvites, pastMeetups, upcomingMeetups, nextMeetup, cancelledMeetups } from "../utilities";
import { hasArrived } from "../LiveMeetupModel";
import { InvitesView } from "../views/InvitesView";
import { CancelledMeetupsView } from "../views/CancelledMeetupsView";
import { PastMeetupsView } from "../views/PastMeetupsView";
import { Reputation } from "./ReputationPresenter";
import { reputationChange } from "../ReputationModel";
import { NextMeetupView } from "../views/NextMeetupView";
import { SuspenseView } from "../views/SuspenseView";
import { UpcomingMeetupsView } from "../views/UpcomingMeetupsView";
import { ErrorsView } from "../views/ErrorsView";
import { JoinMeetupView } from "../views/JoinMeetupView";
import { PageLayoutView } from "../views/PageLayoutView";
import { HomeAside } from "./HomeAsidePresenter";

const Home = observer(
  function HomeRenderer(props) {
    if (!props.model.profile) return null;

    function answerInviteACB(meetupId, answer) {
      props.model.answerInvite(meetupId, answer);

    }

    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }

    function toggleUpcomingACB() {
      props.model.toggleUpcomingExpanded();
    }

    function togglePastACB() {
      props.model.togglePastExpanded();
    }

    function joinCodeTextACB(text) {
      props.model.setJoinCodeText(text);
    }

    function joinMeetupACB() {
      props.model.joinMeetup();
    }

    const me = props.model.profile.uid;
    const invites = pendingInvites(props.model.meetups, props.model.now, me);
    const cancelled = cancelledMeetups(props.model.meetups, props.model.now, me);
    const past = pastMeetups(props.model.meetups, props.model.now, me);
    function withReputationCB(meetup) {
      return { ...meetup, reputation: reputationChange(meetup, props.model.now, me) };
    }
    const pastWithReputation = past.map(withReputationCB);

    const next = nextMeetup(props.model.meetups, props.model.now, me);
    function isNotNextCB(meetup) {
      return meetup.id !== next.id;
    }
    // the next meetup already has its own card
    const upcoming = upcomingMeetups(props.model.meetups, props.model.now, me).filter(isNotNextCB);
    const tripState = props.model.nextTripPromiseState;
    const arrived = next && hasArrived(next, me);
    const trip = arrived ? null : props.model.chosenTrip();
    const progress = props.model.progressFor(trip);
    const { meetups, meetupsListener, reputation, positions, sharingPreference } = props.model.syncErrors;

    return (
      <PageLayoutView aside={<HomeAside model={props.model} />}>
        <HomeHeaderView username={props.model.profile.username} />
        <Sharing model={props.model} />
        <Reputation model={props.model} />
        <ErrorsView errors={[meetups, meetupsListener, reputation, positions, sharingPreference]} />
        {cancelled.length > 0 && (
          <CancelledMeetupsView
            meetups={cancelled}
            me={me}
            unsentIds={props.model.unsentMeetupIds}
            onMeetupSelect={meetupSelectACB}
          />
        )}
        {/* without a trip, e.g. when SL found none, the meetup is still shown */}
        {next && (props.model.tripOptions || arrived || !tripState.promise || tripState.error
          ? <NextMeetupView
              meetup={next}
              trip={trip}
              tripProblem={arrived ? null : props.model.tripProblem()}
              status={tripStatusText(trip, progress, props.model.now)}
              layout={trip && mapLayout(next, progress)}
              hasRoute={!!next.coord && !arrived}
              onMeetupSelect={meetupSelectACB}
            />
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
        {invites.length > 0 && <InvitesView invites={invites} onAnswer={answerInviteACB} />}
        {upcoming.length > 0 && (
          <UpcomingMeetupsView
            meetups={upcoming}
            expanded={props.model.upcomingExpanded}
            onToggleExpanded={toggleUpcomingACB}
            onMeetupSelect={meetupSelectACB}
          />
        )}
        <JoinMeetupView
          text={props.model.joinCodeText}
          joining={!!props.model.joinCode}
          message={props.model.joinMessage || props.model.leaveMessage()}
          onTextChange={joinCodeTextACB}
          onJoin={joinMeetupACB}
        />
        {past.length > 0 && (
          <PastMeetupsView
            meetups={pastWithReputation}
            expanded={props.model.pastExpanded}
            onToggleExpanded={togglePastACB}
            onMeetupSelect={meetupSelectACB}
          />
        )}
      </PageLayoutView>
    )
  }
);

export { Home };
