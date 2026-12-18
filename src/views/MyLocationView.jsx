import { MapPin } from "lucide-react";

export function MyLocationView(props) {
    function toggleInputACB(event) {
        props.onToggle(event.target.checked);
    }

    return (
        <label className="between card">
            <span className="col">
                <span className="t2">Start from my location</span>
                <span className="sub">{props.status}</span>
                {props.place && <span className="sub row"><MapPin size={12} /> {props.place}</span>}
            </span>
            <input type="checkbox" role="switch" className="toggle" checked={props.on} onChange={toggleInputACB} />
        </label>
    );
}
