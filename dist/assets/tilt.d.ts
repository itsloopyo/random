import type { CameraTilt, CameraTiltReport } from '../types.js';
import { type TiltReply, type TiltRequest } from './protocol.js';
/** The tracker's end of it: crates/headshot-wasm's HeadTracker. */
export interface TiltTracker {
    startCameraTilt(): void;
    cameraTiltMeasured(read: CameraTilt, turnDeg: number): CameraTilt | null;
    cameraTiltFailed(): void;
    levelByGravity(x: number, y: number, z: number, screenAngleDeg: number): {
        rollDeg: number;
        pitchDeg: number;
    } | null;
    clearCameraTilt(): void;
    setTurn(clockwiseDeg: number): void;
}
/** A tilt worker, as the tracker worker uses one. */
export interface TiltWorker {
    postMessage(m: TiltRequest, transfer: Transferable[]): void;
    terminate(): void;
    onmessage: ((e: {
        data: TiltReply;
    }) => void) | null;
    onerror: ((e: {
        message?: string;
        preventDefault(): void;
    }) => void) | null;
}
export interface Grey {
    luma: Uint8Array;
    width: number;
    height: number;
}
export declare class TiltWatch {
    private readonly tracker;
    private readonly spawn;
    private readonly tell;
    private readonly cpuOnly;
    /** How the page said the tilt is to be found: not at all until it says. */
    private by;
    /** The net's measuring starts at the next pose, so that loading it never holds the first pose up. */
    private due;
    private worker;
    /** Counts each measuring started, so that an answer to an older one is let go. */
    private generation;
    /** The turn the tracker has been told, and the one the last frame read was turned by. */
    private turn;
    private frameTurn;
    private shape;
    constructor(tracker: TiltTracker, spawn: () => TiltWorker, tell: (report: CameraTiltReport) => void, cpuOnly: boolean);
    /** The page's word on it, once a start: not at all, by the net, or by the device's gravity (which the page then sends). */
    configure(measure: boolean, byGravity: boolean): void;
    /** Before a frame is read, turned `turn` degrees clockwise and `width` x `height` as read. */
    beforeFrame(turn: number, width: number, height: number): void;
    /** After a frame is read: sends it to be measured if the tracker asks, and starts the measuring at the first pose. */
    afterFrame(measureTilt: boolean, posed: boolean, grey: Grey): void;
    /** The device's gravity, held still, as the page read it, with the screen's angle then and the turn the page said for it. */
    gravity(x: number, y: number, z: number, screenAngleDeg: number, turn: number): void;
    private restart;
    private end;
    private failed;
    private send;
    private started;
}
