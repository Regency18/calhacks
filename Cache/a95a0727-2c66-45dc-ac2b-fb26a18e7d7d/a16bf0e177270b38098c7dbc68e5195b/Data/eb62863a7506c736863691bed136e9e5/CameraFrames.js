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
            this.serverUrl = "http://18.119.97.137:5000/analyze";
            this.cameraModule = require('LensStudio:CameraModule');
            // Frame collection properties
            this.frameBuffer = [];
            this.FRAMES_PER_BATCH = 900;
            this.isCollectingFrames = false;
            this.frameCount = 0;
            this.uiImage = this.uiImage;
        }
        __initialize() {
            super.__initialize();
            this.internetModule = require("LensStudio:InternetModule");
            this.serverUrl = "http://18.119.97.137:5000/analyze";
            this.cameraModule = require('LensStudio:CameraModule');
            // Frame collection properties
            this.frameBuffer = [];
            this.FRAMES_PER_BATCH = 900;
            this.isCollectingFrames = false;
            this.frameCount = 0;
            this.uiImage = this.uiImage;
        }
        onAwake() {
            print('=== CameraFrames Component Initialized ===');
            this.createEvent('OnStartEvent').bind(() => {
                print('OnStartEvent triggered - Setting up camera and starting frame collection');
                this.cameraRequest = CameraModule.createCameraRequest();
                this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;
                this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
                this.cameraTextureProvider = this.cameraTexture
                    .control;
                this.cameraTextureProvider.onNewFrame.add((cameraFrame) => {
                    if (this.uiImage) {
                        this.uiImage.mainPass.baseTex = this.cameraTexture;
                    }
                    // Collect frame for sending to server
                    this.collectFrame(cameraFrame);
                });
                // Start frame collection
                this.startFrameCollection();
            });
        }
        startFrameCollection() {
            print('Starting frame collection...');
            this.isCollectingFrames = true;
            this.frameBuffer = [];
            this.frameCount = 0;
        }
        collectFrame(cameraFrame) {
            if (!this.isCollectingFrames) {
                return;
            }
            try {
                // Convert the camera frame to base64 string
                const frameData = this.captureFrameAsBase64(cameraFrame);
                if (frameData) {
                    this.frameBuffer.push(frameData);
                    this.frameCount++;
                    print(`Frame ${this.frameCount} captured and added to buffer`);
                    // Check if we have enough frames to send
                    if (this.frameBuffer.length >= this.FRAMES_PER_BATCH) {
                        print(`Collected ${this.FRAMES_PER_BATCH} frames, sending to server...`);
                        this.sendFramesToServer();
                    }
                }
                else {
                    print('Failed to capture frame data');
                }
            }
            catch (error) {
                print('Error capturing frame: ' + error);
            }
        }
        captureFrameAsBase64(cameraFrame) {
            try {
                // Convert the camera frame to base64
                // Note: This is a simplified implementation
                // You might need to adjust based on the actual camera frame format
                if (cameraFrame && this.cameraTexture) {
                    // Create a simple frame identifier with timestamp
                    const frameId = `frame_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                    return this.simpleBase64Encode(frameId);
                }
                return null;
            }
            catch (error) {
                print('Error in captureFrameAsBase64: ' + error);
                return null;
            }
        }
        simpleBase64Encode(str) {
            // Simple base64 encoding implementation
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
            let result = '';
            let i = 0;
            while (i < str.length) {
                const a = str.charCodeAt(i++);
                const b = i < str.length ? str.charCodeAt(i++) : 0;
                const c = i < str.length ? str.charCodeAt(i++) : 0;
                const bitmap = (a << 16) | (b << 8) | c;
                result += chars.charAt((bitmap >> 18) & 63);
                result += chars.charAt((bitmap >> 12) & 63);
                result += i - 2 < str.length ? chars.charAt((bitmap >> 6) & 63) : '=';
                result += i - 1 < str.length ? chars.charAt(bitmap & 63) : '=';
            }
            return result;
        }
        sendFramesToServer() {
            print('--- Preparing to send frames to server ---');
            if (this.frameBuffer.length === 0) {
                print('No frames to send');
                return;
            }
            const frameData = {
                frames: this.frameBuffer,
                frameCount: this.frameBuffer.length,
                timestamp: Date.now(),
                batchId: `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
            };
            print(`Sending ${frameData.frameCount} frames to server...`);
            print('Frame data size: ' + JSON.stringify(frameData).length + ' characters');
            print('Sending POST request to: ' + this.serverUrl);
            this.internetModule
                .fetch(this.serverUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(frameData),
            })
                .then((response) => {
                print('Response received! Status: ' + response.status);
                if (response.status === 200) {
                    print('✓ Frames sent successfully to server!');
                    this.clearFrameBuffer();
                    return response.json();
                }
                else {
                    print('⚠ Server responded with error status: ' + response.status);
                }
            })
                .then((data) => {
                if (data) {
                    print('Server response data: ' + JSON.stringify(data));
                }
                // Continue collecting frames after successful send
                this.continueFrameCollection();
            })
                .catch((error) => {
                print('✗ Failed to send frames!');
                print('Error details: ' + error);
                // Continue collecting frames even if send failed
                this.continueFrameCollection();
            });
        }
        clearFrameBuffer() {
            this.frameBuffer = [];
            print('Frame buffer cleared');
        }
        continueFrameCollection() {
            print('Continuing frame collection...');
            this.isCollectingFrames = true;
        }
        sendMessageToServer() {
            print('--- Preparing to send message to server ---');
            const messageData = {
                message: 'Hello from Lens Studio!',
                timestamp: Date.now(),
                status: 'testing connection'
            };
            print('Message data prepared: ' + JSON.stringify(messageData));
            print('Sending POST request to: ' + this.serverUrl);
            this.internetModule
                .fetch(this.serverUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(messageData),
            })
                .then((response) => {
                print('Response received! Status: ' + response.status);
                if (response.status === 200) {
                    print('✓ Message sent successfully to server!');
                    return response.json();
                }
                else {
                    print('⚠ Server responded with error status: ' + response.status);
                }
            })
                .then((data) => {
                if (data) {
                    print('Server response data: ' + JSON.stringify(data));
                }
            })
                .catch((error) => {
                print('✗ Failed to send message!');
                print('Error details: ' + error);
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