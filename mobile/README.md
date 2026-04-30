# 📱 Shivalik Vyamshala — Customer Mobile App

React Native app for customers (Android + iOS).

## ⚠️ This is the source code only

To produce actual `.apk` (Android) or `.ipa` (iOS) files, you need to set up a React Native development environment. This cannot be done in the chat.

## Prerequisites

### For Android APK
- **Node.js 18+** (https://nodejs.org)
- **JDK 17** (https://adoptium.net)
- **Android Studio** (https://developer.android.com/studio)
- Set ANDROID_HOME environment variable
- Android SDK with Build Tools 34.0.0+

### For iOS IPA
- **macOS** (REQUIRED — iOS apps cannot be built on Windows/Linux)
- **Xcode 15+** (App Store)
- **CocoaPods** (`sudo gem install cocoapods`)
- **Apple Developer Account** ($99/year — required for distribution)

## Setup Steps

```bash
# 1. Install dependencies
cd mobile
npm install

# 2. Initialize the React Native project (if android/ios folders missing)
# Note: This step ONLY needed if you don't already have android/ and ios/ folders.
# Run: npx react-native init ShivalikVyamshala (in a temp folder), then copy android/ and ios/ folders here.

# 3. Update API URL
# Edit src/services/api.js and change API_BASE to your deployed backend URL
# Example: const API_BASE = 'https://api.yourgym.com/api';

# 4. Start metro bundler (for testing)
npm start

# 5. Run on Android emulator (must be running)
npm run android

# 6. Run on iOS simulator (Mac only)
npm run ios
```

## Building Production APK (Android)

```bash
# 1. Generate a keystore (one time only - KEEP THIS SAFE!)
cd android/app
keytool -genkeypair -v -storetype PKCS12 -keystore svg-release-key.keystore -alias svg-key -keyalg RSA -keysize 2048 -validity 10000

# 2. Edit android/gradle.properties
# Add:
# SVG_UPLOAD_STORE_FILE=svg-release-key.keystore
# SVG_UPLOAD_KEY_ALIAS=svg-key
# SVG_UPLOAD_STORE_PASSWORD=your_password
# SVG_UPLOAD_KEY_PASSWORD=your_password

# 3. Build the release APK
cd android
./gradlew assembleRelease

# Output APK location:
# android/app/build/outputs/apk/release/app-release.apk
```

## Building iOS IPA (Mac only)

```bash
# 1. Install pods
cd ios
pod install

# 2. Open in Xcode
open ShivalikVyamshala.xcworkspace

# 3. In Xcode:
#    - Product → Archive
#    - Distribute App → App Store Connect (or Ad Hoc / Enterprise)
#    - This produces the .ipa file
```

## Distribution

### Android
- **Direct APK**: Share `app-release.apk` with members; they enable "Install from unknown sources" and install
- **Google Play Store**: Upload `app-release.aab` (use `./gradlew bundleRelease`)

### iOS
- **App Store**: Submit via App Store Connect (requires app review, takes 1-7 days)
- **Enterprise/TestFlight**: Distribute internally to up to 10,000 testers

## Common Issues

- **"API connection failed"**: Check that `API_BASE` in `src/services/api.js` points to your deployed backend
- **For Android emulator**: use `http://10.0.2.2:4000/api` (10.0.2.2 = host machine's localhost)
- **For physical Android device**: use your computer's IP `http://192.168.X.X:4000/api`
- **For production**: Deploy backend to a server with HTTPS, then use that URL

## What's included

- ✅ Login (OTP-based)
- ✅ Dashboard with check-in, streak, status
- ✅ BMI history & progress
- ✅ Diet chart (locked if unpaid)
- ✅ Payment history
- ⏳ Push notifications (need Firebase setup)
- ⏳ Progress photo upload (need image picker)
- ⏳ Offers/festival posters
- ⏳ Leaderboard
