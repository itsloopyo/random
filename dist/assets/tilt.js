// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
import { describe } from './protocol.js';
export class TiltWatch {
    tracker;
    spawn;
    tell;
    cpuOnly;
    /** How the page said the tilt is to be found: not at all until it says. */
    by = null;
    /** The net's measuring starts at the next pose, so that loading it never holds the first pose up. */
    due = false;
    worker = null;
    /** Counts each measuring started, so that an answer to an older one is let go. */
    generation = 0;
    /** The turn the tracker has been told, and the one the last frame read was turned by. */
    turn = 0;
    frameTurn = 0;
    shape = null;
    constructor(tracker, spawn, tell, cpuOnly) {
        this.tracker = tracker;
        this.spawn = spawn;
        this.tell = tell;
        this.cpuOnly = cpuOnly;
    }
    /** The page's word on it, once a start: not at all, by the net, or by the device's gravity (which the page then sends). */
    configure(measure, byGravity) {
        if (!measure)
            return;
        this.by = byGravity ? 'gravity' : 'net';
        if (byGravity)
            this.tell({ measuring: true });
        else
            this.due = true;
    }
    /** Before a frame is read, turned `turn` degrees clockwise and `width` x `height` as read. */
    beforeFrame(turn, width, height) {
        const turned = turn !== this.frameTurn;
        this.frameTurn = turn;
        if (turn !== this.turn) {
            this.tracker.setTurn(turn);
            this.turn = turn;
        }
        const was = this.shape;
        this.shape = [width, height];
        // Frames that came the other way about with no turn of ours (a browser that turns them with the screen itself) are
        // turned by a quarter one way or the other: their up is not known until it is found again.
        if (!turned && was && width !== height && was[0] === height && was[1] === width && this.by) {
            if (this.by === 'gravity') {
                this.tracker.clearCameraTilt();
                this.tell({ measuring: true });
            }
            else if (!this.due)
                this.restart();
        }
    }
    /** After a frame is read: sends it to be measured if the tracker asks, and starts the measuring at the first pose. */
    afterFrame(measureTilt, posed, grey) {
        if (measureTilt)
            this.send(grey);
        if (this.due && posed) {
            this.due = false;
            this.restart();
        }
    }
    /** The device's gravity, held still, as the page read it, with the screen's angle then and the turn the page said for it. */
    gravity(x, y, z, screenAngleDeg, turn) {
        if (this.by !== 'gravity')
            return;
        // (It is for frames turned so, which may not have been read yet.)
        if (turn !== this.turn) {
            this.tracker.setTurn(turn);
            this.turn = turn;
        }
        const levelled = this.tracker.levelByGravity(x, y, z, screenAngleDeg);
        if (levelled)
            this.tell({ ...levelled, source: 'gravity' });
    }
    restart() {
        this.generation++;
        this.tracker.startCameraTilt();
        this.tell({ measuring: true });
    }
    end() {
        this.worker?.terminate();
        this.worker = null;
    }
    failed(why) {
        this.tracker.cameraTiltFailed();
        this.end();
        this.tell({ error: why });
    }
    send(grey) {
        try {
            if (!this.worker)
                this.worker = this.started();
            const luma = grey.luma.slice();
            this.worker.postMessage({ luma, width: grey.width, height: grey.height, turn: this.turn, generation: this.generation, cpuOnly: this.cpuOnly }, [luma.buffer]);
        }
        catch (e) {
            // (A page whose policy refuses the worker, or a browser with no workers in workers: tracking goes on.)
            this.failed(`the camera tilt worker could not be started: ${describe(e)}`);
        }
    }
    started() {
        const w = this.spawn();
        w.onmessage = ({ data }) => {
            // (An answer from a worker let go, or to a measuring started again since.)
            if (w !== this.worker || data.generation !== this.generation)
                return;
            if ('error' in data)
                return this.failed(data.error);
            const levelled = this.tracker.cameraTiltMeasured(data.tilt, data.turn);
            if (levelled) {
                this.end();
                this.tell({ ...levelled, ranOn: data.ranOn, ...(data.gpuRefused ? { gpuRefused: data.gpuRefused } : {}) });
            }
        };
        w.onerror = (e) => {
            // (Tracking goes on without the tilt: the error is told as the tilt's, not left to end the tracker.)
            e.preventDefault();
            if (w === this.worker)
                this.failed(`the camera tilt worker failed: ${e.message || 'its script did not load'}`);
        };
        return w;
    }
}
