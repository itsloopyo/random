# Third-Party Notices

headshot-runtime's own code is MIT licensed, copyright itsloopyo; see `LICENSE`. The
Headshot models are itsloopyo's own, under the Headshot Model Licence in `models/LICENSE`. It
bundles, compiles in, ports from or credits the third-party work listed below. Each remains
the property of its authors and is used under its own licence.

## What ships

| Component | Version | Licence | How it ships |
|-----------|---------|---------|--------------|
| Headshot models | see below | Headshot Model Licence, copyright itsloopyo | `models/` in this repository; the npm package's `dist/assets/models`, with `models/LICENSE` beside them |
| ONNX Runtime Web (`onnxruntime-web`) | 1.31.1 | MIT | `ort.webgpu.min.mjs` and the `ort-wasm-simd-threaded.asyncify` module and WebAssembly in the npm package's `dist/assets/ort` (the module changed at build time to cap its memory at 512 MB in place of 4 GB), with Microsoft's `LICENSE` and `ThirdPartyNotices.txt` from the v1.31.1 tag beside them |
| Rust crates | as locked in `Cargo.lock` | each its own | Compiled into `headshot_wasm_bg.wasm`; each crate's licence files are in the npm package's `dist/assets/licenses/rust`, gathered at build time by `tools/crate-licenses.sh` |
| Rust standard library | the toolchain in `docker/rust.Dockerfile` | MIT OR Apache-2.0 | Compiled into `headshot_wasm_bg.wasm`, `headshot_posenet_relaxed.wasm` and `headshot_posenet_simd.wasm`; its copyright file is `dist/assets/licenses/rust/RUST-STANDARD-LIBRARY-COPYRIGHT.html` |

The native crate, `headshot-ort`, loads ONNX Runtime from a shared library the host
application provides; no ONNX Runtime binary is in this repository.

A package built with the native tracker (`pixi run native`) also contains, in `dist/host`, for
each system it was built for:

| Component | Version | Licence | Where it is |
|-----------|---------|---------|-------------|
| ONNX Runtime | 1.26.0 | MIT | Its shared library, in the system's folder, with `onnxruntime.LICENSE` and `onnxruntime.ThirdPartyNotices.txt` beside it. On Windows it is built from the source of the commit the NuGet package `Microsoft.ML.OnnxRuntime` 1.26.0 names, with the C runtime and the libraries it builds with (listed in its ThirdPartyNotices) linked in (`tools/build_onnxruntime.py`), and the two files come from that source. Elsewhere it is from that NuGet package (fetched and checked against a digest by `tools/fetch_onnxruntime.py`), and so are the two files |
| Rust crates | as locked in `Cargo.lock` | each its own | Compiled into `headshot-tracker`; each crate's licence files are in the system's folder under `licenses/rust`, gathered at build time by `tools/native_bundle.py` |
| Rust standard library | `rust` in `pixi.toml` | MIT OR Apache-2.0 | Compiled into `headshot-tracker`; its copyright file is `licenses/rust/RUST-STANDARD-LIBRARY-COPYRIGHT.html` in the system's folder |
| headshot-vision (`darwin-arm64` only, from `pixi run vision`) | this repository | MIT, ISC for the opentrack ports and MIT (USC Institute for Creative Technologies) for the ICT-FaceKit points, below | The program in the system's folder: `vision/` linked with `headshot-ffi` and the `headshot` crate, whose crates' licences are among those in `licenses/rust`; `LICENSE` and this file are at the top of `dist` |
| Headshot models | see below | Headshot Model Licence, copyright itsloopyo | `dist/host/models`, with `models/LICENSE` beside them; on `darwin-arm64`, also the Core ML nets made from them (`pose-c4-b4.mlpackage`, `pose-c4-b1.mlpackage`, `head-localizer.mlpackage`, `head-landmarks.mlpackage`, written by `tools/coreml_models.py`) in the system's folder, with `models/LICENSE` beside them as `models.LICENSE` |

An iOS static library built from this repository (`pixi run ios-lib`, then
`ios-xcframework`) contains `headshot-ffi` and the `headshot` crate:

| Component | Version | Licence | Where it is |
|-----------|---------|---------|-------------|
| headshot-runtime's code, with the opentrack ports and the ICT-FaceKit points below | this repository | MIT, ISC for the opentrack ports, and MIT (USC Institute for Creative Technologies) for the ICT-FaceKit points | Compiled into `libheadshot_ffi.a`; `ios-lib` copies `LICENSE` and this file into `swift/HeadshotARKit/build` |
| Rust crates | as locked in `Cargo.lock` | each its own | Compiled into `libheadshot_ffi.a`; each crate's licence files are in `swift/HeadshotARKit/build/licenses/rust`, gathered at build time by `tools/crate-licenses.sh` |
| Rust standard library | the toolchain in `docker/rust.Dockerfile` | MIT OR Apache-2.0 | Compiled into `libheadshot_ffi.a`; its copyright file is `swift/HeadshotARKit/build/licenses/rust/RUST-STANDARD-LIBRARY-COPYRIGHT.html` |

An Android library built from this repository (`pixi run android-lib`) contains `headshot-jni`,
`headshot-ort` and the `headshot` crate, for each ABI it is built for:

| Component | Version | Licence | Where it is |
|-----------|---------|---------|-------------|
| headshot-runtime's code, with the opentrack ports below | this repository | MIT, and ISC for the ported parts | Compiled into `libheadshot_jni.so`; `android-lib` copies `LICENSE` and this file into `android/build` |
| Rust crates | as locked in `Cargo.lock` | each its own | Compiled into `libheadshot_jni.so`; each crate's licence files are in `android/build/licenses/rust`, gathered at build time by `tools/crate-licenses.sh` |
| Rust standard library | the toolchain in `docker/android.Dockerfile` | MIT OR Apache-2.0 | Compiled into `libheadshot_jni.so`; its copyright file is `android/build/licenses/rust/RUST-STANDARD-LIBRARY-COPYRIGHT.html` |

The library runs its nets on the app's own ONNX Runtime and the models the app ships; ONNX
Runtime is in neither the library nor its release zip. The release's `headshot-android-<version>.zip`
also carries the three models the library reads, with `models/LICENSE`.

## What is ported from another project's source

Parts of the tracker in `crates/headshot` are ports of, or closely reproduce, code from
opentrack (https://github.com/opentrack/opentrack):

- `smoothing.rs`: the Accela filter, a port of opentrack's `filter-accela` by Stanislaw
  Halik.
- `tracker.rs`, `preprocess.rs` and `quat.rs`: model-input preprocessing, ROI tracking
  behaviour, `transform_to_world_pose` and `rotation_from_two_vectors`, derived from
  opentrack's `tracker-neuralnet` by Michael "DaWelter" Welter, including the 129x129
  grayscale crop and the percentile brightness normalisation from `model_adapters.cpp`.

No opentrack model weights are in this repository or in anything built from it.
opentrack's `filter-accela` and `tracker-neuralnet` sources carry these notices, under the
ISC licence:

    Copyright (c) 2012-2016 Stanislaw Halik
    Copyright (c) 2021 Michael Welter <michael@welter-4d.de>

    Permission to use, copy, modify, and/or distribute this software for any
    purpose with or without fee is hereby granted, provided that the above
    copyright notice and this permission notice appear in all copies.

opentrack's `OPENTRACK-LICENSING.txt` gives the warranty terms for its modules:

    Unless warranty terms are specified in particular licensing terms, the
    following warranty disclaimer terms apply:

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## What is taken from another project's data

`MODEL` in `crates/headshot-ffi/src/pnp.rs`, the 61 points of an average face that the Vision
tracker fits Apple Vision's landmarks to, was taken from ICT-FaceKit's generic neutral mesh
(https://github.com/ICT-VGL/ICT-FaceKit, the ICT Face Model Light), copyright USC Institute for
Creative Technologies, under the MIT licence: each point is where Vision puts that landmark on
the mesh drawn facing the camera, then made symmetric. It is compiled into `libheadshot_ffi.a`
and `headshot-vision`. The MIT notice it is under is at the end of this file.

## Methods credited

The One Euro filter in `crates/headshot/src/smoothing.rs` follows the method of Géry Casiez,
Nicolas Roussel and Daniel Vogel, "1€ Filter: A Simple Speed-based Low-pass Filter for Noisy
Input in Interactive Systems" (CHI 2012).

`crates/headshot/tests/data/accela-cases.json` is copied from cameraunlock-core
(itsloopyo's own, MIT) at `0d2ee207fb84a831cddb5085c3e4b0fe2aa14538`, with its description
reworded.

---

## Headshot models

The files in `models/` are Headshot, itsloopyo's own models, copyright itsloopyo, under the
Headshot Model Licence in `models/LICENSE`: free to use, with a credit and this repository's
address, in any game, in tools made specifically for game developers and in software that is
not commercial, but not in other commercial software, not in a head, face or eye tracking
product or service offered to others, and not to train, tune or distil another model that
tracks heads, faces or eyes.
They are not under the MIT licence the code is under.

- `head-localizer.onnx` (SHA-256 prefix `97ffe9dd`) is the localizer, which finds the head in
  the frame, and `head-landmarks.onnx` (`fbebbd91`) the landmark net, which checks a crop holds
  a face.
- `pose-c4.onnx` (`e8507062`) is the pose net the runtime runs, and `pose-c4-int8conv.onnx`
  (`54ac9fbb`) is its export with int8 convolutions.
- `pose-tch_m.onnx` (`24ae4721`) is the earlier pose net, tch_m, and `pose-tch_m-int8conv.onnx`
  (`86530238`) its export with int8 convolutions. The runtime runs them only where a page asks
  for tch_m (the npm package's `poseNet` option); they stay in `models/` for apps that name them.
- The npm package's `pose-c4-batch.onnx` is the float pose net with a dynamic batch size,
  written by `tools/batch_models.py`, and its `pose-c4-u7.bin` is the weights of
  `pose-c4-int8conv.onnx` in the form `crates/headshot-posenet` reads, written by
  `tools/pose_weights.py`. `pose-tch_m-batch.onnx` and `pose-tch_m-u7.bin` are the same made
  from tch_m. All are the models above, under the same licence.

The models keep the input size and tensor names of opentrack's `tracker-neuralnet` models
(a 129x129 crop, `logit_box`, `pos_size`), so that the pipeline ported from it can run
them; no opentrack model weights are among them.

### How the models were made

itsloopyo trained all of them. pose-c4 started from random weights and was fine-tuned from
that start in three steps; its weights are the average of the last three epochs of the third.
tch_m's line also starts from a net trained from random weights, and tch_m was fine-tuned
from it in two steps. The localizer's and the landmark net's training code loads no
pretrained backbone. None of them holds pretrained image weights (ImageNet or the like), and
other people's work went into the training as follows.

- **Renders**: synthetic heads built on the ICT Face Model Light (copyright USC Institute for
  Creative Technologies, MIT), lit by and set against Poly Haven HDRIs (CC0). The landmark
  net's labels are the ICT mesh's own points; the localizer also took head-free views from the
  same HDRIs as negatives. Every net trained on renders.
- **Renders passed through Stable Diffusion XL** (image to image, for realism): RealVisXL V4.0
  and the SDXL ControlNets and VAE used with it, under the CreativeML Open RAIL++-M, Apache-2.0
  and MIT licences. Both pose nets trained on these pictures. They hold no part of those models.
- **Pictures of invented people made with Stable Diffusion XL** (from text alone, with
  RealVisXL V4.0 again): 11,748 of pose-c4's training rows, one picture of one invented person
  each, labelled as the stock frames below are. tch_m did not train on them. pose-c4 holds no
  part of that model.
- **Stock video from Pexels**, frames of people in clips downloaded by hand by the owner under
  the Pexels licence (https://www.pexels.com/license/). Both pose nets trained on them. Pexels and
  its contributors do not require credit; it is given here anyway.
- **pose-c4's labels for the Pexels frames and the invented people**: how far the head is
  turned to the side came from a teacher itsloopyo built on Meta's DINOv2 ViT-L/14 with
  registers (Apache-2.0), checked against a second one on DINOv2 ViT-B/14. Both were fine-tuned
  on the renders and the owner's recordings, and the ViT-L teacher then also on its own labels
  for stock frames. The head's nod and tilt came from the average of three more pose heads
  itsloopyo trained on the same DINOv2 model, with DINOv2's own weights left as Meta
  published them: each on the renders, plain and passed through Stable Diffusion XL, and the
  owner's marker-labelled recordings, and one of the three also on stock frames the two
  teachers above had labelled. No teacher is in the models.
  Head position came from earlier itsloopyo pose nets; for the 244,023 frames of the next item
  and the 11,748 invented people, from one trained from random weights on the renders and the
  owner's recordings only. The head's place in the crop is kept from those nets and their head
  size is not: 256,339 of the stock frames pose-c4 trained on carry a size from MediaPipe's
  Face Landmarker (next item), and the invented people and the rest of the stock frames those
  nets had sized carry none.
- **Google's MediaPipe chose and cropped stock frames for pose-c4, and sized the heads in
  them** (Apache-2.0). Of its training rows, 244,023 are frames that the BlazeFace face
  detector (full range) found, with the crop placed on its box, and 59,524 are frames that the
  Face Landmarker chose and cropped. The invented people's pictures were found and cropped the
  same way as the 244,023. No MediaPipe output is a rotation label pose-c4 learned from; 774
  of the Face Landmarker's rows carry a position target taken from its box. In pose-c4's last
  training step, 256,339 stock frames carry a head size worked out from the face model the Face
  Landmarker fits to the frame, with its scale set on the owner's recordings, where ARKit
  measured the distance. The same fit gave the factor by which each render's head size is
  scaled in that step (0.625, and 0.653 for the renders passed through Stable Diffusion XL), so
  that a render and a real face that look the same size carry the same size. In pose-c4's
  first training run and first fine-tune the Face Landmarker's rows had no rotation target,
  and how often each was drawn was set from rotation read by an earlier itsloopyo net trained
  in part on MediaPipe's labels.
- **tch_m's labels for the Pexels frames** came from itsloopyo's own nets, among them a
  teacher built on Meta's DINOv2 ViT-L/14 (Apache-2.0) fine-tuned on itsloopyo's data. The
  teacher is not in the models. Earlier in tch_m's line, frames were chosen and cropped with
  Google's MediaPipe Face Landmarker, and the nets that labelled them had been trained in part
  on MediaPipe's labels; 1,016 of tch_m's training rows still carry a MediaPipe position
  target. The S3FD face detector, from Adrian Bulat's face-alignment package (BSD-3-Clause),
  chose which stock frames were kept for tch_m; none of its output is a label.
- **The owner's own recordings**, labelled with fiducial markers and with Apple's ARKit face
  tracking, for both pose nets and the localizer; each int8 pose net was calibrated on 256 of
  their frames. pose-c4 also trained on 920 frames of one more of the owner's recordings,
  found and cropped by BlazeFace and labelled by the teachers above, as the stock frames are.

The ICT Face Model Light's notice, which covers the renders above and the points in
`crates/headshot-ffi/src/pnp.rs`:

Copyright (c) 2020 USC Institute for Creative Technologies

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
