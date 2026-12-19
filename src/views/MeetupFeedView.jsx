import { ErrorsView } from "./ErrorsView";
import { SuspenseView } from "./SuspenseView";

export function MeetupFeedView(props) {
  function textChangeACB(evt) {
    props.onTextChange(evt.target.value);
  }
  function submitACB(evt) {
    evt.preventDefault();
    props.onSend();
  }

  function quickButtonCB(message) {
    function quickClickACB() {
      props.onQuick(message);
    }
    return <button key={message} type="button" className="pill sm" onClick={quickClickACB}>{message}</button>;
  }

  function postCB(item) {
    return (
      <div key={item.id} className="feedItem">
        <div className="between">
          <span className="t2">{item.name}</span>
          <span className="sub">{item.pending ? "Sending…" : item.time}</span>
        </div>
        <p>{item.text}</p>
      </div>
    );
  }

  function postsCB() {
    if (props.loading) return <SuspenseView promise="loading" />;
    if (props.items.length === 0) return <p className="sub">No messages yet</p>;
    return <div className="col feedList" role="log" aria-live="polite">{props.items.map(postCB)}</div>;
  }

  return (
    <section className="card col" aria-label="Chat">
      <div className="t1">Chat ({props.items.length})</div>
      {props.open ? (
        <form className="col" onSubmit={submitACB}>
          <div className="row">
            <input
              className="field"
              aria-label="Message"
              placeholder="Write to the group"
              value={props.text}
              maxLength={props.maxLength}
              enterKeyHint="send"
              autoComplete="off"
              onChange={textChangeACB}
            />
            <button type="submit" className="pill sm on" disabled={!props.canSend}>Send</button>
          </div>
          {props.showCount && <span className="sub">{props.text.length}/{props.maxLength}</span>}
          {props.quickMessages.length > 0 && <div className="row feedQuick">{props.quickMessages.map(quickButtonCB)}</div>}
        </form>
      ) : (
        <p className="sub">The chat is closed</p>
      )}
      <ErrorsView errors={props.errors} />
      {postsCB()}
    </section>
  );
}
