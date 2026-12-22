import { observer } from "mobx-react-lite";
import { placeSearch } from "../utilities";
import { RouteStartView } from "../views/RouteStartView";

// Lets me start the route to one meetup somewhere else than usual
const RouteStart = observer(
  function RouteStartRenderer(props) {
    function editToggleACB(editing) {
      props.model.editRouteStart(editing ? props.meetupId : null);
    }
    function textChangeACB(text) {
      props.model.setRouteStartText(text);
    }
    function selectACB(start, remember) {
      props.model.chooseRouteStart(start, remember);
    }
    function retryACB() {
      props.model.replanTrip(props.meetupId);
    }
    function replanFromHereACB() {
      props.model.editRouteStart(props.meetupId);
      props.model.chooseRouteStart("gps", false);
    }

    const start = props.model.routeStart(props.meetupId);
    const gps = start === "gps";
    const choice = props.model.tripStarts[props.meetupId] || props.model.defaultStart;
    const { state, trips } = props.model.routeFor(props.meetupId);
    return (
      <RouteStartView
        name={gps ? "My location" : start?.name}
        chosen={!!props.model.tripStarts[props.meetupId]}
        home={props.model.homeStop?.name}
        gps={gps}
        homeSelected={choice === "home"}
        started={props.meetupId === props.model.plannedMeetupId && props.model.tripDeparted()}
        retrySearch={!!state.error || trips?.length === 0}
        locating={gps && !props.model.myLocation && !props.model.myLocationError}
        failed={gps && !!props.model.myLocationError}
        onRetry={retryACB}
        onReplanFromHere={replanFromHereACB}
        editing={props.model.routeStartMeetupId === props.meetupId}
        text={props.model.routeStartText}
        search={placeSearch(props.model.routeStartPromiseState)}
        onEditToggle={editToggleACB}
        onTextChange={textChangeACB}
        onSelect={selectACB}
      />
    );
  }
);

export { RouteStart };
