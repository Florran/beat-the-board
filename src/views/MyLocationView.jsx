export function MyLocationView(props) {
    function toggleInputACB(event) {
        props.onToggle(event.target.checked);
    }

    return (
        <label className="between card">
            <span className="col">
                <span className="t2">Start from my location</span>
                <span className="sub">{props.status}</span>
            </span>
            <input type="checkbox" checked={props.on} onChange={toggleInputACB} />
        </label>
    );
}
