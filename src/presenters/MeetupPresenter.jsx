import { ErrorsView } from "../views/ErrorsView";
import { Sharing } from "./SharingPresenter";
import { observer } from "mobx-react-lite";
import { meetupPhase, canCheckIn, canUndoCheckIn, canFinish, canCancel, canLeave, hasArrived } from "../LiveMeetupModel";
import { mapLayout, tripStatusText, sharedPositions, declinedPeople } from "../utilities";
import { meetupResults, reportedBy } from "../ReputationModel";
import { canReadFeed } from "../MeetupFeedModel";
import { PageLayoutView } from "../views/PageLayoutView";
import { SuspenseView } from "../views/SuspenseView";
import { NothingChosenView } from "../views/NothingChosenView";
import { MapView } from "../views/MapView";
import { MeetupHeaderView } from "../views/MeetupHeaderView";
import { MeetupTripView } from "../views/MeetupTripView";
import { MeetupResultView } from "../views/MeetupResultView";
import { MeetupRulesView } from "../views/MeetupRulesView";
import { MeetupLiveView } from "../views/MeetupLiveView";
import { MeetupGoingView } from "../views/MeetupGoingView";
import { MeetupDeclinedView } from "../views/MeetupDeclinedView";
import { MeetupResultsView } from "../views/MeetupResultsView";
import { Route } from "./RoutePresenter";
import { MeetupFeed } from "./MeetupFeedPresenter";
import { MeetupCancelledView } from "../views/MeetupCancelledView";
import { NotGoingView } from "../views/NotGoingView";
import { ExitMeetupView } from "../views/ExitMeetupView";
import { arrivalRows, arrivalSummary } from "../LiveArrivalsModel";

const Meetup = observer(
  function MeetupRenderer(props) {
    const meetup = props.model.findMeetup(props.model.currentMeetupId);
    if (!meetup && props.model.currentMeetupId && !props.model.historyReady) {
      return <SuspenseView promise="loading" error={props.model.meetupsError()} />;
    }
    if (!meetup) return <NothingChosenView page="meetup" />;

    function selectLegACB(index) {
      props.model.selectLeg(index, meetup.id);
    }
    function requestExcuseACB(reason) {
      props.model.requestExcuse(meetup.id, reason);
    }
    function voteACB(uid, approve) {
      props.model.voteOnExcuse(meetup.id, uid, approve);
    }
    function reportLateACB(uid) {
      props.model.reportLate(meetup.id, uid);
    }
    function checkInACB() {
      props.model.checkIn(meetup.id);
    }
    function undoCheckInACB() {
      props.model.undoCheckIn(meetup.id);
    }
    function lateVoteACB(uid) {
      props.model.toggleLateVote(meetup.id, uid);
    }
    function finishACB() {
      props.model.finishMeetup(meetup.id);
    }
    function askFinishACB() {
      props.model.setMeetupToFinish(meetup.id);
    }
    function notFinishACB() {
      props.model.setMeetupToFinish(null);
    }
    function copyJoinCodeACB() {
      props.model.copyCode(meetup.id);
    }
    function askExitACB() {
      props.model.setMeetupToExit(meetup.id);
    }
    function stayACB() {
      props.model.setMeetupToExit(null);
    }
    function cancelMeetupACB() {
      props.model.cancelMeetup(meetup.id);
    }
    function joinACB() {
      props.model.answerInvite(meetup.id, "join");
    }
    function leaveACB() {
      props.model.leaveMeetup(meetup.id);
    }
    function inviteAgainACB(uid) {
      props.model.inviteAgain(meetup.id, uid);
    }

    const me = props.model.profile.uid;
    function isMeCB(person) {
      return person.uid === me;
    }
    const now = props.model.now;
    const phase = meetupPhase(meetup, now);
    const declined = phase === "planned" && meetup.host === me ? declinedPeople(meetup) : []; // only the host can invite again
    const { meetups, meetupsListener, positions, positionsListener } = props.model.syncErrors;

    const over = phase === "finished" || phase === "cancelled";
    const feed = canReadFeed(meetup, me) && <MeetupFeed model={props.model} />;
    const results = phase === "finished" && meetupResults(meetup, now, me);
    const myResult = results && results.find(isMeCB);

    // Past meetups only show the venue, never today's start or live positions.
    const hasRoute = !over && meetup.answers[me] === "join";
    const trip = hasRoute && !hasArrived(meetup, me) && props.model.routeFor(meetup.id).trip;
    const progress = props.model.progressFor(trip, meetup.id);
    const live = over ? [] : sharedPositions(props.model.meetupLive, meetup, me, now);
    const arrivals = arrivalRows(meetup, me, now, live);
    const aside = hasRoute ? <Route model={props.model} selectedMeetup besideMeetup /> : feed;

    return (
      <PageLayoutView aside={aside} stackOnMobile={!hasRoute}>
        <MeetupHeaderView
          key={meetup.id}
          meetup={meetup}
          phase={phase}
          now={now}
          copied={props.model.copyAttempt?.copied}
          onCopy={copyJoinCodeACB}
        >
          {hasRoute && !hasArrived(meetup, me) && meetup.coord && (
            <MeetupTripView trip={trip} status={tripStatusText(trip, progress, now)} />
          )}
          {myResult && <MeetupResultView meetup={meetup} result={myResult} />}
          {phase !== "cancelled" && <MeetupRulesView meetup={meetup} />}
        </MeetupHeaderView>
        <ErrorsView errors={[props.model.syncErrors.sharingPreference]} />
        <Sharing model={props.model} meetupId={meetup.id} />
        {phase === "cancelled" && (
          <MeetupCancelledView
            meetup={meetup}
            isHost={meetup.host === me}
            unsent={meetup.host === me && props.model.unsentMeetupIds.includes(meetup.id)}
            errors={[meetups, meetupsListener, positions]}
          />
        )}
        {results && (
          <MeetupResultsView
            meetup={meetup}
            results={results}
            me={me}
            reported={reportedBy(meetup, me)}
            onReportLate={reportLateACB}
            onRequestExcuse={requestExcuseACB}
            onVote={voteACB}
            onLateVote={lateVoteACB}
            errors={[meetups, meetupsListener, positions]}
          />
        )}
        {meetup.coord && (
          <MapView
            place={{ id: meetup.id, name: meetup.place, coord: meetup.coord }}
            layout={mapLayout(meetup, progress, over ? null : props.model.startCoord(meetup.id), live, me)}
            onSelectLeg={selectLegACB}
          />
        )}
        {!over && (meetup.liveEnabled ? (
          <MeetupLiveView
            phase={phase}
            people={arrivals}
            summary={arrivalSummary(arrivals, phase)}
            canCheckIn={canCheckIn(meetup, me, now)}
            waitingToCheckIn={phase === "planned" && meetup.answers[me] === "join" && !hasArrived(meetup, me)}
            canUndoCheckIn={canUndoCheckIn(meetup, me, now)}
            canFinish={canFinish(meetup, me, now)}
            waitingToFinish={phase === "live" && meetup.host === me}
            onCheckIn={checkInACB}
            onUndoCheckIn={undoCheckInACB}
            repOn={meetup.repOn !== false}
            askingToFinish={props.model.meetupToFinish === meetup.id}
            onAskFinish={askFinishACB}
            onStay={notFinishACB}
            onFinish={finishACB}
            onLateVote={lateVoteACB}
            errors={[meetups, meetupsListener, positions, positionsListener, props.model.liveEtaErrorFor(meetup.id)]}
          />
        ) : (
          <MeetupGoingView meetup={meetup} me={me} />
        ))}
        {declined.length > 0 && <MeetupDeclinedView people={declined} onInviteAgain={inviteAgainACB} />}
        {phase === "planned" && meetup.answers[me] !== "join" && <NotGoingView onJoin={joinACB} />}
        {(canCancel(meetup, me, now) || canLeave(meetup, me, now)) && (
          <ExitMeetupView
            isHost={meetup.host === me}
            joinCode={meetup.id}
            confirming={props.model.meetupToExit === meetup.id}
            onAsk={askExitACB}
            onCancelMeetup={cancelMeetupACB}
            onLeave={leaveACB}
            onStay={stayACB}
          />
        )}
        {hasRoute && feed}
      </PageLayoutView>
    );
  }
);

export { Meetup };
