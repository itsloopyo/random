// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
/**
 * `host`, with its poses smoothed in the page. `firmer` (0 to 1, the knob's scale) is added to
 * the filter after Hold: ARKit's, for an iPad held in the hands.
 */
export function smoothedHost(host, firmer = 0) {
    let filter = null;
    let loading = null;
    /** The smoothing asked for last, for a filter made after it was asked. */
    let asked = null;
    /** As asked, `firmer` added to the filter after Hold. (Until a smoothing is asked for, the filter's own default:
     *  headshot-wasm's PoseFilter, the core's output::WEBCAM_SMOOTHING with One Euro after Hold; a host keeps none of its
     *  own.) */
    const set = (f, s) => {
        const after = firmer && s.filter === 'hold' && s.afterHold > 0 ? Math.min(1, s.afterHold + firmer) : s.afterHold;
        f.setSmoothing(s.filter, s.amount, s.holdMoves, after, s.afterHoldFilter);
    };
    /** Counts the opens, so that the lines of a tracker opened before are not passed to the next's listener. */
    let opened = 0;
    const load = () => {
        loading ??= (async () => {
            const wasm = await import('./assets/headshot_wasm.js');
            await wasm.default({ module_or_path: new URL('./assets/headshot_wasm_bg.wasm', import.meta.url) });
            filter = new wasm.PoseFilter();
            if (asked)
                set(filter, asked);
            return filter;
        })();
        loading.catch(() => (loading = null));
        return loading;
    };
    const smooth = (f, line) => {
        let m;
        try {
            m = JSON.parse(line);
        }
        catch {
            // (Not JSON: passed on, for src/native.ts to say the tracker wrote a line that is not.)
            return line;
        }
        if (m.type !== 'frame' || !m.read)
            return line;
        // (A new centre: the smoothing starts again from it, as the page's tracker's does.)
        if (m.centre === 'taken' || m.pose?.recentered)
            f.reset();
        if (!m.pose)
            return line;
        const p = m.pose;
        const [x, y, z, yaw, pitch, roll, qx, qy, qz, qw] = f.filter(p.x, p.y, p.z, p.yaw, p.pitch, p.roll, p.captureMs);
        Object.assign(p, { x, y, z, yaw, pitch, roll, qx, qy, qz, qw });
        return JSON.stringify(m);
    };
    return {
        async open(listener) {
            const mine = ++opened;
            const f = await load();
            f.reset();
            return host.open((line) => {
                if (mine === opened)
                    listener(smooth(f, line));
            });
        },
        send(line) {
            // (Kept, for the smoothing done here; and passed on all the same, for the tracker to answer.)
            if (line.includes('"smoothing"')) {
                let m;
                try {
                    m = JSON.parse(line);
                }
                catch {
                    // (Not JSON: the tracker says so.)
                }
                if (m?.type === 'smoothing') {
                    const s = { filter: m.filter, amount: m.amount, holdMoves: m.holdMoves, afterHold: m.afterHold, afterHoldFilter: m.afterHoldFilter };
                    // (A smoothing the filter refuses is thrown to the caller, and not kept for a filter made later.)
                    if (filter)
                        set(filter, s);
                    asked = s;
                }
            }
            host.send(line);
        },
        close() {
            opened++;
            host.close();
        },
        cameras: () => host.cameras(),
    };
}
