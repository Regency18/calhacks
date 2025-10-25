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
