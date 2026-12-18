export function SharingView(props) {
    function stopClickACB() {
        props.onStop();
    }

    return (
        <div className="card between">
            <div className="col">
                <span className="t2">Sharing your location</span>
                <span className={props.failed ? "sub error" : "sub"}>
                    {props.failed ? "Couldn't get your location, the others only see that you are going" : "With the meetup until it starts at " + props.until}
                </span>
            </div>
            <button className="pill sm" onClick={stopClickACB}>Stop</button>
        </div>
    );
}
