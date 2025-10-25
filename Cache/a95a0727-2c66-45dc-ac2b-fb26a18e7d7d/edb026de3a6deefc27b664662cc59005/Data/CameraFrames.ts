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
  private readonly TARGET_FRAMES = 30; // 1 second at 30fps
  private readonly FPS = 30;
  private isCollecting = false;
  private frameCount = 0;

  onAwake(): void {
    print('=== CameraFrames Component Initialized ===');
    this.createEvent('OnStartEvent').bind(() => {
      print('OnStartEvent triggered - Setting up camera');
      this.setupCamera();
    });
  }

  private setupCamera(): void {
    print('--- Setting up camera for frame capture ---');
    
    this.cameraRequest = CameraModule.createCameraRequest();
    this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;

    this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
    this.cameraTextureProvider = this.cameraTexture.control as CameraTextureProvider;

    print('Camera setup complete. Starting frame collection...');
    this.startCollectingFrames();
  }

  private startCollectingFrames(): void {
    this.isCollecting = true;
    this.frameBuffer = [];
    this.frameCount = 0;
    
    print(`📸 Starting to collect ${this.TARGET_FRAMES} frames (~${this.TARGET_FRAMES / this.FPS} second at ${this.FPS}fps)`);

    this.cameraTextureProvider.onNewFrame.add((cameraFrame) => {
      if (!this.isCollecting) return;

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
      if (this.isCollecting) {
        this.isCollecting = false;
        print(`✓ Collected ${this.frameBuffer.length} frames. Sending to server...`);
        this.sendFramesToServer();
      }
      return;
    }

    // Debug: Check if texture is valid
    if (!texture) {
      print('⚠️ WARNING: Invalid texture provided to encodeAndCollectFrame');
      return;
    }

    Base64.encodeTextureAsync(
      texture,
      (base64String) => {
        // Debug: Validate base64 string
        if (!base64String || base64String.length === 0) {
          print('⚠️ WARNING: Empty base64 string received');
          return;
        }
        
        this.frameBuffer.push(base64String);
        this.frameCount++;
        
        // Debug: Log first few frames in detail
        if (this.frameCount <= 3) {
          print(`🔍 Frame ${this.frameCount}: base64 length = ${base64String.length} characters`);
        }
        
        // Log progress every 10 frames
        if (this.frameCount % 10 === 0) {
          print(`📊 Progress: ${this.frameCount}/${this.TARGET_FRAMES} frames collected (${Math.round(this.frameCount / this.TARGET_FRAMES * 100)}%)`);
        }
      },
      (error) => {
        print(`⚠️ Frame encoding failed: ${error}`);
        print('This could be why frames aren\'t being sent!');
      },
      CompressionQuality.HighQuality,
      EncodingType.Jpg
    );
  }

  private sendFramesToServer(): void {
    print('--- Preparing to send frames to server ---');
    
    // Debug: Check if we have frames to send
    if (this.frameBuffer.length === 0) {
      print('❌ ERROR: No frames in buffer to send!');
      return;
    }
    
    // Debug: Check InternetModule
    if (!this.internetModule) {
      print('❌ ERROR: InternetModule not available!');
      return;
    }
    
    // Debug: Check server URL
    if (!this.serverUrl || this.serverUrl.trim() === '') {
      print('❌ ERROR: Server URL is empty!');
      return;
    }
    
    // Debug: Validate frame data
    const validFrames = this.frameBuffer.filter(frame => frame && frame.length > 0);
    if (validFrames.length !== this.frameBuffer.length) {
      print(`⚠️ WARNING: ${this.frameBuffer.length - validFrames.length} invalid frames detected`);
    }
    
    const requestData = {
      frames: this.frameBuffer,
      prompt: this.searchPrompt,
      fps: this.FPS,
      frameCount: this.frameBuffer.length,
      timestamp: Date.now()
    };

    print(`📦 Request data prepared:`);
    print(`  - Frames: ${requestData.frames.length}`);
    print(`  - Valid frames: ${validFrames.length}`);
    print(`  - Prompt: "${requestData.prompt}"`);
    print(`  - FPS: ${requestData.fps}`);
    print(`  - Data size: ${JSON.stringify(requestData).length} characters`);
    print(`  - Server URL: ${this.serverUrl}`);
    
    // Test network connectivity first
    this.testNetworkConnectivity();

    print(`🚀 Sending POST request to: ${this.serverUrl}`);

    try {
      this.internetModule
        .fetch(this.serverUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        })
        .then((response) => {
          print(`📡 Response received! Status: ${response.status}`);
          print(`📡 Response headers: ${JSON.stringify(response.headers)}`);
          
          if (response.status === 200) {
            print('✅ Frames sent successfully to server!');
            return response.json();
          } else {
            print(`⚠️ Server responded with error status: ${response.status}`);
            print(`📡 Response text: ${response.text}`);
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
          } else {
            print('⚠️ No data in server response');
          }
        })
        .catch((error) => {
          print('\n❌ Failed to send frames!');
          print('Error type: ' + typeof error);
          print('Error details: ' + JSON.stringify(error));
          print('Error message: ' + (error.message || error));
          print('❌ Test failed.\n');
        });
    } catch (syncError) {
      print('❌ Synchronous error in sendFramesToServer:');
      print('Sync error: ' + JSON.stringify(syncError));
    }
  }

  private testNetworkConnectivity(): void {
    print('--- Testing network connectivity ---');
    
    if (!this.internetModule) {
      print('❌ InternetModule not available for connectivity test');
      return;
    }
    
    // Test with a simple GET request to a reliable endpoint
    const testUrl = 'https://httpbin.org/get';
    print(`🔍 Testing connectivity with: ${testUrl}`);
    
    this.internetModule
      .fetch(testUrl, { method: 'GET' })
      .then((response) => {
        print(`✅ Network connectivity test successful! Status: ${response.status}`);
        return response.json();
      })
      .then((data) => {
        print(`📡 Connectivity test response: ${JSON.stringify(data).substring(0, 100)}...`);
      })
      .catch((error) => {
        print(`❌ Network connectivity test failed: ${error}`);
        print('This might explain why frames aren\'t being sent!');
      });
  }
}