import { hasArrived } from "./LiveMeetupModel";
import { nextMeetup } from "./utilities";

// Asks the browser once for where the user is, the same order SL and Leaflet use
export function watchMyLocation(onLocation, onError) {
    if (!navigator.geolocation) {
        onError(new Error("This browser can't share its location"));
        return function nothingToStopACB() { };
    }

    function positionACB(position) {
        const { latitude, longitude, accuracy } = position.coords;
        onLocation([latitude, longitude], accuracy, position.timestamp);
    }

    // a position up to 10 seconds old is fine
    const watchId = navigator.geolocation.watchPosition(positionACB, onError, { enableHighAccuracy: true, maximumAge: 10000 });

    return function stopWatchingACB() {
        navigator.geolocation.clearWatch(watchId);
    };
}

// Wake up at the start instead of waiting for the next 30-second clock tick.
export function scheduleLocationSharing(model, watchFunction) {
    let timer;
    function upcomingStartACB() {
        if (!model.autoShareLocation || !model.profile) return null;
        const next = nextMeetup(model.meetups, model.now, model.profile.uid);
        return next && next.startTime > model.now ? next.startTime : null;
    }
    function wakeACB() {
        model.tick();
        scheduleStartACB(upcomingStartACB());
    }
    function scheduleStartACB(start) {
        clearTimeout(timer);
        if (start) timer = setTimeout(wakeACB, Math.min(2147483647, Math.max(0, start - Date.now())));
    }
    watchFunction(upcomingStartACB, scheduleStartACB, { fireImmediately: true });
}

export function connectLocationWatch(model, watchFunction) {
    let stopMyLocation = null;
    function myLocationWatchACB() {
      const meetup = model.findMeetup(model.plannedMeetupId);
      const routing = meetup?.coord && model.routeStart() === "gps" && !hasArrived(meetup, model.profile.uid);
      const needed = routing || model.sharingMeetupId();
      return needed ? "on " + model.myLocationAttempt : "";
    }
    function gotMyLocationACB(location, accuracy, timestamp) {
      model.setMyLocation(location, accuracy, timestamp);
    }
    function myLocationErrorACB(error) {
      model.setMyLocationError(error);
    }
    function myLocationWatchChangedACB(on) {
      if (stopMyLocation) stopMyLocation();
      stopMyLocation = on ? watchMyLocation(gotMyLocationACB, myLocationErrorACB) : null;
      if (!on) model.setMyLocation(null); // so an old position is never shared or used later
    }
    watchFunction(myLocationWatchACB, myLocationWatchChangedACB, { fireImmediately: true });
}
