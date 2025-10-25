@component
export class ContinuousCameraFrameExample extends BaseScriptComponent {
  private internetModule: InternetModule = require("LensStudio:InternetModule");
  private cameraModule: CameraModule = require('LensStudio:CameraModule');
  private serverUrl = "http://18.119.97.137:5000/analyze";

  @input
  @hint('The image in the scene that will be showing the captured frame.')
  uiImage?: Image;

  @input
  @hint('Prompt to search for in the frames')
  searchPrompt: string = "person smiling";

  private cameraRequest!: CameraModule.CameraRequest;
  private cameraTexture!: Texture;
  private cameraTextureProvider!: CameraTextureProvider;
  
  // Frame collection
  private frameBuffer: string[] = [];
  private readonly TARGET_FRAMES = 900; // 30 seconds at 30fps
  private readonly FPS = 30;
  private isCollecting = false;
  private isPreviewActive = false;
  private frameCount = 0;
  private batchNumber = 0;

  onAwake(): void {
    print('=== CameraFrames Component Initialized ===');
    this.createEvent('OnStartEvent').bind(() => {
      print('OnStartEvent triggered - Setting up camera');
      this.setupCamera();
    });
  }

  // Public method to start continuous frame collection (call this when preview is activated)
  public startFrameCollection(): void {
    print('🎬 Preview activated - Starting continuous frame collection');
    this.isPreviewActive = true;
    this.batchNumber = 0;
    this.startCollectingFrames();
  }

  // Public method to stop frame collection (call this when preview is disconnected)
  public stopFrameCollection(): void {
    print('🛑 Preview disconnected - Stopping frame collection');
    this.isPreviewActive = false;
    this.isCollecting = false;
    
    // Send any remaining frames in buffer
    if (this.frameBuffer.length > 0) {
      print(`📤 Sending final batch with ${this.frameBuffer.length} frames`);
      this.sendFramesToServer();
    }
  }

  private setupCamera(): void {
    print('--- Setting up camera for frame capture ---');
    
    this.cameraRequest = CameraModule.createCameraRequest();
    this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;

    this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
    this.cameraTextureProvider = this.cameraTexture.control as CameraTextureProvider;

    print('Camera setup complete. Waiting for preview activation...');
    print('💡 Use the OnPreviewActivated event to start frame collection');
  }

  private startCollectingFrames(): void {
    if (!this.isPreviewActive) {
      print('⚠️ Preview not active - cannot start frame collection');
      return;
    }

    this.isCollecting = true;
    this.frameCount = 0;
    
    print(`📸 Starting continuous frame collection (${this.FPS}fps)`);
    print(`🎯 Will send batches of ${this.TARGET_FRAMES} frames every ${this.TARGET_FRAMES / this.FPS} seconds`);

    this.cameraTextureProvider.onNewFrame.add((cameraFrame) => {
      if (!this.isCollecting || !this.isPreviewActive) return;

      // Display frame in UI if available
      if (this.uiImage) {
        this.uiImage.mainPass.baseTex = this.cameraTexture;
      }

      // Encode and collect frame
      this.encodeAndCollectFrame(this.cameraTexture);
    });
  }

  private encodeAndCollectFrame(texture: Texture): void {
    // Check if we have enough frames for a batch
    if (this.frameBuffer.length >= this.TARGET_FRAMES) {
      if (this.isCollecting && this.isPreviewActive) {
        this.batchNumber++;
        print(`📦 Batch ${this.batchNumber} ready: ${this.frameBuffer.length} frames. Sending to server...`);
        this.sendFramesToServer();
      }
      return;
    }

    Base64.encodeTextureAsync(
      texture,
      (base64String) => {
        this.frameBuffer.push(base64String);
        this.frameCount++;
        
        // Log progress every 30 frames (every second at 30fps)
        if (this.frameCount % 30 === 0) {
          const currentBatch = Math.floor(this.frameCount / this.TARGET_FRAMES) + 1;
          const framesInCurrentBatch = this.frameCount % this.TARGET_FRAMES;
          print(`📊 Batch ${currentBatch}: ${framesInCurrentBatch}/${this.TARGET_FRAMES} frames (${Math.round(framesInCurrentBatch / this.TARGET_FRAMES * 100)}%)`);
        }
      },
      () => {
        print('⚠ Frame encoding failed - continuing...');
      },
      CompressionQuality.HighQuality,
      EncodingType.Jpg
    );
  }

  private sendFramesToServer(): void {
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
        } else {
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
        } else {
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

  private clearFrameBuffer(): void {
    this.frameBuffer = [];
    this.frameCount = 0;
    this.isCollecting = false;
    print('🧹 Frame buffer cleared - ready for next batch');
  }
}
