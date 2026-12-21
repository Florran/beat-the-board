import { observer } from "mobx-react-lite";
import { canStartTrip, isTooEarlyForTrip, hasArrived, tripDisruption } from "../LiveMeetupModel";
import { nextMeetup, cancelledMeetups, routeOptions, mapBounds, tripStartPoint } from "../utilities";
import { SuspenseView } from "../views/SuspenseView";
import { MapView } from "../views/MapView";
import { RouteHeaderView } from "../views/RouteHeaderView";
import { RouteDisruptionView } from "../views/RouteDisruptionView";
import { RouteOptionsView } from "../views/RouteOptionsView";
import { RouteTimelineView } from "../views/RouteTimelineView";
import { ErrorsView } from "../views/ErrorsView";
import { Sharing } from "./SharingPresenter";
import { RouteStart } from "./RouteStartPresenter";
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
    const { positions, sharingPreference } = props.model.syncErrors;
    const etaError = meetup ? props.model.liveEtaErrorFor(meetup.id) : null;
    const errors = !props.besideMeetup && <ErrorsView errors={[positions, sharingPreference, etaError]} />;
    if (!meetup) return <PageLayoutView>{notice}{errors}<NothingChosenView page="route" /></PageLayoutView>;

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
    const trip = arrived ? null : props.model.chosenTrip();
    const started = !arrived && props.model.startedTripMeetupId === meetup.id;
    const canStart = !started && canStartTrip(meetup, props.model.profile.uid, props.model.now);
    // a home stop saved before it had a coordinate shows where the trip starts instead
    const start = props.model.startCoord() || tripStartPoint(trip);
    const people = props.model.sharingMeetupId() === meetup.id && props.model.myLocation
      ? [{ uid: me, username: "You", coord: props.model.myLocation }] : [];
    const needsStart = !!meetup.coord && !arrived && !props.model.tripStart();
    const bounds = mapBounds(meetup, trip, start, people);
    // after the start the Sharing card and the meetup page follow the live ETA instead
    const disruption = trip && !started ? tripDisruption(trip, meetup, me) : null;

    // the map is shown even without a trip, so you still see where you are and where you are going.
    // Next to the meetup on desktop the meetup's map already shows the trip
    return (
      <PageLayoutView>
        {notice}
        <RouteHeaderView meetup={meetup} trip={trip} now={props.model.now} started={started} onMeetupSelect={meetupSelectACB} />
        {meetup.coord && !started && !arrived && <RouteStart model={props.model} meetupId={meetup.id} />}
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
            place={{ id: meetup.id, name: meetup.place, coord: meetup.coord }}
            start={start}
            legs={trip ? trip.legs : []}
            bounds={bounds}
            people={people}
          />
        )}
        {errors}
        {!props.besideMeetup && <Sharing model={props.model} meetupId={meetup.id} />}
        {trip && <RouteTimelineView trip={trip} meetup={meetup} started={started} hasEta={started && !!props.model.myEta() && !etaError} canStart={canStart} tooEarly={isTooEarlyForTrip(meetup, props.model.now)} onStartTrip={startTripACB} />}
        {!trip && (trips || arrived || needsStart
          ? <NoTripView place={meetup.place} arrived={arrived} needsStart={needsStart} />
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
      </PageLayoutView>
    );
  }
);

export { Route };
