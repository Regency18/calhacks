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
            this.cameraModule = require('LensStudio:CameraModule');
            this.uiImage = this.uiImage;
            this.internetModule = this.internetModule;
        }
        __initialize() {
            super.__initialize();
            this.cameraModule = require('LensStudio:CameraModule');
            this.uiImage = this.uiImage;
            this.internetModule = this.internetModule;
        }
        onAwake() {
            this.createEvent('OnStartEvent').bind(() => {
                this.cameraRequest = CameraModule.createCameraRequest();
                this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;
                this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
                this.cameraTextureProvider = this.cameraTexture.control;
                this.cameraTextureProvider.onNewFrame.add(async (cameraFrame) => {
                    if (this.uiImage) {
                        this.uiImage.mainPass.baseTex = this.cameraTexture;
                    }
                    const body = {
                        message: 'Hello from Lens Studio!',
                        timestamp: Date.now(),
                    };
                    const request = new Request('http://18.119.97.137/analyze', {
                        method: 'POST',
                        body: JSON.stringify(body),
                        headers: { 'Content-Type': 'application/json' },
                    });
                    this.internetModule.fetch(request)
                        .then((response) => {
                        if (response.status === 200) {
                            print('Test string sent successfully');
                        }
                        else {
                            print('Server responded with error: ' + response.status);
                        }
                    })
                        .catch((error) => {
                        print('Fetch failed: ' + error);
                    });
                });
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