// Tabs for the same account share one Firestore marker. Keep a shared lock while
// this tab has GPS. The last tab to leave is responsible for removing the marker.
// A tab can start sharing after that check, while the deletion is still on its way,
// so active tabs are always told to publish again once the marker is gone.
const REPLY_WAIT = 200; // ms for the other tabs to say that they have a marker to remove

export function locationTabs(onRemoved, onSigningOut) {
    const locks = globalThis.window?.navigator?.locks;
    const channel = globalThis.window?.BroadcastChannel
        ? new window.BroadcastChannel("btb.marker") : null;
    let active = null;
    let release = null;
    let busyTabs = 0; // tabs that are removing their markers because this one signs out
    let allDone = null;

    function name(target) {
        return "btb.marker." + JSON.stringify([target.uid, target.meetupId]);
    }

    function follow(target) {
        const next = target && name(target);
        if (next === active) return;
        if (release) release();
        release = null;
        active = next;
        if (!active || !locks) return;
        const held = new Promise(resolve => { release = resolve; });
        locks.request(active, { mode: "shared" }, () => held).catch(() => {});
    }

    async function canRemove(target) {
        if (!locks) return true;
        return locks.request(name(target), { ifAvailable: true }, lock => !!lock);
    }

    function removed(target) {
        channel?.postMessage(name(target));
    }
    // Signing out in one tab signs out the others too, which then can't remove their markers.
    // Waits for the tabs that answer. A tab that never finishes is up to the caller's time limit
    async function signingOut(uid) {
        if (!channel) return;
        busyTabs = 0;
        channel.postMessage({ signingOut: uid });
        await new Promise(resolve => setTimeout(resolve, REPLY_WAIT));
        if (busyTabs > 0) await new Promise(resolve => { allDone = resolve; });
    }
    async function answerSigningOut(uid) {
        const removal = onSigningOut(uid);
        if (!removal) return;
        channel.postMessage({ busy: 1 });
        await removal;
        channel.postMessage({ busy: -1 });
    }
    function messageACB(event) {
        if (event.data?.signingOut) answerSigningOut(event.data.signingOut);
        else if (event.data?.busy) {
            busyTabs += event.data.busy;
            if (busyTabs <= 0 && allDone) allDone();
        }
        else if (active && event.data === active) onRemoved();
    }
    channel?.addEventListener("message", messageACB);
    return { follow, canRemove, removed, signingOut };
}
