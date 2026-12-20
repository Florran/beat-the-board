export function FriendCodeView(props) {
    function copyACB() {
        props.onCopy();
    }

    return (
        <div className="col friendCode">
            <div className="label">Your friend code</div>
            <div className="card between">
                <div>
                    <div className="t2">{props.code}</div>
                    <div className="sub">Share it so friends can add you</div>
                    {props.copied === false && (
                        <div className="sub error" role="alert">Couldn't copy, select the code and copy it yourself</div>
                    )}
                </div>
                <button className="pill sm" onClick={copyACB}>
                    {props.copied ? "Copied" : "Copy"}
                </button>
            </div>
        </div>
    );
}
