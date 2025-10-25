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
    setTimeout(() => {
      this.collectFrame();
    }, 33); // ~30 FPS
  }

  private captureFrameAsBase64(): string | null {
    try {
      // This is a placeholder - you'll need to implement actual frame capture
      // based on your Lens Studio setup and camera access
      if (this.uiImage) {
        // For now, create a mock frame data
        // In a real implementation, you'd capture the actual camera frame
        const mockFrameData = `frame_${Date.now()}_${Math.random()}`;
        return btoa(mockFrameData); // Convert to base64
      }
      return null;
    } catch (error) {
      print('Error in captureFrameAsBase64: ' + error);
      return null;
    }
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
