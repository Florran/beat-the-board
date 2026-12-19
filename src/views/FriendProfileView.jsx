import { Star } from "lucide-react";

export function FriendProfileView(props) {
    function acceptACB() {
        props.onAccept();
    }

    function declineACB() {
        props.onDecline();
        window.location.hash = "#/you";
    }

    function removeACB() {
        props.onRemove();
    }

    function confirmRemoveACB() {
        props.onConfirmRemove();
        window.location.hash = "#/you";
    }

    function cancelRemoveACB() {
        props.onCancelRemove();
    }

    function blockACB() {
        props.onBlock();
    }

    function confirmBlockACB() {
        props.onConfirmBlock();
        window.location.hash = "#/you";
    }

    function cancelBlockACB() {
        props.onCancelBlock();
    }

    return (
        <div className="col">
            <a href="#/you" className="sub">← Back</a>
            <div className="card row">
                <div className="avatar">{props.friend.username.slice(0, 2).toUpperCase()}</div>
                <div>
                    <div className="t2">{props.friend.username}</div>
                    <div className="sub">Friend code {props.friend.friendCode}</div>
                    {props.mutual > 0 && (
                        <div className="sub">
                            {props.mutual} {props.mutual === 1 ? "mutual friend" : "mutual friends"}
                        </div>
                    )}
                </div>
            </div>
            <div className="card between">
                <div className="sub">Reputation</div>
                <span className="pill sm"><Star size={14} className="star" /> {props.friend.rep ?? "—"}</span>
            </div>
            {props.isRequest && (
                <div className="card col">
                    <div className="t2">{props.friend.username} wants to be your friend</div>
                    <div className="row">
                        <button className="pill sm on" onClick={acceptACB}>Accept</button>
                        <button className="pill sm" onClick={declineACB}>Decline</button>
                    </div>
                </div>
            )}
            {!props.isRequest && (props.confirmingRemove ? (
                <div className="card between">
                    <div className="t2">Remove {props.friend.username}?</div>
                    <div className="row">
                        <button className="pill sm on" onClick={confirmRemoveACB}>Yes</button>
                        <button className="pill sm" onClick={cancelRemoveACB}>No</button>
                    </div>
                </div>
            ) : (
                <button className="pill" onClick={removeACB}>Remove friend</button>
            ))}
            {props.confirmingBlock ? (
                <div className="card col">
                    <div className="t2">Block {props.friend.username}?</div>
                    <div className="sub">They are removed and can't be found until you unblock them.</div>
                    <div className="row">
                        <button className="pill sm on" onClick={confirmBlockACB}>Block</button>
                        <button className="pill sm" onClick={cancelBlockACB}>Cancel</button>
                    </div>
                </div>
            ) : (
                <button className="pill" onClick={blockACB}>Block</button>
            )}
        </div>
    );
}