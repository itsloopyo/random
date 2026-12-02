import type { Backend, CpuSimd, HeadPose, PoseNet, PoseReads, Smoothing, TrackerStatus } from '../types.js';
/** The side of the crop the pose and landmark nets read (crates/headshot's preprocess::INPUT). */
export declare const CROP = 129;
export declare const CROP_FLOATS: number;
/** The localizer's letterboxed frame (crates/headshot's nets::LOC_W and LOC_H). */
export declare const LOC_W = 288;
export declare const LOC_H = 224;
/** One pose read: position and size, then the rotation as (x, y, z, w). */
export declare const POSE_READ_FLOATS = 7;
/** Page to lane worker, and to each pose worker: the port the tracker worker asks it over. */
export interface PortInit {
    port: MessagePort;
}
/** Page to each pose worker: its port, and which of the package's pose nets it reads with. */
export interface PoseInit extends PortInit {
    net: PoseNet;
}
/** The start of each pose net's file names in dist/assets/models: `<start>-batch.onnx` for the GPU (tools/batch_models.py)
 *  and `<start>-u7.bin` for the CPU (tools/pose_weights.py). */
export declare const POSE_NET_FILES: Readonly<Record<PoseNet, string>>;
/** Tracker worker to lane worker. */
export interface NetRequest {
    id: number;
    net: 'localizer' | 'landmarks';
    input: Float32Array;
}
/** Tracker worker to a pose worker: `count` 129x129 inputs back to back. */
export interface PoseRequest {
    id: number;
    inputs: Float32Array;
    count: number;
}
/** Lane or pose worker to tracker worker. Id -1 says the nets are loaded, or why they could not
 *  be; a pose worker's says which SIMD it reads with. */
export type NetReply = {
    id: number;
    output: Float32Array;
    simd?: CpuSimd;
} | {
    id: number;
    error: string;
};
/** A camera's MediaStreamTrack, sent to a worker: TypeScript's worker types have no MediaStreamTrack. */
export interface CameraTrack {
    stop(): void;
}
export type Turn = 0 | 90 | 180 | 270;
/** Page to tracker worker. */
export type ToTracker = 
/** `poseNetUrl`, where given, is read on ONNX Runtime here in place of `poseNet`, and there are no pose workers. `poseReads` undefined is the tracker's own. */
{
    type: 'init';
    lane: MessagePort;
    pose: MessagePort[];
    backend: 'wasm' | 'webgpu' | 'timed';
    fovDeg: number | undefined;
    smoothing: Smoothing | undefined;
    poseNet: PoseNet;
    poseNetUrl: string | null;
    poseReads: PoseReads | undefined;
}
/** The camera's frames, read in the worker from here on. */
 | {
    type: 'source';
    frames: ReadableStream<VideoFrame> | CameraTrack;
}
/** The frames a second the camera gave over the last second, where the page can count them. */
 | {
    type: 'camera-rate';
    hz: number;
}
/** A frame the page took from a video, and how many frames a second the video is showing. */
 | {
    type: 'frame';
    frame: VideoFrame;
    captureEpochMs: number;
    cameraHz: number | null;
}
/** How far clockwise to turn each camera frame before it is read, for a browser that hands the tracker frames the camera's way up. */
 | {
    type: 'turn';
    clockwise: Turn;
} | {
    type: 'recenter';
}
/** A centre kept from an earlier session, to go on from. */
 | {
    type: 'centre';
    centre: string;
} | {
    type: 'fov';
    fovDeg: number;
} | {
    type: 'smoothing';
    smoothing: Smoothing;
}
/** The pose net's reads a frame, from the next frame read. */
 | {
    type: 'pose-reads';
    reads: PoseReads;
};
/** Tracker worker to page. */
export type FromTracker = 
/** After a timed start, the milliseconds a frame's pose reads took on each path (null where the GPU could not run them) and why the GPU could not, if it could not. */
{
    type: 'ready';
    backend: Backend;
    simd: CpuSimd | null;
    timings: {
        wasm: number;
        webgpu: number | null;
    } | null;
    gpuRefused: string | null;
}
/** The kept centre was read, and goes from the next frame. */
 | {
    type: 'centre-set';
}
/** The kept centre could not be read, and why. */
 | {
    type: 'centre-refused';
    message: string;
}
/** After each frame: whether the tracker read it (or let it go), the pose if it published one, a centre taken or missed at it, and the centre taken, to keep. */
 | {
    type: 'frame';
    read: boolean;
    pose: HeadPose | null;
    centre: 'taken' | 'missed' | null;
    kept: string | null;
    tracking: boolean;
    status: TrackerStatus | null;
}
/** The camera's frames ended (the track stopped). */
 | {
    type: 'ended';
}
/** The worker was sent a camera track it cannot read (no MediaStreamTrackProcessor): the page is to send frames. */
 | {
    type: 'source-refused';
} | {
    type: 'error';
    message: string;
};
