import type { NativeHost } from './native.js';
declare global {
    interface Window {
        Capacitor?: {
            isNativePlatform?(): boolean;
            getPlatform?(): string;
            Plugins?: Record<string, unknown>;
        };
    }
}
/**
 * The app's ARKit tracker, as a NativeHost to give startHeadTracker (or prepareHeadTracker)
 * as `native`; undefined where the page is not in an iOS app that has registered the plugin.
 */
export declare function arkitHost(): NativeHost | undefined;
