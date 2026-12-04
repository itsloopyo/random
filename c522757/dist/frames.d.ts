import type { ToTracker } from './assets/protocol.js';
/**
 * How a running browser tracker's camera frames reach its tracker worker: straight from a copy
 * of the camera's track where the browser can hand one to a worker, and otherwise taken from
 * the video on the page's thread as it shows each.
 */
export declare class CameraFrames {
    private readonly video;
    private readonly send;
    private readonly fail;
    private readonly stopped;
    /** Where the frames are taken (see HeadTracker.frames). */
    where: 'worker' | 'page';
    /** The tracker's own copy of the camera track, when its frames go straight to the worker. */
    private ownTrack;
    /** While the frames go to the worker, a once-a-second check on the camera. */
    private watch;
    private callback;
    /** A frame sent from the page is being read; frames that come meanwhile are let go. */
    private busy;
    private readonly source;
    private readonly camera;
    private shownHz;
    private countFrom;
    /** `fail` ends the tracker; `stopped` says whether it has ended. */
    constructor(video: HTMLVideoElement, send: (m: ToTracker, transfer?: Transferable[]) => void, fail: (e: Error) => void, stopped: () => boolean);
    /** Starts sending frames, to the worker where the browser can and otherwise from the page. */
    start(): void;
    /**
     * Safari on an iPhone and an iPad hands the page its front camera's frames the sensor's way up
     * whichever way the device is held, and marks no turn on them (VideoFrame has no rotation
     * there), though the video on the page is shown upright. An iPhone held upright has the face
     * lying 90 degrees to the left, with the volume buttons on top it is upright (screen angle
     * 270), and with them underneath it is upside down. An iPad's face is upright in landscape with
     * its buttons on the bottom edge, which its Safari gives as screen angle 180, and its frames turn
     * the other way from an iPhone's as the screen's angle grows: turned the iPhone's way, both
     * portrait poses found no head. This is the screen angle at which the frames come upright, or
     * null where they are not turned. Other cameras have not been seen to do this.
     */
    private readonly uprightAt;
    /** 1 where the frames are turned clockwise as the screen's angle grows, -1 the other way. */
    private readonly turnsWithScreen;
    private readonly sendTurn;
    /** The tracker read the frame the page sent last. */
    read(): void;
    /** The worker could not read the camera's track: the frames are taken on the page. */
    refused(): void;
    /** Stops taking frames. The tracker's copy of the track is let go by `release`. */
    halt(): void;
    release(): void;
    private readonly onFrame;
    private onPage;
    /** Sends the camera's frames straight to the tracker worker where the browser can; false where not. */
    private toWorker;
}
