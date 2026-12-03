/**
 * Reads gravity for the tracker. `decide` is called once: true when the device gives gravity (its
 * readings follow through `reading`, a second's mean at a time, until `settled`), false when it
 * does not and the net is to measure the tilt. `camera` is the camera being tracked: only a front
 * camera ("user") is levelled by gravity, as the mapping is for a camera facing the person.
 */
export declare class GravityReader {
    private readonly camera;
    private readonly decide;
    private readonly reading;
    private sum;
    private count;
    private from;
    private timer;
    private decided;
    private byGravity;
    private listening;
    constructor(camera: MediaStreamTrack | undefined, decide: (byGravity: boolean) => void, reading: (x: number, y: number, z: number, screenAngle: number) => void);
    start(): void;
    /** The tracker levelled by a reading: no more are needed until the screen turns. */
    settled(): void;
    /** The tracker let its level go (its frames turned a way it was not told): gravity is read again. */
    readAgain(): void;
    stop(): void;
    private settle;
    private listen;
    private unlisten;
    /** The screen turned: gravity is read again for it. */
    private readonly turned;
    private readonly motion;
}
