@component
export class ContinuousCameraFrameExample extends BaseScriptComponent {
  private internetModule: InternetModule = require("LensStudio:InternetModule");
  private serverUrl = "http://18.119.97.137/analyze";

  @input
  @hint('The image in the scene that will be showing the captured frame.')
  uiImage?: Image;

  onAwake(): void {
    print('=== CameraFrames Component Initialized ===');
    print('Creating OnStartEvent...');
    
    this.createEvent('OnStartEvent').bind(() => {
      print('✓ OnStartEvent triggered - Ready to send message');
      this.sendMessageToServer();
    });
    
    // Test immediate call for debugging
    print('Testing immediate call to sendMessageToServer...');
    this.testNetworkConnectivity();
    this.sendMessageToServer();
  }

  private testNetworkConnectivity(): void {
    print('--- Testing network connectivity ---');
    
    if (!this.internetModule) {
      print('✗ InternetModule not available for connectivity test');
      return;
    }
    
    // Test with a simple GET request to a reliable endpoint
    const testUrl = 'https://httpbin.org/get';
    print('Testing connectivity with: ' + testUrl);
    
    this.internetModule
      .fetch(testUrl, { method: 'GET' })
      .then((response) => {
        print('✓ Network connectivity test successful! Status: ' + response.status);
        return response.json();
      })
      .then((data) => {
        print('Connectivity test response: ' + JSON.stringify(data));
      })
      .catch((error) => {
        print('✗ Network connectivity test failed: ' + error);
      });
  }

  private sendMessageToServer(): void {
    print('--- Preparing to send message to server ---');
    
    // Check if internetModule is available
    if (!this.internetModule) {
      print('✗ ERROR: InternetModule not available!');
      return;
    }
    
    // Check if serverUrl is valid
    if (!this.serverUrl || this.serverUrl.trim() === '') {
      print('✗ ERROR: Server URL is empty or invalid!');
      return;
    }
    
    const messageData = {
      message: 'Hello from Lens Studio!',
      timestamp: Date.now(),
      status: 'testing connection'
    };

    print('Message data prepared: ' + JSON.stringify(messageData));
    print('Sending POST request to: ' + this.serverUrl);
    print('InternetModule available: ' + (this.internetModule ? 'YES' : 'NO'));

    try {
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
          print('Response headers: ' + JSON.stringify(response.headers));
          
          if (response.status === 200) {
            print('✓ Message sent successfully to server!');
            return response.json();
          } else {
            print('⚠ Server responded with error status: ' + response.status);
            print('Response text: ' + response.text);
          }
        })
        .then((data) => {
          if (data) {
            print('Server response data: ' + JSON.stringify(data));
          }
        })
        .catch((error) => {
          print('✗ Failed to send message!');
          print('Error type: ' + typeof error);
          print('Error details: ' + JSON.stringify(error));
          print('Error message: ' + (error.message || error));
          print('Error stack: ' + (error.stack || 'No stack trace'));
        });
    } catch (syncError) {
      print('✗ Synchronous error in sendMessageToServer:');
      print('Sync error: ' + JSON.stringify(syncError));
    }
  }
}
