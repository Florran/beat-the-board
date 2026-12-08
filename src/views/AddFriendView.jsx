export function AddFriendView(props) {
    function textChangeACB(evt) {
        props.onTextChange(evt.target.value);
    }

    function sendACB() {
        props.onSend();
    }

    function keyDownACB(evt) {
        if (evt.key === "Enter") props.onSend();
    }

    return (
        <div className="col">
            <div className="label">Add friend</div>
            <div className="card col">
                <div className="sub">Type a friend's @username or their friend code, e.g. SM-6611</div>
                <div className="row">
                    <input
                        className="field"
                        value={props.text}
                        onChange={textChangeACB}
                        onKeyDown={keyDownACB}
                        placeholder="@username or code"
                    />
                    <button className="pill sm on" onClick={sendACB}>Add</button>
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