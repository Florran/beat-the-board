export function JoinMeetupView(props) {
    function textChangeACB(evt) {
        props.onTextChange(evt.target.value);
    }

    function joinACB() {
        props.onJoin();
    }

    function keyDownACB(evt) {
        if (evt.key === "Enter") props.onJoin();
    }

    return (
        <div className="col joinMeetup">
            <label htmlFor="meetupCode" className="label">Join with code</label>
            <div className="card col">
                <div className="row">
                    <input
                        id="meetupCode"
                        className="field"
                        value={props.text}
                        onChange={textChangeACB}
                        onKeyDown={keyDownACB}
                        placeholder="e.g. K7Q-2MX"
                    />
                    <button className="pill sm on" onClick={joinACB} disabled={props.joining}>Join</button>
                </div>
                {props.message && (
                    <div className={props.message.type === "error" ? "sub error" : "sub success"}>
                        {props.message.text}
                    </div>
                )}
            </div>
        </div>
    );
}
