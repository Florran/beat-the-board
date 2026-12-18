import { MapPin } from "lucide-react";

export function MyLocationView(props) {
    function toggleInputACB(event) {
        props.onToggle(event.target.checked);
    }

    function retryClickACB() {
        props.onRetry();
    }

    return (
        <div className="card col">
            <label className="between">
                <span className="col">
                    <span className="t2">Start from my location</span>
                    <span className={props.failed ? "sub error" : "sub"}>{props.status}</span>
                    {props.place && <span className="sub row"><MapPin size={12} /> {props.place}</span>}
                </span>
                <input type="checkbox" role="switch" className="toggle" checked={props.on} onChange={toggleInputACB} />
            </label>
            {props.on && props.failed && <button className="pill sm" onClick={retryClickACB}>Try again</button>}
        </div>
    );
}