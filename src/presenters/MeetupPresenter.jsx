import { observer } from "mobx-react-lite";
import { MeetupResultsView } from "../views/MeetupResultsView";
import { MapView } from "../views/MapView";

const Meetup = observer(
  function MeetupRenderer(props) {

    const trips = props.model.nextTripPromiseState.data;
    const trip = trips && trips[0];

    function legPathCB(leg) {
      return leg.path;
    }

    // bounds is used so leaflet knows what points need to fit on the map
    // the bounds need to be flat hence the flatmap
    const bounds = trip && [trip.destination, ...trip.legs.flatMap(legPathCB)];

    function isCurrentMeetupCB(meetup) {
      return meetup.id === props.model.currentMeetupId;
    }

    function reportLateACB(username) {
      props.model.reportLate(props.model.currentMeetupId, username);
    }

    const meetup = props.model.meetups.find(isCurrentMeetupCB);

    if (!meetup) return <a href="#/">No meetup chosen. Back to Home</a>;

    const me = props.model.profile.username;

    function isMyReportCB(report) {
      return report.from === me;
    }
    function reportedNameCB(report) {
      return report.about;
    }

    const reported = meetup.reports.filter(isMyReportCB).map(reportedNameCB);

    return (
      <div className="col">
        <MeetupResultsView meetup={meetup} me={me} reported={reported} onReportLate={reportLateACB} />
        {trip && (
          <MapView
            place={{ name: meetup.place, coord: trip.destination }}
            legs={trip.legs}
            bounds={bounds}
          />
        )}
      </div>

    );
  }
);

export { Meetup };
