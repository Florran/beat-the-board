import { observer } from "mobx-react-lite";
import { MeetupResultsView } from "../views/MeetupResultsView";
import { MapView } from "../views/MapView";
import { MeetupPlannedView } from "../views/MeetupPlannedView";
import { nextMeetup, mapBounds } from "../utilities";
import { MeetupGoingView } from "../views/MeetupGoingView";

const Meetup = observer(
  function MeetupRenderer(props) {



    function isCurrentMeetupCB(meetup) {
      return meetup.id === props.model.currentMeetupId;
    }

    function reportLateACB(username) {
      props.model.reportLate(props.model.currentMeetupId, username);
    }

    const meetup = props.model.meetups.find(isCurrentMeetupCB);

    if (!meetup) return <a href="#/">No meetup chosen. Back to Home</a>;

    const me = props.model.profile.username;

    // a meetup that hasn't started yet shows the plan, not the results
    if (meetup.startTime > props.model.now) {
      // only the next meetup has a trip from SL
      const next = nextMeetup(props.model.meetups, props.model.now);
      const tripData = props.model.nextTripPromiseState.data;
      const trip = next && next.id === meetup.id && tripData ? tripData[0] : null;

      const start = props.model.startCoord();
      const bounds = mapBounds(meetup, trip, start);

      return (
        <div className="col">
          <MeetupPlannedView meetup={meetup} trip={trip} now={props.model.now} />
          {/* Leaflet only reads bounds when the map is created, so a new key gives a new map when the points change */}
          {meetup.coord && (
            <MapView
              key={bounds.join(",")}
              place={{ name: meetup.place, coord: meetup.coord }}
              start={start}
              legs={trip ? trip.legs : []}
              bounds={bounds}
            />
          )}
          <MeetupGoingView meetup={meetup} me={me}/>
        </div>
      );
    }


    function isMyReportCB(report) {
      return report.from === me;
    }
    function reportedNameCB(report) {
      return report.about;
    }

    const reported = meetup.reports.filter(isMyReportCB).map(reportedNameCB);

    return <MeetupResultsView meetup={meetup} me={me} reported={reported} onReportLate={reportLateACB} />;
  }
);

export { Meetup };
