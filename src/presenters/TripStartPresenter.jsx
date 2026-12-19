import { observer } from "mobx-react-lite";
import { HomeStopView } from "../views/HomeStopView";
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

        function retryMyLocationACB() {
            props.model.retryMyLocation();
        }

        return (
            <>
                <HomeStopView
                    stop={props.model.homeStop}
                    text={props.model.homeStopSearchText}
                    stops={props.model.homeStopSearchPromiseState.data}
                    onTextChange={homeStopTextACB}
                    onPick={pickHomeStopACB}
                />
                <MyLocationView
                    on={props.model.useMyLocation}
                    hasHomeStop={!!props.model.homeStop}
                    location={props.model.myLocation}
                    placeName={props.model.myPlacePromiseState.data}
                    failed={!!props.model.myLocationError}
                    onRetry={retryMyLocationACB}
                    onToggle={useMyLocationACB}
                />
            </>
        );
    }
);

export { TripStart };
