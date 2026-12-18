// Asks the browser once for where the user is, the same order SL and Leaflet use
export function getMyLocation() {
    return new Promise(function askBrowserACB(resolve, reject) {
        if (!navigator.geolocation) {
            reject(new Error("This browser can't share its location"));
            return;
        }

        function positionACB(position) {
            resolve([position.coords.latitude, position.coords.longitude]);
        }

        navigator.geolocation.getCurrentPosition(positionACB, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    });
}
