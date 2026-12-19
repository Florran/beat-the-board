export function SharingView(props) {
    function stopClickACB() {
        props.onStop();
    }

    return (
        <div className="card between">
            <div className="col">
                <span className="t2">Sharing your location</span>
                <span className={props.failed ? "sub error" : "sub"}>
                    {props.failed ? "GPS unavailable. Removing your last shared position. Check the meetup for sync errors." : "With this meetup until you stop, check in, or the host finishes"}
                </span>
            </div>
            <button className="pill sm" onClick={stopClickACB}>Stop</button>
        </div>
    );
}
