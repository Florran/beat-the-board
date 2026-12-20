import { observer } from "mobx-react-lite";
import { canStartTrip, isTooEarlyForTrip, hasArrived, tripDisruption } from "../LiveMeetupModel";
import { nextMeetup, cancelledMeetups, routeOptions, mapBounds, tripStartPoint } from "../utilities";
import { SuspenseView } from "../views/SuspenseView";
import { MapView } from "../views/MapView";
import { RouteHeaderView } from "../views/RouteHeaderView";
import { RouteDisruptionView } from "../views/RouteDisruptionView";
import { RouteOptionsView } from "../views/RouteOptionsView";
import { RouteTimelineView } from "../views/RouteTimelineView";
import { SharingView } from "../views/SharingView";
import { PageLayoutView } from "../views/PageLayoutView";
import { NoTripView } from "../views/NoTripView";
import { CancelledMeetupsView } from "../views/CancelledMeetupsView";
import { NothingChosenView } from "../views/NothingChosenView";

const Route = observer(
  function RouteRenderer(props) {
    const me = props.model.profile.uid;
    const meetup = nextMeetup(props.model.meetups, props.model.now, me);

    // someone can already be on the way to a meetup that is cancelled
    function couldBeOnTheWayCB(cancelled) {
      return !isTooEarlyForTrip(cancelled, props.model.now);
    }
    const cancelled = cancelledMeetups(props.model.meetups, props.model.now, me).filter(couldBeOnTheWayCB);
    const notice = cancelled.length > 0 && (
      <CancelledMeetupsView meetups={cancelled} me={me} unsentIds={props.model.unsentMeetupIds} onMeetupSelect={meetupSelectACB} />
    );
    if (!meetup) return <PageLayoutView>{notice}<NothingChosenView page="route" /></PageLayoutView>;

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
    // after the start the Sharing card and the meetup page follow the live ETA instead
    const disruption = trip && !started ? tripDisruption(trip, meetup, me) : null;

    // the map is shown even without a trip, so you still see where you are and where you are going.
    // Next to the meetup on desktop the meetup's map already shows the trip
    return (
      <PageLayoutView>
        {notice}
        <RouteHeaderView meetup={meetup} trip={trip} now={props.model.now} started={started} onMeetupSelect={meetupSelectACB} />
        {trip && !started && <RouteDisruptionView disruption={disruption} />}
        {trip && !started && (
          <RouteOptionsView
            options={routeOptions(trips, meetup.startTime)}
            startTime={meetup.startTime}
            chosenIndex={trips.indexOf(trip)}
            onChoose={chooseTripACB}
          />
        )}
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
