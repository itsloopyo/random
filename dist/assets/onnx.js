// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
// ONNX Runtime's web build as the tracker and lane workers run it: from the copy beside them,
// on one thread each, as the lane's nets run beside the frame loop and the tracker worker's
// only when a head is first found, beside the pose workers.
import * as ort from './ort/ort.webgpu.min.mjs';
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href;
ort.env.wasm.numThreads = 1;
ort.env.logLevel = 'error';
export { ort };
export const sessionOptions = (backend) => ({ executionProviders: [backend], graphOptimizationLevel: 'all', logSeverityLevel: 3 });
export const describe = (e) => (e instanceof Error ? e.message : String(e));
