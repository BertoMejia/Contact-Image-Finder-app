# ContactPic

ContactPic helps you find and add profile photos for people in your phone contacts. Browse and search contacts, choose an image from supported sources, crop it, and save it to the contact. The app also detects contacts added after the first sync and sends a device notification when a new contact has no profile photo.

Contacts already on the phone when ContactPic first runs are used to establish a baseline, so they do not trigger a burst of “new contact” notifications. Notifications require permission and are supported on iOS and Android; contact access and photo updates require a mobile device.

## Requirements

- Node.js 20 or newer and npm
- Expo Go on an iOS or Android device for the quickest device setup
- Contact access on the device to browse and update contacts

## Install and run

1. Clone or download this project and open a terminal in the project folder.
2. Install the JavaScript dependencies:

   ```sh
   npm install
   ```

3. Start the Expo development server:

   ```sh
   npx expo start
   ```

   In Replit, use `npm run dev` to start the configured preview workflow.

4. Install **Expo Go** from the Apple App Store or Google Play Store, then scan the QR code shown by Expo. Grant contacts and notification permissions when prompted.

For an iOS simulator or Android emulator, use `npm run ios` or `npm run android` after installing the corresponding native development tools. To run the web version, use `npm run web`; device contacts, contact-photo updates, and local notifications are not available there.

## Configuration

Image lookup providers may need API keys or service URLs. Configure supported providers in the app’s **Settings** screen. API keys are stored using the device’s secure storage.

The `expo-notifications` and contacts permission changes are native app configuration. For a standalone iOS or Android install, create a native build after making configuration changes; Expo Go is intended for development and testing.
