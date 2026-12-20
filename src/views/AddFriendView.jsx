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

    function suggestionCB(user) {
        function pickACB() {
            props.onPick(user);
        }

        return (
            <div key={user.uid} className="between">
                <div className="row">
                    <div className="avatar">{user.username.slice(0, 2).toUpperCase()}</div>
                    <div>
                        <div className="t2">{user.username}</div>
                        <div className="sub">{user.friendCode}</div>
                    </div>
                </div>
                <button className="pill sm" onClick={pickACB}>Add</button>
            </div>
        );
    }

    return (
        <div className="col addFriend">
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
                {props.suggestions.map(suggestionCB)}
                {props.message && (
                    <div className={props.message.type === "error" ? "sub error" : "sub success"}>
                        {props.message.text}
                    </div>
                )}
            </div>
        </div>
    );
}
