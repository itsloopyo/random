// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
import { CROP_FLOATS, POSE_NET_FILES, POSE_READ_FLOATS } from './protocol.js';
async function load(poseNet) {
    const fetchBytes = async (name) => {
        const r = await fetch(new URL(name, import.meta.url));
        if (!r.ok)
            throw new Error(`${name}: ${r.status} ${r.statusText}`);
        return new Uint8Array(await r.arrayBuffer());
    };
    const [relaxed, weights] = await Promise.all([fetchBytes('./headshot_posenet_relaxed.wasm'), fetchBytes(`./models/${POSE_NET_FILES[poseNet]}-u7.bin`)]);
    // (A browser without relaxed SIMD refuses the whole module, so the other is built without it.)
    const simd = WebAssembly.validate(relaxed) ? 'relaxed' : 'plain';
    const bytes = simd === 'relaxed' ? relaxed : await fetchBytes('./headshot_posenet_simd.wasm');
    const net = (await WebAssembly.instantiate(bytes, {})).instance.exports;
    const p = net.hs_alloc(weights.length);
    new Uint8Array(net.memory.buffer, p, weights.length).set(weights);
    const failed = net.hs_load(p, weights.length);
    if (failed)
        throw new Error(new TextDecoder().decode(new Uint8Array(net.memory.buffer, net.hs_error(), failed)));
    // One read before the first frame's, which would otherwise pay for the engine compiling the
    // module's hot code and for the buffers' first growth.
    net.hs_input(1);
    net.hs_run(1);
    return { net, simd };
}
self.onmessage = async (e) => {
    const port = e.data.port;
    let net, simd;
    try {
        ({ net, simd } = await load(e.data.net));
    }
    catch (err) {
        port.postMessage({ id: -1, error: `the pose net did not load: ${err instanceof Error ? err.message : String(err)}` });
        return;
    }
    /** Why the module stopped, once it has: after a trap its state is not to be trusted again. */
    let trapped = null;
    port.onmessage = (m) => {
        const { id, inputs, count } = m.data;
        try {
            if (trapped)
                throw new Error(trapped);
            if (inputs.length !== count * CROP_FLOATS)
                throw new Error(`${inputs.length} floats for ${count} inputs`);
            // (Memory may grow at the first run of a larger batch, so each view is made after the call it follows.)
            new Float32Array(net.memory.buffer, net.hs_input(count), count * CROP_FLOATS).set(inputs);
            const at = net.hs_run(count);
            const output = new Float32Array(net.memory.buffer, at, count * POSE_READ_FLOATS).slice();
            port.postMessage({ id, output }, [output.buffer]);
        }
        catch (err) {
            if (err instanceof WebAssembly.RuntimeError)
                trapped = `it stopped on an internal error (${err.message})`;
            port.postMessage({ id, error: `the pose net: ${err instanceof Error ? err.message : String(err)}` });
        }
    };
    port.postMessage({ id: -1, output: new Float32Array(0), simd });
};
