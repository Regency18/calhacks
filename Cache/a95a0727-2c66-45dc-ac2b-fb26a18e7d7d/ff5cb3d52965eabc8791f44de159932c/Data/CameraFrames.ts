@component
export class ContinuousCameraFrameExample extends BaseScriptComponent {
  
  private cameraModule: CameraModule = require('LensStudio:CameraModule');
  private cameraRequest!: CameraModule.CameraRequest;
  private cameraTexture!: Texture;
  private cameraTextureProvider!: CameraTextureProvider;

  @input
  @hint('The image in the scene that will be showing the captured frame.')
  uiImage?: Image;

  @input internetModule!: InternetModule;

  onAwake(): void {
    this.createEvent('OnStartEvent').bind(() => {
      this.cameraRequest = CameraModule.createCameraRequest();
      this.cameraRequest.cameraId = CameraModule.CameraId.Default_Color;

      this.cameraTexture = this.cameraModule.requestCamera(this.cameraRequest);
      this.cameraTextureProvider = this.cameraTexture.control as CameraTextureProvider;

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
            } else {
              print('Server responded with error: ' + response.status);
            }
          })
          .catch((error) => {
            print('Fetch failed: ' + error);
          });
      });
    });
  }
}
