// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
import { smoothedHost } from './smoothed.js';
/** How much firmer the filter after Hold is for ARKit than a page asks (0 to 1, the knob's scale, up to 1): an iPad
 *  held in the hands wobbles, and its poses come at 60 a second to a page that may draw fewer, so the view judders at
 *  what suits a webcam on a desk. (The core's output::ARKIT_FIRMER_AFTER_HOLD.) */
const FIRMER_AFTER_HOLD = 0.15;
/**
 * The app's ARKit tracker, as a NativeHost to give startHeadTracker (or prepareHeadTracker)
 * as `native`; undefined where the page is not in an iOS app that has registered the plugin.
 */
export function arkitHost() {
    const cap = typeof window === 'undefined' ? undefined : window.Capacitor;
    if (!cap?.isNativePlatform?.() || cap.getPlatform?.() !== 'ios')
        return undefined;
    const plugin = cap.Plugins?.HeadshotARKit;
    if (!plugin)
        return undefined;
    let host = hosts.get(plugin);
    if (!host)
        hosts.set(plugin, (host = hostFor(plugin)));
    return host;
}
/** The one host each plugin has: there is one tracker behind it, and a host is what src/native.ts keeps one tracker running on.
 *  (A host made for each call would leave the first tracker listening to the second's lines, and its close would turn the
 *  second's camera off.) */
const hosts = new WeakMap();
function hostFor(plugin) {
    let listening = null;
    /** Counts the opens: an open overtaken by another, or by a close, while it waited does nothing more (above all it
     *  does not take down the newer one's listener). */
    let opened = 0;
    /** The listener of the open now, for a failure of the host's own to reach as the tracker's error line. */
    let listeningTo = null;
    const unlisten = () => {
        const was = listening;
        listening = null;
        void was?.then((l) => l.remove()).catch((e) => console.error("headshot: the ARKit tracker's listener could not be removed:", e));
    };
    // (Its poses are smoothed in the page, always: src/smoothed.ts.)
    return smoothedHost({
        async open(listener) {
            const mine = ++opened;
            unlisten();
            const mineListener = (line) => {
                if (mine === opened)
                    listener(line);
            };
            listeningTo = mineListener;
            const mineListening = plugin.addListener('line', (e) => mineListener(e.line));
            listening = mineListening;
            await mineListening;
            if (mine !== opened)
                return false;
            const { available } = await plugin.open();
            if (!available && mine === opened)
                unlisten();
            return available && mine === opened;
        },
        send(line) {
            // (A line not sent fails what waits on its answer at once, with why, rather than when that wait gives up.)
            const to = listeningTo;
            void plugin.send({ line }).catch((e) => {
                const message = `a line could not be sent to the ARKit tracker: ${e instanceof Error ? e.message : String(e)}`;
                if (to && to === listeningTo)
                    to(JSON.stringify({ type: 'error', message }));
                else
                    console.error(`headshot: ${message}`);
            });
        },
        close() {
            opened++;
            listeningTo = null;
            unlisten();
            void plugin.close().catch((e) => console.error('headshot: the ARKit tracker could not be closed, so its camera may still be on:', e));
        },
        async cameras() {
            return (await plugin.cameras()).cameras;
        },
    }, FIRMER_AFTER_HOLD);
}
