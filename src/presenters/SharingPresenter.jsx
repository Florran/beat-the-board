import { observer } from "mobx-react-lite";
import { isTooEarlyForTrip } from "../LiveMeetupModel";
import { SharingView } from "../views/SharingView";
import { SharingChangedView } from "../views/SharingChangedView";
import { SharingStoppedView } from "../views/SharingStoppedView";
import { RemovingPositionView } from "../views/RemovingPositionView";

const Sharing = observer(
  function SharingRenderer(props) {
    const model = props.model;
    const id = model.sharingMeetupId();
    const stoppedId = model.stoppedMeetupId();
    // a failed removal has its own error message
    const removing = model.removingPosition && !model.syncErrors.positions;

    function stopACB() {
      model.stopSharing();
    }
    function retryACB() {
      model.retryMyLocation();
    }
    function shareAgainACB() {
      model.shareAgain(stoppedId);
    }

    function chooseACB(enabled) {
      model.setAutoShareLocation(enabled);
    }

    if (model.sharingChanged) return <SharingChangedView onChoose={chooseACB} />;
    if (stoppedId) {
      return <SharingStoppedView title={model.findMeetup(stoppedId).title} removing={removing} onShareAgain={shareAgainACB} />;
    }
    if (!id) return removing ? <RemovingPositionView /> : null;

    const meetup = model.findMeetup(id);
    return (
      <SharingView
        title={meetup.title}
        otherMeetup={!!props.meetupId && props.meetupId !== id}
        mapOnly={isTooEarlyForTrip(meetup, model.now)}
        failed={!!model.myLocationError}
        locating={!model.myLocation}
        onStop={stopACB}
        onRetry={retryACB}
      />
    );
  }
);

export { Sharing };
