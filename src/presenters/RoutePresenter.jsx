import { observer } from "mobx-react-lite";
import { nextMeetup, routeOptions } from "../utilities";
import { SuspenseView } from "../views/SuspenseView";
import { MapView } from "../views/MapView";
import { RouteHeaderView } from "../views/RouteHeaderView";
import { RouteOptionsView } from "../views/RouteOptionsView";
import { RouteTimelineView } from "../views/RouteTimelineView";

const Route = observer(
  function RouteRenderer(props) {
    const meetup = nextMeetup(props.model.meetups, props.model.now, props.model.profile.uid);
    if (!meetup) return <a href="#/">No upcoming meetup. Back to Home</a>;

    const tripState = props.model.nextTripPromiseState;
    if (!tripState.data) return <SuspenseView promise={tripState.promise} error={tripState.error} />;

    const trips = tripState.data;
    if (trips.length === 0) return <div className="sub">SL found no trip to {meetup.place}</div>;

    function chooseTripACB(index) {
      props.model.chooseTrip(index);
    }
    function startTripACB() {
      props.model.startTrip(meetup.id);
    }
    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }
    function legPathCB(leg) {
      return leg.path;
    }

    // falls back if a new answer from SL has fewer trips than the chosen index
    const chosenIndex = trips[props.model.chosenTripIndex] ? props.model.chosenTripIndex : 0;
    const trip = trips[chosenIndex];
    const started = props.model.startedTripMeetupId === meetup.id;
    const bounds = [meetup.coord, ...trip.legs.flatMap(legPathCB)];

    return (
      <div className="col">
        <RouteHeaderView meetup={meetup} trip={trip} now={props.model.now} started={started} onMeetupSelect={meetupSelectACB} />
        {!started && <RouteOptionsView options={routeOptions(trips)} chosenIndex={chosenIndex} onChoose={chooseTripACB} />}
        {/* Leaflet only reads bounds when the map is created, so a new key gives a new map per trip */}
        <MapView key={chosenIndex} place={{ name: meetup.place, coord: meetup.coord }} legs={trip.legs} bounds={bounds} />
        <RouteTimelineView trip={trip} meetup={meetup} started={started} onStartTrip={startTripACB} />
      </div>
    );
  }
);

export { Route };
