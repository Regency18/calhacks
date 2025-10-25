"use strict";
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
var __setFunctionName = (this && this.__setFunctionName) || function (f, name, prefix) {
    if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
    return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContinuousCameraFrameExample = void 0;
var __selfType = requireType("./CameraFrames");
function component(target) { target.getTypeName = function () { return __selfType; }; }
let ContinuousCameraFrameExample = (() => {
    let _classDecorators = [component];
    let _classDescriptor;
    let _classExtraInitializers = [];
    let _classThis;
    let _classSuper = BaseScriptComponent;
    var ContinuousCameraFrameExample = _classThis = class extends _classSuper {
        constructor() {
            super();
            this.internetModule = require("LensStudio:InternetModule");
            this.cameraModule = require('LensStudio:CameraModule');
            this.serverUrl = "http://18.119.97.137:5000/analyze";
            this.uiImage = this.uiImage;
            this.searchPrompt = this.searchPrompt;
            // Frame collection
            this.frameBuffer = [];
            this.TARGET_FRAMES = 900; // 30 seconds at 30fps
            this.FPS = 30;
            this.isCollecting = false;
            this.isPreviewActive = false;
            this.frameCount = 0;
            this.batchNumber = 0;
        }
        __initialize() {
            super.__initialize();
            this.internetModule = require("LensStudio:InternetModule");
            this.cameraModule = require('LensStudio:CameraModule');
            this.serverUrl = "http://18.119.97.137:5000/analyze";
            this.uiImage = this.uiImage;
            this.searchPrompt = this.searchPrompt;
            // Frame collection
            this.frameBuffer = [];
            this.TARGET_FRAMES = 900; // 30 seconds at 30fps
            this.FPS = 30;
            this.isCollecting = false;
            this.isPreviewActive = false;
            this.frameCount = 0;
            this.batchNumber = 0;
        }
        onAwake() {
            print('=== CameraFrames Component Initialized ===');
            this.createEvent('OnStartEvent').bind(() => {
                print('OnStartEvent triggered - Setting up camera');
                this.setupCamera();
            });
        }
        // Public method to start continuous frame collection (call this when preview is activated)
        startFrameCollection() {
            print('🎬 Preview activated - Starting continuous frame collection');
            this.isPreviewActive = true;
            this.batchNumber = 0;
            this.startCollectingFrames();
        }
        // Public method to stop frame collection (call this when preview is disconnected)
        stopFrameCollection() {
            print('🛑 Preview disconnected - Stopping frame collection');
            this.isPreviewActive = false;
            this.isCollecting = false;
            // Send any remaining frames in buffer
            if (this.frameBuffer.length > 0) {
                print(`📤 Sending final batch with ${this.frameBuffer.length} frames`);
                this.sendFramesToServer();
            }
        }
        setupCamera() {
            print('--- Setting up camera for frame capture ---');
            this.cameraRequest = CameraModule.createCameraRequest();
            this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;
            this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
            this.cameraTextureProvider = this.cameraTexture.control;
            print('Camera setup complete. Waiting for preview activation...');
            print('💡 Use the OnPreviewActivated event to start frame collection');
        }
        startCollectingFrames() {
            if (!this.isPreviewActive) {
                print('⚠️ Preview not active - cannot start frame collection');
                return;
            }
            this.isCollecting = true;
            this.frameCount = 0;
            print(`📸 Starting continuous frame collection (${this.FPS}fps)`);
            print(`🎯 Will send batches of ${this.TARGET_FRAMES} frames every ${this.TARGET_FRAMES / this.FPS} seconds`);
            this.cameraTextureProvider.onNewFrame.add((cameraFrame) => {
                if (!this.isCollecting || !this.isPreviewActive)
                    return;
                // Display frame in UI if available
                if (this.uiImage) {
                    this.uiImage.mainPass.baseTex = this.cameraTexture;
                }
                // Encode and collect frame
                this.encodeAndCollectFrame(this.cameraTexture);
            });
        }
        encodeAndCollectFrame(texture) {
            // Check if we have enough frames for a batch
            if (this.frameBuffer.length >= this.TARGET_FRAMES) {
                if (this.isCollecting && this.isPreviewActive) {
                    this.batchNumber++;
                    print(`📦 Batch ${this.batchNumber} ready: ${this.frameBuffer.length} frames. Sending to server...`);
                    this.sendFramesToServer();
                }
                return;
            }
            Base64.encodeTextureAsync(texture, (base64String) => {
                this.frameBuffer.push(base64String);
                this.frameCount++;
                // Log progress every 30 frames (every second at 30fps)
                if (this.frameCount % 30 === 0) {
                    const currentBatch = Math.floor(this.frameCount / this.TARGET_FRAMES) + 1;
                    const framesInCurrentBatch = this.frameCount % this.TARGET_FRAMES;
                    print(`📊 Batch ${currentBatch}: ${framesInCurrentBatch}/${this.TARGET_FRAMES} frames (${Math.round(framesInCurrentBatch / this.TARGET_FRAMES * 100)}%)`);
                }
            }, () => {
                print('⚠ Frame encoding failed - continuing...');
            }, CompressionQuality.HighQuality, EncodingType.Jpg);
        }
        sendFramesToServer() {
            print('--- Preparing to send frames to server ---');
            // Ensure we only send exactly 900 frames
            const framesToSend = this.frameBuffer.slice(0, 900);
            const requestData = {
                frames: framesToSend,
                prompt: this.searchPrompt,
                fps: this.FPS,
                frameCount: framesToSend.length,
                timestamp: Date.now(),
                batchId: `batch_${this.batchNumber}_${Date.now()}`,
                batchNumber: this.batchNumber
            };
            print(`📦 Batch ${this.batchNumber} data prepared:`);
            print(`  - Frames: ${requestData.frameCount} (exactly 900)`);
            print(`  - Prompt: "${requestData.prompt}"`);
            print(`  - FPS: ${requestData.fps}`);
            print(`  - Batch ID: ${requestData.batchId}`);
            print(`Sending POST request to: ${this.serverUrl}`);
            this.internetModule
                .fetch(this.serverUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestData),
            })
                .then((response) => {
                print(`Response received! Status: ${response.status}`);
                if (response.status === 200) {
                    print(`✓ Batch ${this.batchNumber} sent successfully to server!`);
                    this.clearFrameBuffer();
                    return response.json();
                }
                else {
                    print(`⚠ Server responded with error status: ${response.status}`);
                    throw new Error(`Server error: ${response.status}`);
                }
            })
                .then((data) => {
                if (data) {
                    print('✓ Server response data: ' + JSON.stringify(data));
                    print(`🎯 Matching frames: ${JSON.stringify(data.frames)}`);
                }
                print(`✅ Batch ${this.batchNumber} completed successfully!`);
                // Continue collecting if preview is still active
                if (this.isPreviewActive) {
                    print('🔄 Preview still active - continuing frame collection...');
                    this.isCollecting = true;
                }
                else {
                    print('🛑 Preview disconnected - stopping collection');
                }
            })
                .catch((error) => {
                print(`✗ Failed to send batch ${this.batchNumber}!`);
                print('Error details: ' + error);
                // Continue collecting even if send failed (if preview is still active)
                if (this.isPreviewActive) {
                    print('🔄 Retrying - continuing frame collection...');
                    this.isCollecting = true;
                }
            });
        }
        clearFrameBuffer() {
            this.frameBuffer = [];
            this.frameCount = 0;
            this.isCollecting = false;
            print('🧹 Frame buffer cleared - ready for next batch');
        }
    };
    __setFunctionName(_classThis, "ContinuousCameraFrameExample");
    (() => {
        const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
        __esDecorate(null, _classDescriptor = { value: _classThis }, _classDecorators, { kind: "class", name: _classThis.name, metadata: _metadata }, null, _classExtraInitializers);
        ContinuousCameraFrameExample = _classThis = _classDescriptor.value;
        if (_metadata) Object.defineProperty(_classThis, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        __runInitializers(_classThis, _classExtraInitializers);
    })();
    return ContinuousCameraFrameExample = _classThis;
})();
exports.ContinuousCameraFrameExample = ContinuousCameraFrameExample;
//# sourceMappingURL=CameraFrames.js.map