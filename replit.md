# ContactPic - Contact Profile Picture Manager

## Overview

ContactPic is a cross-platform mobile application (iOS and Android) built with React Native and Expo that helps users add and update profile pictures for their phone contacts. The app integrates with multiple image sources including social networks (Facebook, LinkedIn, Instagram, WhatsApp), Google Image Search, web page crawling, and local photo library.

**Key Features:**
- Browse and search device contacts
- Add/update contact profile photos from multiple sources
- Track recently updated contacts
- Secure API key management for third-party services
- Native contact integration with photo cropping capabilities
- Share extension support (receive images from other apps)

**No Backend:** The application operates entirely client-side, making direct API calls to external services using user-provided API keys stored securely on-device.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework:** React Native with TypeScript and Expo SDK 54

**UI Components:**
- Custom themed components (`ThemedView`, `ThemedText`) that adapt to light/dark mode
- Animated components using `react-native-reanimated` for smooth interactions
- Gesture-based interactions via `react-native-gesture-handler`
- Platform-specific UI adaptations (iOS blur effects, Android material design)

**Navigation Structure:**
- Bottom tab navigation with 3 tabs: Contacts, Recents, Settings
- Stack navigators within each tab for nested screens
- Modal presentations for image cropping and share handling
- Transparent/blurred headers on iOS, solid headers on Android

**State Management:**
- React Context API (`AppContext`) for global app state
- Local component state with React hooks
- Persistent storage via AsyncStorage for app settings and recent updates
- Secure storage via `expo-secure-store` for API keys

**Key Screens:**
1. **ContactsListScreen** - Sectioned list of all device contacts with search
2. **ContactDetailScreen** - Contact info with multiple image source options
3. **ImageSourceScreen** - Platform-specific image selection (Google, Instagram, etc.)
4. **ImageCropScreen** - Manual crop/pan/zoom with gesture controls
5. **WebViewBrowserScreen** - In-app browser for LinkedIn profile scraping
6. **RecentsListScreen** - Timeline of recently updated contact photos
7. **SettingsScreen** - Theme, API keys, and app preferences
8. **ApiKeyScreen** - Secure entry form for third-party API credentials

### Data Layer

**Contact Management:**
- Native contact access via `expo-contacts`
- Read/write permissions for iOS and Android
- Contact photo updates written directly to device contacts
- Contact metadata (notes) used to track image sources

**Image Processing:**
- Image manipulation via `expo-image-manipulator` for cropping and resizing
- Square aspect ratio enforcement for contact photos
- Gesture-based pan/zoom cropping interface
- Image picker integration for local photo selection

**Permissions:**
- Contacts (read/write)
- Photo library access
- File system access for image storage

### External Dependencies

**Third-Party Services (User API Keys Required):**

1. **Google Custom Search API**
   - Image search functionality
   - User provides: API Key + Custom Search Engine ID (CX)
   - Setup: Google Cloud Console + Programmable Search Engine

2. **Instagram API** (Third-Party)
   - Profile image fetching
   - User provides: API Key + Base URL
   - Abstract implementation - requires user's own service endpoint

3. **WhatsApp API** (Third-Party)
   - Profile image fetching via phone number
   - User provides: API Key + Base URL
   - Abstract implementation - requires user's own service endpoint

4. **Web Crawler** (Client-Side)
   - HTML parsing for image extraction
   - No API key required
   - Regex-based image URL extraction from any webpage

**Native Modules:**
- `expo-contacts` - Read/write device contacts
- `expo-image-picker` - Access photo library
- `expo-secure-store` - Encrypted API key storage
- `expo-image-manipulator` - Client-side image processing
- `expo-haptics` - Tactile feedback
- `expo-web-browser` - In-app browser functionality

**Navigation & UI Libraries:**
- `@react-navigation/*` - Navigation framework
- `react-native-reanimated` - Animation library
- `react-native-gesture-handler` - Touch gesture system
- `expo-blur` - iOS blur effects
- `react-native-safe-area-context` - Safe area handling
- `react-native-keyboard-controller` - Keyboard management

**Storage:**
- `@react-native-async-storage/async-storage` - App settings and recent updates
- `expo-secure-store` - Encrypted API key storage
- File system (via Expo) - Cached images

**Platform Support:**
- iOS via Expo
- Android via Expo  
- Web support (limited - primarily for development)

### Design Patterns

**Component Architecture:**
- Functional components with hooks
- Custom hooks for theme (`useTheme`) and screen layout (`useScreenInsets`)
- Animated wrapper components for consistent interaction feedback
- Screen-level wrapper components (`ScreenScrollView`, `ScreenFlatList`) for consistent layouts

**Error Handling:**
- Error boundary component for graceful error recovery
- User-friendly error messages for API failures
- Permission denial handling with prompts to open settings

**Service Layer Abstraction:**
- Separate service modules for each external integration (`services/external/*`)
- Contact operations abstracted in `services/contacts.ts`
- URL parsing utilities for social network detection
- API key validation and error messaging

**Theme System:**
- Light/dark mode support via `useColorScheme`
- Centralized color palette in `constants/theme.ts`
- Platform-specific UI adaptations (iOS vs Android)
- Automatic system theme detection