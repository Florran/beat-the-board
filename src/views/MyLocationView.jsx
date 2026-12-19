import { MapPin } from "lucide-react";

export function MyLocationView(props) {
    function toggleInputACB(event) {
        props.onToggle(event.target.checked);
    }

    function retryClickACB() {
        props.onRetry();
    }

    function statusText() {
        if (!props.on) return props.hasHomeStop ? "Off, routes start at your home stop" : "Off, set a home stop or turn this on";
        if (props.failed) return props.hasHomeStop ? "Couldn't get your location, using your home stop" : "Couldn't get your location, and you have no home stop";
        if (!props.location) return "Finding your location...";
        return "Routes start from where you are";
    }

    function placeText() {
        if (!props.on || !props.location) return null;
        if (props.placeName) return "Near " + props.placeName;
        return props.location[0].toFixed(4) + ", " + props.location[1].toFixed(4);
    }

    const place = placeText();

    return (
        <div className="card col">
            <label className="between">
                <span className="col">
                    <span className="t2">Start from my location</span>
                    <span className={props.failed ? "sub error" : "sub"}>{statusText()}</span>
                    {place && <span className="sub row"><MapPin size={12} /> {place}</span>}
                </span>
                <input type="checkbox" role="switch" className="toggle" checked={props.on} onChange={toggleInputACB} />
            </label>
            {props.on && props.failed && <button className="pill sm" onClick={retryClickACB}>Try again</button>}
        </div>
    );
}