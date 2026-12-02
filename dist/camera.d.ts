import type { Camera } from './types.js';
import type { NativeHost } from './native.js';
/**
 * The cameras the page can open. Empty until the page has been let use a camera: until then a
 * browser lists cameras without ids. Given the app's native tracker, the cameras that can
 * open, which are named whether or not the app has been let use one. A camera's id is not the
 * same in both, so list them for the tracker there is: prepare it first, and give `native` only
 * when its `backend` is "native" (one that did not come up leaves the page tracking in the browser).
 */
export declare function listCameras(native?: NativeHost): Promise<Camera[]>;
/** A camera opened and playing in a video of its own. */
export interface Opened {
    video: HTMLVideoElement;
    stream: MediaStream;
}
export declare function openCamera(cameraId: string | undefined): Promise<Opened>;
export declare const stopStream: (stream: MediaStream) => void;
