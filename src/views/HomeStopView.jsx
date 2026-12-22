import { PlaceSearchView } from "./PlaceSearchView";

export function HomeStopView(props) {
    return (
        <div className="col">
            <div className="label">Home stop</div>
            <div className="card col">
                <div>
                    <div className="t2">{props.stop ? props.stop.name : "Not set"}</div>
                    <div className="sub">Routes start here by default unless you choose another starting point</div>
                </div>
                <PlaceSearchView label="Home stop" placeholder="Search for a stop" text={props.text} search={props.search} onTextChange={props.onTextChange} onSelect={props.onPick} />
            </div>
        </div>
    );
}
