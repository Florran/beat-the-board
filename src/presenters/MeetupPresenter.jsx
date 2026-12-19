import { MeetupLiveView } from "../views/MeetupLiveView";
import { meetupPhase, participantStatus, canCheckIn, canFinish } from "../LiveMeetupModel";
import { observer } from "mobx-react-lite";
import { MeetupResultsView } from "../views/MeetupResultsView";
import { MapView } from "../views/MapView";
import { MeetupPlannedView } from "../views/MeetupPlannedView";
import { nextMeetup, mapBounds, tripStartPoint, minutesLate } from "../utilities";
import { MeetupGoingView } from "../views/MeetupGoingView";

const Meetup = observer(
  function MeetupRenderer(props) {
    function isCurrentMeetupCB(meetup) {
      return meetup.id === props.model.currentMeetupId;
    }

    function reportLateACB(uid) {
      props.model.reportLate(props.model.currentMeetupId, uid);
    }

    const meetup = props.model.meetups.find(isCurrentMeetupCB);

    if (!meetup) return <a href="#/">No meetup chosen. Back to Home</a>;

    const me = props.model.profile.uid;

    const phase = meetupPhase(meetup, props.model.now);

    function checkInACB() {
      props.model.checkIn(meetup.id);
    }
    function finishACB() {
      props.model.finishMeetup(meetup.id);
    }
    function isGoingCB(uid) {
      return meetup.answers[uid] === "join";
    }
    function personCB(uid) {
      return { uid, name: meetup.names[uid], progress: meetup.progress?.[uid], status: participantStatus(meetup, uid, props.model.now) };
    }

    // planned and live meetups show the plan, not the results
    if (phase !== "finished") {
      // only the next meetup has a trip from SL
      const next = nextMeetup(props.model.meetups, props.model.now, me);
      const tripData = props.model.nextTripPromiseState.data;
      const trip = next && next.id === meetup.id && tripData ? tripData[props.model.chosenTripIndex] || tripData[0] : null;

      // a home stop saved before it had a coordinate shows where the trip starts instead
      const start = props.model.startCoord() || tripStartPoint(trip);
      // members who shared where they are in the last 10 minutes, older positions are left out
      function isFreshCB(entry) {
        return props.model.now - entry.updatedAt < 10 * 60 * 1000;
      }
      function withNameCB(entry) {
        const username = entry.uid === me ? "You" : meetup.names[entry.uid];
        const eta = meetup.progress?.[entry.uid]?.eta || entry.eta; // the same ETA as in the list
        return { ...entry, username: username, eta: eta, late: minutesLate(eta, meetup.startTime) };
      }
      function coordCB(entry) {
        return entry.coord;
      }
      const live = props.model.meetupLive.filter(isFreshCB).map(withNameCB);
      const bounds = [...mapBounds(meetup, trip, start), ...live.map(coordCB)];

      return (
        <div className="col">
          <MeetupPlannedView meetup={meetup} trip={trip} now={props.model.now} />
          {meetup.coord && (
            <MapView
              place={{ name: meetup.place, coord: meetup.coord }}
              start={start}
              legs={trip ? trip.legs : []}
              bounds={bounds}
              people={live}
            />
          )}
          {meetup.liveEnabled ? (
            <MeetupLiveView
              phase={phase}
              people={meetup.members.filter(isGoingCB).map(personCB)}
              canCheckIn={canCheckIn(meetup, me, props.model.now)}
              waitingToCheckIn={phase === "planned" && isGoingCB(me) && !meetup.progress?.[me]?.arrivedAt}
              canFinish={canFinish(meetup, me, props.model.now)}
              waitingToFinish={phase === "live" && meetup.host === me}
              onCheckIn={checkInACB}
              onFinish={finishACB}
              error={props.model.meetupSyncError || props.model.liveEtaError}
            />
          ) : (
            <MeetupGoingView meetup={meetup} me={me} />
          )}
        </div>
      );
    }

    function isMyReportCB(report) {
      return report.from === me;
    }
    function reportedUidCB(report) {
      return report.about;
    }

    const reported = meetup.reports.filter(isMyReportCB).map(reportedUidCB);

    return <MeetupResultsView meetup={meetup} me={me} reported={reported} onReportLate={reportLateACB} error={props.model.meetupSyncError} />;
  }
);

export { Meetup };
