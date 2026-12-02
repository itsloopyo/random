import type { NativeHost } from './native.js';
/**
 * `host`, with its poses smoothed in the page. `firmer` (0 to 1, the knob's scale) is added to
 * the filter after Hold: ARKit's, for an iPad held in the hands.
 */
export declare function smoothedHost(host: NativeHost, firmer?: number): NativeHost;
