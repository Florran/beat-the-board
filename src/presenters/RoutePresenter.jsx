import { observer } from "mobx-react-lite";
import { nextMeetup, routeOptions, mapBounds } from "../utilities";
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
    const trips = tripState.data;

    function chooseTripACB(index) {
      props.model.chooseTrip(index);
    }
    function startTripACB() {
      props.model.startTrip(meetup.id);
    }
    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }
    // falls back if a new answer from SL has fewer trips than the chosen index
    const chosenIndex = trips && trips[props.model.chosenTripIndex] ? props.model.chosenTripIndex : 0;
    const trip = trips && trips[chosenIndex];
    const started = props.model.startedTripMeetupId === meetup.id;
    const start = props.model.startCoord();
    const bounds = mapBounds(meetup, trip, start);

    // the map is shown even without a trip, so you still see where you are and where you are going
    return (
      <div className="col">
        <RouteHeaderView meetup={meetup} trip={trip} now={props.model.now} started={started} onMeetupSelect={meetupSelectACB} />
        {trip && !started && <RouteOptionsView options={routeOptions(trips)} chosenIndex={chosenIndex} onChoose={chooseTripACB} />}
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
        {trip && <RouteTimelineView trip={trip} meetup={meetup} started={started} onStartTrip={startTripACB} />}
        {!trip && (trips
          ? <div className="sub">SL found no trip to {meetup.place}</div>
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
      </div>
    );
  }
);

export { Route };
