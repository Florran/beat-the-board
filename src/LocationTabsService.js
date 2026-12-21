// Tabs for the same account share one Firestore marker. Keep a shared lock while
// this tab has GPS. The last tab to leave is responsible for removing the marker.
export function locationTabs(onRemoved) {
    const locks = globalThis.window?.navigator?.locks;
    const channel = !locks && globalThis.window?.BroadcastChannel
        ? new window.BroadcastChannel("btb.marker") : null;
    let active = null;
    let release = null;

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
    function removedACB(event) {
        if (active && event.data === active) onRemoved();
    }
    channel?.addEventListener("message", removedACB);
    return { follow, canRemove, removed };
}
