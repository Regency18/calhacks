@component
export class ContinuousCameraFrameExample extends BaseScriptComponent {
  private internetModule: InternetModule = require("LensStudio:InternetModule");
  private serverUrl = "http://18.119.97.137:5000/analyze";

  private cameraModule: CameraModule = require('LensStudio:CameraModule');
  private cameraRequest: CameraModule.CameraRequest;
  private cameraTexture: Texture;
  private cameraTextureProvider: CameraTextureProvider;
  
  // Frame collection properties
  private frameBuffer: string[] = [];
  private readonly FRAMES_PER_BATCH = 900;
  private isCollectingFrames = false;
  private frameCount = 0;

  @input
  @hint('The image in the scene that will be showing the captured frame.')
  uiImage: Image | undefined;

  onAwake(): void {
    print('=== CameraFrames Component Initialized ===');
    
    this.createEvent('OnStartEvent').bind(() => {
      print('OnStartEvent triggered - Setting up camera and starting frame collection');
      
      this.cameraRequest = CameraModule.createCameraRequest();
      this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;

      this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
      this.cameraTextureProvider = this.cameraTexture
        .control as CameraTextureProvider;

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

  private startFrameCollection(): void {
    print('Starting frame collection...');
    this.isCollectingFrames = true;
    this.frameBuffer = [];
    this.frameCount = 0;
  }

  private collectFrame(cameraFrame: any): void {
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
      } else {
        print('Failed to capture frame data');
      }
    } catch (error) {
      print('Error capturing frame: ' + error);
    }
  }

  private captureFrameAsBase64(cameraFrame: any): string | null {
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
    } catch (error) {
      print('Error in captureFrameAsBase64: ' + error);
      return null;
    }
  }

  private simpleBase64Encode(str: string): string {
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

  private sendFramesToServer(): void {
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
        } else {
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

  private clearFrameBuffer(): void {
    this.frameBuffer = [];
    print('Frame buffer cleared');
  }

  private continueFrameCollection(): void {
    print('Continuing frame collection...');
    this.isCollectingFrames = true;
  }

  private sendMessageToServer(): void {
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
        } else {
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
}
