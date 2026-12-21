import { MapPin } from "lucide-react";

export function HomeStopView(props) {
    function textInputACB(event) {
        props.onTextChange(event.target.value);
    }

    function stopRowCB(stop) {
        function stopClickACB() {
            props.onPick(stop);
        }

        return (
            <button key={stop.id} className="placeRow" onClick={stopClickACB}>
                <MapPin size={16} />
                <span className="col">
                    <span className="t2">{stop.name}</span>
                    <span className="sub">{stop.detail}</span>
                </span>
            </button>
        );
    }

    return (
        <div className="col">
            <div className="label">Home stop</div>
            <div className="card col">
                <div>
                    <div className="t2">{props.stop ? props.stop.name : "Not set"}</div>
                    <div className="sub">Routes start here, unless you chose another start for a meetup</div>
                </div>
                <input className="input" placeholder="Search for a stop" value={props.text} onChange={textInputACB} />
                {props.stops && (props.stops.length > 0
                    ? props.stops.map(stopRowCB)
                    : <div className="sub">No stops found</div>)}
            </div>
        </div>
    );
}
