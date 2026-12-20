import { observer } from "mobx-react-lite";
import { meetupPhase, participants, canCheckIn, canFinish, canCancel, canLeave, hasArrived } from "../LiveMeetupModel";
import { nextMeetup, mapBounds, tripStartPoint, sharedPositions, goingPeople } from "../utilities";
import { reportedBy, reputationChange } from "../reputation";
import { canReadFeed } from "../MeetupFeedModel";
import { PageLayoutView } from "../views/PageLayoutView";
import { NothingChosenView } from "../views/NothingChosenView";
import { MapView } from "../views/MapView";
import { MeetupHeaderView } from "../views/MeetupHeaderView";
import { MeetupLiveView } from "../views/MeetupLiveView";
import { MeetupGoingView } from "../views/MeetupGoingView";
import { MeetupResultsView } from "../views/MeetupResultsView";
import { Route } from "./RoutePresenter";
import { MeetupFeed } from "./MeetupFeedPresenter";
import { MeetupCancelledView } from "../views/MeetupCancelledView";
import { NotGoingView } from "../views/NotGoingView";
import { ExitMeetupView } from "../views/ExitMeetupView";

const Meetup = observer(
  function MeetupRenderer(props) {
    const meetup = props.model.findMeetup(props.model.currentMeetupId);
    if (!meetup) return <NothingChosenView page="meetup" />;

    function reportLateACB(uid) {
      props.model.reportLate(meetup.id, uid);
    }
    function checkInACB() {
      props.model.checkIn(meetup.id);
    }
    function finishACB() {
      props.model.finishMeetup(meetup.id);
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

    const me = props.model.profile.uid;
    const now = props.model.now;
    const phase = meetupPhase(meetup, now);
    const { meetups, meetupsListener, positions, positionsListener } = props.model.syncErrors;

    const over = phase === "finished" || phase === "cancelled";
    const feed = canReadFeed(meetup, me) && <MeetupFeed model={props.model} />;
    const results = phase === "finished" && meetupResults(meetup, now);

    // Past meetups only show the venue, never today's start or live positions.
    const isNext = !over && nextMeetup(props.model.meetups, now, me)?.id === meetup.id;
    const trip = isNext && !hasArrived(meetup, me) ? props.model.chosenTrip() : null;
    const start = over ? null : props.model.startCoord() || tripStartPoint(trip);
    const live = over ? [] : sharedPositions(props.model.meetupLive, meetup, me, now);
    const aside = isNext ? <Route model={props.model} besideMeetup /> : feed;

    return (
      <PageLayoutView aside={aside} stackOnMobile={!isNext}>
        <MeetupHeaderView
          key={meetup.id}
          meetup={meetup}
          phase={phase}
          result={results && results.find(person => person.uid === me)}
          trip={trip}
          now={now}
          copied={props.model.copyAttempt?.copied}
          onCopy={copyJoinCodeACB}
        />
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
            people={results}
            me={me}
            reported={reportedBy(meetup, me)}
            onReportLate={reportLateACB}
            errors={[meetups, meetupsListener, positions]}
          />
        )}
        {meetup.coord && (
          <MapView
            place={{ name: meetup.place, coord: meetup.coord }}
            start={start}
            legs={trip ? trip.legs : []}
            bounds={mapBounds(meetup, trip, start, live)}
            people={live}
          />
        )}
        {!over && (meetup.liveEnabled ? (
          <MeetupLiveView
            phase={phase}
            people={participants(meetup, now)}
            me={me}
            host={meetup.host}
            canCheckIn={canCheckIn(meetup, me, now)}
            waitingToCheckIn={phase === "planned" && meetup.answers[me] === "join" && !hasArrived(meetup, me)}
            canFinish={canFinish(meetup, me, now)}
            waitingToFinish={phase === "live" && meetup.host === me}
            onCheckIn={checkInACB}
            onFinish={finishACB}
            errors={[meetups, meetupsListener, positions, positionsListener, props.model.liveEtaError]}
          />
        ) : (
          <MeetupGoingView meetup={meetup} me={me} />
        ))}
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
        {isNext && feed}
      </PageLayoutView>
    );
  }
);

function meetupResults(meetup, now) {
  function resultCB(person) {
    const change = reputationChange(meetup, now, person.uid);
    return {
      ...person,
      arrivedAt: meetup.progress?.[person.uid]?.arrivedAt,
      rep: meetup.repOn === false ? "No rep" : (change > 0 ? "+" : "") + change + " rep",
    };
  }

  function arrivalOrderCB(a, b) {
    return (a.arrivedAt ?? Infinity) - (b.arrivedAt ?? Infinity);
  }

  return goingPeople(meetup).map(resultCB).sort(arrivalOrderCB);
}

export { Meetup };
