import { observer } from "mobx-react-lite";
import { SharingView } from "../views/SharingView";

export const Sharing = observer(
  function SharingRenderer(props) {
    const model = props.model;
    const id = model.sharingMeetupId();
    if (!id) return null;

    function stopACB() {
      model.stopSharing();
    }
    function retryACB() {
      model.retryMyLocation();
    }

    const meetup = model.findMeetup(id);
    return (
      <SharingView
        title={meetup.title}
        otherMeetup={!!props.meetupId && props.meetupId !== id}
        mapOnly={!model.startedTripMeetupId && model.now < meetup.startTime}
        failed={!!model.myLocationError}
        locating={!model.myLocation}
        onStop={stopACB}
        onRetry={retryACB}
      />
    );
  }
);
