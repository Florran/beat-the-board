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
    function selectACB(place) {
      props.model.chooseRouteStart(place);
    }
    function resetACB() {
      props.model.resetRouteStart();
    }

    const chosen = props.model.tripStartFor(props.meetupId);
    const usualName = props.model.usualStartName();
    const locating = props.model.useMyLocation && !props.model.myLocation && !props.model.myLocationError;

    return (
      <RouteStartView
        name={chosen ? chosen.name : usualName || (locating ? "Finding your location…" : null)}
        chosen={!!chosen}
        usualName={usualName}
        editing={props.model.routeStartMeetupId === props.meetupId}
        text={props.model.routeStartText}
        search={placeSearch(props.model.routeStartPromiseState)}
        onEditToggle={editToggleACB}
        onTextChange={textChangeACB}
        onSelect={selectACB}
        onReset={resetACB}
      />
    );
  }
);

export { RouteStart };
