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
            this.serverUrl = "http://3.144.218.155:5000/analyze";
            this.uiImage = this.uiImage;
            this.searchPrompt = this.searchPrompt;
            // Frame collection
            this.frameBuffer = [];
            this.TARGET_FRAMES = 900; // 30 seconds at 30fps
            this.FPS = 30;
            this.DELAY_SECONDS = 120; // Wait 10 seconds before recording
            this.isCollecting = false;
            this.frameCount = 0;
            this.hasStarted = false;
        }
        __initialize() {
            super.__initialize();
            this.internetModule = require("LensStudio:InternetModule");
            this.cameraModule = require('LensStudio:CameraModule');
            this.serverUrl = "http://3.144.218.155:5000/analyze";
            this.uiImage = this.uiImage;
            this.searchPrompt = this.searchPrompt;
            // Frame collection
            this.frameBuffer = [];
            this.TARGET_FRAMES = 900; // 30 seconds at 30fps
            this.FPS = 30;
            this.DELAY_SECONDS = 120; // Wait 10 seconds before recording
            this.isCollecting = false;
            this.frameCount = 0;
            this.hasStarted = false;
        }
        onAwake() {
            print('=== CameraFrames Component Initialized ===');
            print('ℹ️ Waiting for device connection and preview mode...');
            // Use UpdateEvent to check when we're actually in preview on device
            const updateEvent = this.createEvent('UpdateEvent');
            updateEvent.bind(() => {
                // Only run once and only when NOT in editor
                if (!this.hasStarted && !global.deviceInfoSystem.isEditor()) {
                    this.hasStarted = true;
                    print('✓ Device connected in preview mode - Setting up camera');
                    this.setupCamera();
                }
            });
        }
        setupCamera() {
            print('--- Setting up camera for frame capture ---');
            this.cameraRequest = CameraModule.createCameraRequest();
            this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;
            this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
            this.cameraTextureProvider = this.cameraTexture.control;
            // Set up frame handler (will only collect when isCollecting is true)
            this.cameraTextureProvider.onNewFrame.add((cameraFrame) => {
                if (!this.isCollecting)
                    return;
                // Display frame in UI if available
                if (this.uiImage) {
                    this.uiImage.mainPass.baseTex = this.cameraTexture;
                }
                // Encode and collect frame
                this.encodeAndCollectFrame(this.cameraTexture);
            });
            print(`✓ Camera setup complete. Waiting ${this.DELAY_SECONDS} seconds before starting frame collection...`);
            // Wait 10 seconds before starting frame collection
            const delayedEvent = this.createEvent('DelayedCallbackEvent');
            delayedEvent.bind(() => {
                this.startCollectingFrames();
            });
            delayedEvent.reset(this.DELAY_SECONDS);
        }
        startCollectingFrames() {
            this.isCollecting = true;
            this.frameBuffer = [];
            this.frameCount = 0;
            print(`📸 Starting to collect ${this.TARGET_FRAMES} frames (~${this.TARGET_FRAMES / this.FPS} seconds at ${this.FPS}fps)`);
        }
        encodeAndCollectFrame(texture) {
            if (this.frameBuffer.length >= this.TARGET_FRAMES) {
                if (this.isCollecting) {
                    this.isCollecting = false;
                    print(`✓ Collected ${this.frameBuffer.length} frames. Sending to server...`);
                    this.sendFramesToServer();
                }
                return;
            }
            Base64.encodeTextureAsync(texture, (base64String) => {
                this.frameBuffer.push(base64String);
                this.frameCount++;
                // Log progress every 10 frames
                if (this.frameCount % 10 === 0) {
                    print(`📊 Progress: ${this.frameCount}/${this.TARGET_FRAMES} frames collected (${Math.round(this.frameCount / this.TARGET_FRAMES * 100)}%)`);
                }
            }, () => {
                print('⚠ Frame encoding failed - continuing...');
            }, CompressionQuality.HighQuality, EncodingType.Jpg);
        }
        sendFramesToServer() {
            print('--- Preparing to send frames to server ---');
            const requestData = {
                frames: this.frameBuffer,
                prompt: this.searchPrompt,
                fps: this.FPS
            };
            print(`📦 Request data prepared:`);
            print(`  - Frames: ${requestData.frames.length}`);
            print(`  - Prompt: "${requestData.prompt}"`);
            print(`  - FPS: ${requestData.fps}`);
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
                    print('✓ Frames sent successfully to server!');
                    return response.json();
                }
                else {
                    print(`⚠ Server responded with error status: ${response.status}`);
                    throw new Error(`Server error: ${response.status}`);
                }
            })
                .then((data) => {
                if (data) {
                    print('\n=== SERVER RESPONSE ===');
                    print('Full response: ' + JSON.stringify(data));
                    print('Matching frame numbers: ' + JSON.stringify(data.frames));
                    print('FPS: ' + data.fps);
                    print('======================\n');
                    print('✅ Test complete! One 1-second recording (30 frames) processed successfully.');
                }
            })
                .catch((error) => {
                print('\n✗ Failed to send frames!');
                print('Error details: ' + error);
                print('❌ Test failed.\n');
            });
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