import { observer } from "mobx-react-lite";
import { canStartTrip, canUndoCheckIn, isTooEarlyForTrip, hasArrived, tripDisruption } from "../LiveMeetupModel";
import { mapLayout, tripStatusText, hasLeft, cancelledMeetups, routeOptions } from "../utilities";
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
    const meetup = props.selectedMeetup ? props.model.openRouteMeetup() : props.model.nextMeetup();

    // someone can already be on the way to a meetup that is cancelled
    function couldBeOnTheWayCB(cancelled) {
      return !isTooEarlyForTrip(cancelled, props.model.now);
    }
    const cancelled = cancelledMeetups(props.model.meetups, props.model.now, me, props.model.blockedUsers).filter(couldBeOnTheWayCB);
    const notice = cancelled.length > 0 && (
      <CancelledMeetupsView meetups={cancelled} me={me} unsentIds={props.model.unsentMeetupIds} onMeetupSelect={meetupSelectACB} />
    );
    const { positions, sharingPreference } = props.model.syncErrors;
    const etaError = meetup ? props.model.liveEtaErrorFor(meetup.id) : null;
    const errors = !props.besideMeetup && <ErrorsView errors={[positions, sharingPreference, etaError]} />;
    if (!meetup) {
      return (
        <PageLayoutView>
          {notice}
          {errors}
          {props.model.historyReady ? <NothingChosenView page="route" /> : <SuspenseView promise="loading" error={props.model.meetupsError()} />}
        </PageLayoutView>
      );
    }

    const active = meetup.id === props.model.plannedMeetupId;
    const { state: tripState, trips, trip: selected } = props.model.routeFor(meetup.id);
    const arrived = hasArrived(meetup, props.model.profile.uid);

    function selectLegACB(index) {
      props.model.selectLeg(index, meetup.id);
    }
    function chooseTripACB(index) {
      props.model.chooseTrip(index, meetup.id);
    }
    function meetupSelectACB(meetupId) {
      props.model.setCurrentMeetupId(meetupId);
    }
    function undoCheckInACB() {
      props.model.undoCheckIn(meetup.id);
    }
    const trip = arrived ? null : selected;
    const started = !!trip && hasLeft(trip, props.model.now);
    const sharing = active && canStartTrip(meetup, props.model.profile.uid, props.model.now);
    const progress = props.model.progressFor(trip, meetup.id);
    const people = props.model.sharingMeetupId() === meetup.id && props.model.myLocation
      ? [{ uid: me, username: "You", coord: props.model.myLocation }] : [];
    const needsStart = !!meetup.coord && !arrived && !props.model.tripStart(meetup.id);
    const waitingForLocation = needsStart && props.model.routeStart(meetup.id) === "gps";
    const disruption = trip ? tripDisruption(trip, meetup, me) : null;

    // the map is shown even without a trip, so you still see where you are and where you are going.
    // Next to the meetup on desktop the meetup's map already shows the trip
    return (
      <PageLayoutView>
        {notice}
        <RouteHeaderView meetup={meetup} status={tripStatusText(trip, progress, props.model.now)} onMeetupSelect={meetupSelectACB} />
        {meetup.coord && !arrived && <RouteStart model={props.model} meetupId={meetup.id} />}
        {trip && <RouteDisruptionView disruption={disruption} />}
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
            layout={mapLayout(meetup, progress, props.model.startCoord(meetup.id), people, me)}
            onSelectLeg={selectLegACB}
          />
        )}
        {errors}
        {!props.besideMeetup && <Sharing model={props.model} meetupId={meetup.id} />}
        {trip && (
          <RouteTimelineView
            trip={trip}
            progress={progress}
            onSelectLeg={selectLegACB}
            meetup={meetup}
            sharing={sharing}
            hasEta={sharing && !!props.model.myEta() && !etaError}
            tooEarly={active && isTooEarlyForTrip(meetup, props.model.now)}
          />
        )}
        {!trip && !waitingForLocation && (trips || arrived || needsStart || !meetup.coord
          ? <NoTripView
              place={meetup.place}
              arrived={arrived}
              canUndoCheckIn={!props.besideMeetup && canUndoCheckIn(meetup, me, props.model.now)}
              onUndoCheckIn={undoCheckInACB}
              needsStart={needsStart}
              noPosition={!meetup.coord}
            />
          : <SuspenseView promise={tripState.promise} error={tripState.error} />)}
      </PageLayoutView>
    );
  }
);

export { Route };
