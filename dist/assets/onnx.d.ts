import * as ort from './ort/ort.webgpu.min.mjs';
import type * as Ort from 'onnxruntime-web';
export { ort };
export declare const sessionOptions: (backend: 'wasm' | 'webgpu') => Ort.InferenceSession.SessionOptions;
export declare const describe: (e: unknown) => string;
