import { observer } from "mobx-react-lite";
import { myLocationText, myPlaceText, placeSearch } from "../utilities";
import { HomeStopView } from "../views/HomeStopView";
import { ErrorsView } from "../views/ErrorsView";
import { AutoShareView } from "../views/AutoShareView";
import { MyLocationView } from "../views/MyLocationView";

// Where my trips start: the home stop or my GPS position
const TripStart = observer(
    function TripStartRenderer(props) {
        function homeStopTextACB(text) {
            props.model.setHomeStopSearchText(text);
        }

        function pickHomeStopACB(stop) {
            props.model.chooseHomeStop(stop);
        }

        function useMyLocationACB(use) {
            props.model.setUseMyLocation(use);
        }

        function autoShareACB(enabled) {
            props.model.setAutoShareLocation(enabled);
        }

        function retryMyLocationACB() {
            props.model.retryMyLocation();
        }

        const { useMyLocation, myLocation, myLocationError, homeStop } = props.model;

        return (
            <>
                <HomeStopView
                    stop={homeStop}
                    text={props.model.homeStopSearchText}
                    search={placeSearch(props.model.homeStopSearchPromiseState)}
                    onTextChange={homeStopTextACB}
                    onPick={pickHomeStopACB}
                />
                <MyLocationView
                    on={useMyLocation}
                    status={myLocationText(useMyLocation, !!myLocationError, myLocation, homeStop)}
                    place={useMyLocation ? myPlaceText(myLocation, props.model.myPlacePromiseState.data) : null}
                    failed={useMyLocation && !!myLocationError}
                    onRetry={retryMyLocationACB}
                    onToggle={useMyLocationACB}
                />
                <ErrorsView errors={[props.model.syncErrors.sharingPreference, props.model.syncErrors.positions]} />
                <AutoShareView enabled={props.model.autoShareLocation} onToggle={autoShareACB} />
            </>
        );
    }
);

export { TripStart };
