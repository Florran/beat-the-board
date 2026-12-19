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

  function failedCB(post) {
    // the clicked button disappears, so the keyboard focus moves to the chat instead of being lost
    function focusChat(evt) {
      evt.currentTarget.closest("section").focus();
    }
    function retryClickACB(evt) {
      focusChat(evt);
      props.onRetry(post.id);
    }
    function removeClickACB(evt) {
      focusChat(evt);
      props.onRemove(post.id);
    }
    return (
      <div key={post.id} className="feedItem">
        <p>{post.text}</p>
        <p className="sub error" role="alert">Could not send this message</p>
        <div className="row">
          {props.canRetry && <button type="button" className="pill sm" onClick={retryClickACB}>Try again</button>}
          <button type="button" className="pill sm" onClick={removeClickACB}>Remove</button>
        </div>
      </div>
    );
  }

  // the list is there before the first message, otherwise screen readers don't read that one out
  function renderPosts() {
    if (props.loading && props.items.length === 0) return props.error ? null : <SuspenseView promise="loading" />;
    return (
      <div className="col feedList" role="log" aria-live="polite">
        {props.items.length === 0 ? <p className="sub">No messages yet</p> : props.items.map(postCB)}
      </div>
    );
  }

  if (!props.saved) {
    return (
      <section className="card col" aria-label="Chat">
        <div className="t1">Chat</div>
        <p className="sub">The chat opens when the meetup is saved</p>
      </section>
    );
  }

  return (
    <section className="card col" aria-label="Chat" tabIndex={-1}>
      <div className="t1">Chat</div>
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
            <button type="submit" className="pill sm on" aria-disabled={!props.canSend}>Send</button>
          </div>
          {props.showCount && <span className="sub">{props.text.length}/{props.maxLength}</span>}
          {props.quickMessages.length > 0 && <div className="row feedQuick">{props.quickMessages.map(quickButtonCB)}</div>}
        </form>
      ) : (
        <p className="sub">The chat is closed</p>
      )}
      <ErrorsView errors={[props.error]} />
      {props.failed.map(failedCB)}
      {renderPosts()}
    </section>
  );
}
