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
  private readonly DELAY_SECONDS = 120; // Wait 10 seconds before recording
  private isCollecting = false;
  private frameCount = 0;
  private hasStarted = false;

  onAwake(): void {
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

  private setupCamera(): void {
    print('--- Setting up camera for frame capture ---');
    
    this.cameraRequest = CameraModule.createCameraRequest();
    this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;

    this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
    this.cameraTextureProvider = this.cameraTexture.control as CameraTextureProvider;

    // Set up frame handler (will only collect when isCollecting is true)
    this.cameraTextureProvider.onNewFrame.add((cameraFrame) => {
      if (!this.isCollecting) return;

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

  private startCollectingFrames(): void {
    this.isCollecting = true;
    this.frameBuffer = [];
    this.frameCount = 0;
    
    print(`📸 Starting to collect ${this.TARGET_FRAMES} frames (~${this.TARGET_FRAMES / this.FPS} seconds at ${this.FPS}fps)`);
  }

  private encodeAndCollectFrame(texture: Texture): void {
    if (this.frameBuffer.length >= this.TARGET_FRAMES) {
      if (this.isCollecting) {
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
          print('✅ Test complete! One 1-second recording (30 frames) processed successfully.');
        }
      })
      .catch((error) => {
        print('\n✗ Failed to send frames!');
        print('Error details: ' + error);
        print('❌ Test failed.\n');
      });
  }
}