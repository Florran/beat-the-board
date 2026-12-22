// Asks the browser once for where the user is, the same order SL and Leaflet use
export function watchMyLocation(onLocation, onError) {
    if (!navigator.geolocation) {
        onError(new Error("This browser can't share its location"));
        return function nothingToStopACB() { };
    }

    function positionACB(position) {
        onLocation([position.coords.latitude, position.coords.longitude]);
    }

    // a position up to 10 seconds old is fine
    const watchId = navigator.geolocation.watchPosition(positionACB, onError, { enableHighAccuracy: true, maximumAge: 10000 });

    return function stopWatchingACB() {
        navigator.geolocation.clearWatch(watchId);
    };
}
