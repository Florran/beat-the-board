import { observer } from "mobx-react-lite";
import { meetupPhase, canCheckIn, canFinish, canCancel, canLeave, hasArrived } from "../LiveMeetupModel";
import { nextMeetup, mapBounds, tripStartPoint, sharedPositions } from "../utilities";
import { meetupResults, reportedBy } from "../reputation";
import { PageLayoutView } from "../views/PageLayoutView";
import { NothingChosenView } from "../views/NothingChosenView";
import { MapView } from "../views/MapView";
import { MeetupPlannedView } from "../views/MeetupPlannedView";
import { MeetupLiveView } from "../views/MeetupLiveView";
import { MeetupGoingView } from "../views/MeetupGoingView";
import { MeetupResultsView } from "../views/MeetupResultsView";
import { MeetupCancelledView } from "../views/MeetupCancelledView";
import { NotGoingView } from "../views/NotGoingView";
import { ExitMeetupView } from "../views/ExitMeetupView";
import { arrivalRows, arrivalSummary } from "../LiveArrivalsModel";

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
    const arrivals = arrivalRows(meetup, me, now);
    const { meetups, meetupsListener, positions, positionsListener } = props.model.syncErrors;

    if (phase === "cancelled") {
      return (
        <MeetupCancelledView
          meetup={meetup}
          isHost={meetup.host === me}
          unsent={meetup.host === me && props.model.unsentMeetupIds.includes(meetup.id)}
          errors={[meetups, meetupsListener, positions]}
        />
      );
    }

    if (phase === "finished") {
      return (
        <MeetupResultsView
          meetup={meetup}
          me={me}
          results={meetupResults(meetup, now)}
          reported={reportedBy(meetup, me)}
          onReportLate={reportLateACB}
          errors={[meetups, meetupsListener, positions]}
        />
      );
    }

    // only the next meetup has a trip from SL, until I check in
    const next = nextMeetup(props.model.meetups, now, me);
    const trip = next && next.id === meetup.id && !hasArrived(meetup, me) ? props.model.chosenTrip() : null;

    // a home stop saved before it had a coordinate shows where the trip starts instead
    const start = props.model.startCoord() || tripStartPoint(trip);
    const live = sharedPositions(props.model.meetupLive, meetup, me, now);

    return (
      <PageLayoutView>
        <MeetupPlannedView meetup={meetup} trip={trip} now={now} />
        {meetup.coord && (
          <MapView
            place={{ name: meetup.place, coord: meetup.coord }}
            start={start}
            legs={trip ? trip.legs : []}
            bounds={mapBounds(meetup, trip, start, live)}
            people={live}
          />
        )}
        {meetup.liveEnabled ? (
          <MeetupLiveView
            phase={phase}
            people={arrivals}
            summary={arrivalSummary(arrivals, phase)}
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
        )}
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
      </PageLayoutView>
    );
  }
);

export { Meetup };
