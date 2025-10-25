@component
export class ContinuousCameraFrameExample extends BaseScriptComponent {
  private internetModule: InternetModule = require("LensStudio:InternetModule");
  private serverUrl = "http://18.119.97.137:5000/analyze";
  
  // Frame collection properties
  private frameBuffer: string[] = [];
  private readonly FRAMES_PER_BATCH = 900;
  private isCollectingFrames = false;
  private frameCount = 0;

  @input
  @hint('The image in the scene that will be showing the captured frame.')
  uiImage?: Image;

  onAwake(): void {
    print('=== CameraFrames Component Initialized ===');
    this.createEvent('OnStartEvent').bind(() => {
      print('OnStartEvent triggered - Starting frame collection');
      this.startFrameCollection();
    });
  }

  private startFrameCollection(): void {
    print('Starting frame collection...');
    this.isCollectingFrames = true;
    this.frameBuffer = [];
    this.frameCount = 0;
    
    // Start collecting frames immediately
    this.collectFrame();
  }

  private collectFrame(): void {
    if (!this.isCollectingFrames) {
      return;
    }

    // Capture the current frame from the camera
    if (this.uiImage) {
      try {
        // Convert the image to base64 string
        const frameData = this.captureFrameAsBase64();
        if (frameData) {
          this.frameBuffer.push(frameData);
          this.frameCount++;
          
          print(`Frame ${this.frameCount} captured and added to buffer`);
          
          // Check if we have enough frames to send
          if (this.frameBuffer.length >= this.FRAMES_PER_BATCH) {
            print(`Collected ${this.FRAMES_PER_BATCH} frames, sending to server...`);
            this.sendFramesToServer();
          } else {
            // Continue collecting frames
            this.scheduleNextFrame();
          }
        } else {
          print('Failed to capture frame, retrying...');
          this.scheduleNextFrame();
        }
      } catch (error) {
        print('Error capturing frame: ' + error);
        this.scheduleNextFrame();
      }
    } else {
      print('No UI Image available for frame capture');
      this.scheduleNextFrame();
    }
  }

  private scheduleNextFrame(): void {
    // Schedule the next frame capture
    // Using a small delay to avoid overwhelming the system
    // Note: In Lens Studio, you might need to use a different timing mechanism
    // For now, we'll call collectFrame immediately and let the frame rate be controlled by the system
    this.collectFrame();
  }

  private captureFrameAsBase64(): string | null {
    try {
      // This is a placeholder - you'll need to implement actual frame capture
      // based on your Lens Studio setup and camera access
      if (this.uiImage) {
        // For now, create a mock frame data
        // In a real implementation, you'd capture the actual camera frame
        const mockFrameData = `frame_${Date.now()}_${Math.random()}`;
        return this.simpleBase64Encode(mockFrameData);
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
          // Optionally retry or handle error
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
    this.collectFrame();
  }
}
