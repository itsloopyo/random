// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
import { describe, ort, sessionOptions } from './onnx.js';
import { CROP, CROP_FLOATS, LOC_H, LOC_W } from './protocol.js';
const options = sessionOptions('wasm');
self.onmessage = async (e) => {
    const port = e.data.port;
    let localizer, landmarks;
    try {
        [localizer, landmarks] = await Promise.all([
            ort.InferenceSession.create(new URL('./models/head-localizer.onnx', import.meta.url).href, options),
            ort.InferenceSession.create(new URL('./models/head-landmarks.onnx', import.meta.url).href, options),
        ]);
        // (A first read of each, as the frame loop's nets have, before the lane says it is ready.)
        await localizer.run({ x: new ort.Tensor('float32', new Float32Array(LOC_H * LOC_W), [1, 1, LOC_H, LOC_W]) });
        await landmarks.run({ input: new ort.Tensor('float32', new Float32Array(CROP_FLOATS), [1, 1, CROP, CROP]) });
    }
    catch (err) {
        port.postMessage({ id: -1, error: `the lane's nets did not load: ${describe(err)}` });
        return;
    }
    port.onmessage = async (m) => {
        const { id, net, input } = m.data;
        try {
            const out = net === 'localizer'
                ? (await localizer.run({ x: new ort.Tensor('float32', input, [1, 1, LOC_H, LOC_W]) })).logit_box
                : (await landmarks.run({ input: new ort.Tensor('float32', input, [1, 1, CROP, CROP]) })).visibility;
            const output = out.data;
            port.postMessage({ id, output }, [output.buffer]);
        }
        catch (err) {
            port.postMessage({ id, error: `${net}: ${describe(err)}` });
        }
    };
    port.postMessage({ id: -1, output: new Float32Array(0) });
};
