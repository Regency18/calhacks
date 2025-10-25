@component
export class ContinuousCameraFrameExample extends BaseScriptComponent {
  private internetModule: InternetModule = require("LensStudio:InternetModule");
  private cameraModule: CameraModule = require('LensStudio:CameraModule');
  private serverUrl = "http://3.144.218.155:5000/analyze";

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

  onAwake(): void {
    print('=== CameraFrames Component Initialized ===');
    this.createEvent('OnStartEvent').bind(() => {
      print('OnStartEvent triggered - Setting up camera');
      this.setupCamera();
    });
    
    // Create event for when lens is actually running in preview
    this.createEvent('OnLensStartEvent').bind(() => {
      print('🎬 Lens started in preview - Beginning frame collection');
      this.startPreviewFrameCollection();
    });
    
    // Create event for when lens stops running
    this.createEvent('OnLensStopEvent').bind(() => {
      print('🛑 Lens stopped - Ending frame collection');
      this.stopPreviewFrameCollection();
    });
  }

  private setupCamera(): void {
    print('--- Setting up camera for frame capture ---');
    
    this.cameraRequest = CameraModule.createCameraRequest();
    this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;

    this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
    this.cameraTextureProvider = this.cameraTexture.control as CameraTextureProvider;

    print('Camera setup complete. Waiting for lens preview to start...');
    print('💡 Frame collection will begin when lens is running in preview mode');
  }

  // Public method to manually start preview (for testing or manual trigger)
  public startPreview(): void {
    print('🎬 Manual preview start triggered');
    this.startPreviewFrameCollection();
  }

  // Public method to manually stop preview (for testing or manual trigger)
  public stopPreview(): void {
    print('🛑 Manual preview stop triggered');
    this.stopPreviewFrameCollection();
  }

  private startPreviewFrameCollection(): void {
    if (this.isPreviewActive) {
      print('⚠️ Preview frame collection already active');
      return;
    }
    
    this.isPreviewActive = true;
    print('🎬 Preview lens detected - Starting frame collection');
    this.startCollectingFrames();
  }

  private stopPreviewFrameCollection(): void {
    if (!this.isPreviewActive) {
      print('⚠️ Preview frame collection not active');
      return;
    }
    
    this.isPreviewActive = false;
    this.isCollecting = false;
    
    print('🛑 Preview lens disconnected - Stopping frame collection');
    
    // Send any remaining frames in buffer
    if (this.frameBuffer.length > 0) {
      print(`📤 Sending final batch with ${this.frameBuffer.length} frames`);
      this.sendFramesToServer();
    }
  }

  private startCollectingFrames(): void {
    this.isCollecting = true;
    this.frameBuffer = [];
    this.frameCount = 0;
    
    print(`📸 Starting to collect ${this.TARGET_FRAMES} frames (~${this.TARGET_FRAMES / this.FPS} second at ${this.FPS}fps)`);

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
    if (this.frameBuffer.length >= this.TARGET_FRAMES) {
      if (this.isCollecting && this.isPreviewActive) {
        this.isCollecting = false;
        print(`✓ Collected ${this.frameBuffer.length} frames. Sending to server...`);
        this.sendFramesToServer();
      }
      return;
    }

    Base64.encodeTextureAsync(
      texture,
      (base64String) => {
        this.frameBuffer.push(base64String);
        this.frameCount++;
        
        // Log progress every 10 frames
        if (this.frameCount % 10 === 0) {
          print(`📊 Progress: ${this.frameCount}/${this.TARGET_FRAMES} frames collected (${Math.round(this.frameCount / this.TARGET_FRAMES * 100)}%)`);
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
        } else {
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
          print('✅ Test complete! One 30-second recording (900 frames) processed successfully.');
        
        // Continue collecting if preview is still active
        if (this.isPreviewActive) {
          print('🔄 Preview still active - continuing frame collection...');
          this.isCollecting = true;
        } else {
          print('🛑 Preview disconnected - stopping collection');
        }
        }
      })
      .catch((error) => {
        print('\n✗ Failed to send frames!');
        print('Error details: ' + error);
        
        // Continue collecting even if send failed (if preview is still active)
        if (this.isPreviewActive) {
          print('🔄 Retrying - continuing frame collection...');
          this.isCollecting = true;
        } else {
          print('🛑 Preview disconnected - stopping collection');
        }
      });
  }
}