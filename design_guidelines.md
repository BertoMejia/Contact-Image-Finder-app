# Design Guidelines: Contact Profile Picture Manager

## Architecture Decisions

### Authentication
**No Authentication Required** - This is a single-user utility app focused on managing device contacts locally. However, include:

**Settings Screen Requirements:**
- User-customizable app icon/avatar (generate 1 preset avatar showing a contact card icon)
- Display name field for personalization
- App preferences:
  - Theme selection (light/dark/system)
  - Default crop behavior
  - Notification preferences for share intents

### Navigation Structure

**Root Navigation: Tab Navigation (4 tabs + Floating Action Button)**

Tab Bar Structure:
1. **Contacts** (Home) - List of all contacts
2. **Recents** - Recently updated contact photos
3. **Settings** - API keys, preferences, about
4. **Floating Action Button (FAB)** - Quick add photo to current/last viewed contact

**Navigation Hierarchy:**
- **Contacts Stack:**
  - ContactsListScreen (root)
  - ContactDetailScreen
  - ImageSourceSelectionScreen
  - ImageCropScreen (modal)
  - WebViewBrowserScreen (for LinkedIn)
  
- **Recents Stack:**
  - RecentsListScreen (root)
  - ContactDetailScreen (shared)
  
- **Settings Stack:**
  - SettingsScreen (root)
  - APIKeyManagementScreen
  - AboutScreen

- **Share Handler Flow:**
  - ShareHandlerScreen (modal overlay, shown when app receives shared content)

## Screen Specifications

### 1. ContactsListScreen
**Purpose:** Browse and search all device contacts

**Layout:**
- **Header:** Custom transparent header
  - Left: None
  - Right: Filter/Sort icon button
  - Search bar: Integrated below header, sticky on scroll
  - Top inset: insets.top + Spacing.xl
- **Main Content:** Scrollable list (FlatList)
  - Contact cards with avatar circle, name, subtitle (phone/email preview)
  - Alphabetical section headers
  - Bottom inset: tabBarHeight + Spacing.xl
- **Empty State:** Illustration + "No contacts found" message

**Components:**
- Search bar with clear button
- Contact list item (avatar + text + chevron)
- Section headers (alphabet)
- Pull-to-refresh

### 2. ContactDetailScreen
**Purpose:** View contact info and select image source

**Layout:**
- **Header:** Default navigation header (non-transparent)
  - Left: Back button
  - Title: Contact name
  - Right: Share button (to share contact)
  - Top inset: Spacing.xl
- **Main Content:** Scrollable view
  - Current photo section (large circle avatar, 120x120)
  - Contact info cards (phone, email, websites)
  - "Image Sources" section header
  - Grid of source option cards (2 columns)
  - Bottom inset: tabBarHeight + Spacing.xl
- **Image Source Cards:** Each shows icon + label in card format

**Components:**
- Large avatar preview with edit overlay
- Info cards (phone, email, website lists)
- 2-column grid of source option cards:
  - Facebook, LinkedIn, Instagram, WhatsApp
  - Google Images, Web Crawl, Local Photos
- Each card: 48x48 icon + label below

### 3. ImageCropScreen
**Purpose:** Crop selected image to square for contact photo

**Layout:**
- **Presentation:** Full-screen modal
- **Header:** Custom header (transparent over image)
  - Left: "Cancel" text button
  - Right: "Use Photo" primary button
  - Top inset: insets.top + Spacing.md
- **Main Content:** Full-screen cropper
  - Image with overlay grid
  - Pinch-to-zoom and pan gestures
  - Square crop frame overlay (white border, dimmed outside)
  - Bottom inset: insets.bottom + Spacing.xl
- **Bottom Toolbar:** Floating, centered
  - Rotation button
  - Reset button
  - Background: semi-transparent dark

**Components:**
- Image cropper with gesture handling
- Crop frame overlay
- Floating action toolbar with shadow:
  - shadowOffset: {width: 0, height: 2}
  - shadowOpacity: 0.10
  - shadowRadius: 2

### 4. SettingsScreen
**Purpose:** Configure API keys and app preferences

**Layout:**
- **Header:** Default navigation header (non-transparent)
  - Title: "Settings"
  - Top inset: Spacing.xl
- **Main Content:** Scrollable form
  - Grouped sections with headers
  - Bottom inset: tabBarHeight + Spacing.xl
- **Sections:**
  1. Profile (avatar, display name)
  2. API Keys (Instagram, Google, WhatsApp) - each expandable
  3. Preferences (theme, notifications)
  4. About (version, support, privacy)

**Components:**
- Section headers
- Text input fields with secure entry for API keys
- Toggle switches
- Expandable accordion cards for API configuration
- "Test Connection" buttons (secondary style)
- Submit buttons below each API key section (not in header)

### 5. ImageSourceSelectionScreen
**Purpose:** Display results from selected image source

**Layout:**
- **Header:** Default navigation header (non-transparent)
  - Left: Back button
  - Title: Source name (e.g., "Google Images")
  - Top inset: Spacing.xl
- **Main Content:** Scrollable grid (3 columns)
  - Image thumbnails with selection state
  - Loading indicator during fetch
  - Bottom inset: tabBarHeight + Spacing.xl
- **Empty State:** Icon + message for no results

**Components:**
- 3-column grid of image thumbnails
- Selection checkmark overlay on tap
- Loading skeleton states
- Error state with retry button

### 6. ShareHandlerScreen
**Purpose:** Handle shared images/URLs from other apps

**Layout:**
- **Presentation:** Modal overlay (bottom sheet)
- **Main Content:** Card elevated from bottom
  - Preview of shared item (image thumbnail or URL)
  - "Select Contact" button if no contact set
  - "Add to [Contact Name]" button if contact is set
  - "Cancel" text button
  - Top padding: Spacing.xl
  - Bottom inset: insets.bottom + Spacing.xl

**Components:**
- Bottom sheet modal with drag handle
- Shared item preview
- Primary action button
- Secondary cancel button

### 7. WebViewBrowserScreen (for LinkedIn)
**Purpose:** In-app browser for LinkedIn profiles

**Layout:**
- **Header:** Custom header (non-transparent)
  - Left: Close button
  - Center: URL/title
  - Right: "Extract Image" button (when on profile page)
  - Top inset: Spacing.xl
- **Main Content:** WebView filling screen
  - Bottom inset: tabBarHeight + Spacing.xl
- **Floating Button:** "Use Profile Image" (when applicable)
  - Position: Bottom-right corner
  - Elevation with shadow
  - Bottom: tabBarHeight + Spacing.xl, Right: Spacing.xl

## Design System

### Color Palette
**Primary Colors:**
- Primary: #007AFF (iOS blue, for CTAs)
- PrimaryDark: #0051D5
- PrimaryLight: #4DA3FF

**Neutral Colors:**
- Background: #FFFFFF (light) / #000000 (dark)
- Surface: #F2F2F7 (light) / #1C1C1E (dark)
- SurfaceElevated: #FFFFFF (light) / #2C2C2E (dark)
- Border: #C6C6C8 (light) / #38383A (dark)
- Text: #000000 (light) / #FFFFFF (dark)
- TextSecondary: #3C3C43 (light) / #EBEBF5 (dark)
- TextTertiary: #8E8E93

**Semantic Colors:**
- Success: #34C759
- Error: #FF3B30
- Warning: #FF9500
- Info: #007AFF

**Social Network Colors (for source cards):**
- Facebook: #1877F2
- LinkedIn: #0A66C2
- Instagram: #E4405F
- WhatsApp: #25D366

### Typography
**Font Family:** San Francisco (iOS default), Roboto (Android)

**Text Styles:**
- LargeTitle: 34pt, Bold (screen titles)
- Title1: 28pt, Regular (section headers)
- Title2: 22pt, Bold (card titles)
- Title3: 20pt, Semibold (subsection headers)
- Body: 17pt, Regular (main content)
- Callout: 16pt, Regular (secondary content)
- Subhead: 15pt, Regular (labels, captions)
- Footnote: 13pt, Regular (metadata)
- Caption: 12pt, Regular (fine print)

### Visual Design

**Icons:**
- Use SF Symbols for iOS, Material Icons for Android
- Never use emojis
- Source card icons: Feather icons from @expo/vector-icons
- Icon sizes: 24x24 (standard), 48x48 (source cards), 20x20 (tabs)

**Spacing Scale:**
- xs: 4
- sm: 8
- md: 16
- lg: 24
- xl: 32
- xxl: 48

**Border Radius:**
- Small: 8 (buttons, inputs)
- Medium: 12 (cards)
- Large: 16 (modals, bottom sheets)
- Circle: 9999 (avatars)

**Elevation/Shadows:**
- **Cards:** No shadow, use subtle border instead
- **Floating Action Button:** 
  - shadowOffset: {width: 0, height: 2}
  - shadowOpacity: 0.10
  - shadowRadius: 2
- **Modals/Bottom Sheets:**
  - shadowOffset: {width: 0, height: -2}
  - shadowOpacity: 0.15
  - shadowRadius: 8

**Touch Feedback:**
- All touchable components scale to 0.95 on press
- Background color changes for list items (to Surface color)
- Opacity 0.6 for icon buttons on press

### Critical Assets

**Generate 1 Avatar:**
- Style: Minimalist line art
- Content: Contact card icon with person silhouette
- Format: SVG, circular frame
- Colors: Use primary color on white background
- Size: 200x200

**NO other custom assets needed** - use system icons for all navigation, actions, and social network logos (standard brand colors with text labels).

### Accessibility Requirements
- All interactive elements minimum 44x44 touch target
- Support Dynamic Type (scale text)
- VoiceOver labels on all interactive elements
- Color contrast ratio 4.5:1 minimum
- Focus indicators for keyboard navigation
- Haptic feedback on successful photo update
- Support dark mode via system preference