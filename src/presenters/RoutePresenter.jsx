import { observer } from "mobx-react-lite";
import { canShareProgress } from "../LiveMeetupModel";
import { nextMeetup, routeOptions, mapBounds, tripStartPoint } from "../utilities";
import { SuspenseView } from "../views/SuspenseView";
import { MapView } from "../views/MapView";
import { RouteHeaderView } from "../views/RouteHeaderView";
import { RouteOptionsView } from "../views/RouteOptionsView";
import { RouteTimelineView } from "../views/RouteTimelineView";
import { SharingView } from "../views/SharingView";
import { PageView } from "../views/PageView";
import { NoTripView } from "../views/NoTripView";
import { NothingChosenView } from "../views/NothingChosenView";

const Route = observer(
  function RouteRenderer(props) {
    const meetup = nextMeetup(props.model.meetups, props.model.now, props.model.profile.uid);
    if (!meetup) return <NothingChosenView page="route" />;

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
    function stopSharingACB() {
      props.model.stopTrip();
    }
    // falls back if a new answer from SL has fewer trips than the chosen index
    const chosenIndex = trips && trips[props.model.chosenTripIndex] ? props.model.chosenTripIndex : 0;
    const trip = trips && trips[chosenIndex];
    const started = props.model.startedTripMeetupId === meetup.id;
    const canStart = meetup.liveEnabled && !started && canShareProgress(meetup, props.model.profile.uid, props.model.now);
    // a home stop saved before it had a coordinate shows where the trip starts instead
    const start = props.model.startCoord() || tripStartPoint(trip);
    const bounds = mapBounds(meetup, trip, start);

    // the map is shown even without a trip, so you still see where you are and where you are going
    return (
      <PageView>
        <RouteHeaderView meetup={meetup} trip={trip} now={props.model.now} started={started} onMeetupSelect={meetupSelectACB} />
        {trip && !started && <RouteOptionsView options={routeOptions(trips)} chosenIndex={chosenIndex} onChoose={chooseTripACB} />}
        {meetup.coord && (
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
        {trip && <RouteTimelineView trip={trip} meetup={meetup} started={started} canStart={canStart} onStartTrip={startTripACB} />}
        {!trip && (trips
          ? <NoTripView place={meetup.place} />
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
      </PageView>
    );
  }
);

export { Route };
