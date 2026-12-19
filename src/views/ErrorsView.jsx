// Shows every error in the list, empty places are skipped
export function ErrorsView(props) {
  function errorCB(error) {
    return <p key={error} className="sub error" role="alert">{error}</p>;
  }

  return props.errors.filter(Boolean).map(errorCB);
}
