import { observer } from "mobx-react-lite";
import { placeSearch } from "../utilities";
import { HomeStopView } from "../views/HomeStopView";
import { ErrorsView } from "../views/ErrorsView";
import { AutoShareView } from "../views/AutoShareView";

// Home stop and location sharing
const TripStart = observer(
    function TripStartRenderer(props) {
        function homeStopTextACB(text) {
            props.model.setHomeStopSearchText(text);
        }

        function pickHomeStopACB(stop) {
            props.model.chooseHomeStop(stop);
        }

        function autoShareACB(enabled) {
            props.model.setAutoShareLocation(enabled);
        }

        return (
            <>
                <HomeStopView
                    stop={props.model.homeStop}
                    text={props.model.homeStopSearchText}
                    search={placeSearch(props.model.homeStopSearchPromiseState)}
                    onTextChange={homeStopTextACB}
                    onPick={pickHomeStopACB}
                />
                <ErrorsView errors={[props.model.syncErrors.sharingPreference, props.model.syncErrors.positions]} />
                <AutoShareView enabled={props.model.autoShareLocation} onToggle={autoShareACB} />
            </>
        );
    }
);

export { TripStart };
