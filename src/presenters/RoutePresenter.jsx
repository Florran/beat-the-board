import { observer } from "mobx-react-lite";
import { canStartTrip, isTooEarlyForTrip, hasArrived } from "../LiveMeetupModel";
import { nextMeetup, routeOptions, mapBounds, tripStartPoint } from "../utilities";
import { SuspenseView } from "../views/SuspenseView";
import { MapView } from "../views/MapView";
import { RouteHeaderView } from "../views/RouteHeaderView";
import { RouteOptionsView } from "../views/RouteOptionsView";
import { RouteTimelineView } from "../views/RouteTimelineView";
import { SharingView } from "../views/SharingView";
import { PageLayoutView } from "../views/PageLayoutView";
import { NoTripView } from "../views/NoTripView";
import { NothingChosenView } from "../views/NothingChosenView";

const Route = observer(
  function RouteRenderer(props) {
    const meetup = nextMeetup(props.model.meetups, props.model.now, props.model.profile.uid);
    if (!meetup) return <NothingChosenView page="route" />;

    const tripState = props.model.nextTripPromiseState;
    const arrived = hasArrived(meetup, props.model.profile.uid);
    const trips = arrived ? null : tripState.data;

    function chooseTripACB(index) {
      props.model.chooseTrip(index);
    }
    function startTripACB() {
      props.model.startTrip(meetup.id);
    }
    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }
    function stopSharingACB() {
      props.model.stopTrip();
    }
    const trip = arrived ? null : props.model.chosenTrip();
    const started = !arrived && props.model.startedTripMeetupId === meetup.id;
    const canStart = !started && canStartTrip(meetup, props.model.profile.uid, props.model.now);
    // a home stop saved before it had a coordinate shows where the trip starts instead
    const start = props.model.startCoord() || tripStartPoint(trip);
    const bounds = mapBounds(meetup, trip, start);

    // the map is shown even without a trip, so you still see where you are and where you are going.
    // Next to the meetup on desktop the meetup's map already shows the trip
    return (
      <PageLayoutView>
        <RouteHeaderView meetup={meetup} trip={trip} now={props.model.now} started={started} onMeetupSelect={meetupSelectACB} />
        {trip && !started && <RouteOptionsView options={routeOptions(trips)} chosenIndex={trips.indexOf(trip)} onChoose={chooseTripACB} />}
        {meetup.coord && !props.besideMeetup && (
          <MapView
            place={{ name: meetup.place, coord: meetup.coord }}
            start={start}
            legs={trip ? trip.legs : []}
            bounds={bounds}
          />
        )}
        {props.model.sharingMeetupId() === meetup.id && (
          <SharingView
            failed={!!props.model.myLocationError}
            onStop={stopSharingACB}
          />
        )}
        {trip && <RouteTimelineView trip={trip} meetup={meetup} started={started} canStart={canStart} tooEarly={isTooEarlyForTrip(meetup, props.model.now)} onStartTrip={startTripACB} />}
        {!trip && (trips || arrived
          ? <NoTripView place={meetup.place} arrived={arrived} />
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
      </PageLayoutView>
    );
  }
);

export { Route };
