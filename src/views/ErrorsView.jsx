export function ErrorsView(props) {
  function errorCB(error, index) {
    return <p key={index} className="sub error" role="alert">{error}</p>;
  }

  return props.errors.filter(Boolean).map(errorCB);
}
