# Design Guidelines: Frigate Multi-Server Video Surveillance Dashboard

## Design Approach
**Selected Approach:** Design System (Utility-Focused)
**Justification:** This is a mission-critical surveillance dashboard where efficiency, clarity, and reliability are paramount. Users need to quickly monitor multiple video feeds and manage complex configurations.
**Reference System:** Material Design with dark mode emphasis for 24/7 monitoring environments

## Core Design Principles
- **Clarity First:** Every element must serve a clear purpose in video monitoring
- **Dark Mode Native:** Optimized for low-light control room environments
- **Information Density:** Maximize useful information while maintaining readability
- **Status Awareness:** Clear visual indicators for connection states and system health

## Color Palette

### Dark Mode (Primary)
- **Background:** 210 25% 8% (deep slate)
- **Surface:** 210 20% 12% (elevated panels)
- **Primary:** 210 100% 60% (blue for actions)
- **Success:** 120 60% 50% (green for online/healthy)
- **Warning:** 45 100% 60% (amber for warnings)
- **Error:** 0 70% 55% (red for offline/errors)
- **Text Primary:** 210 10% 95%
- **Text Secondary:** 210 10% 70%

### Light Mode (Secondary)
- **Background:** 210 20% 98%
- **Surface:** 210 15% 100%
- **Primary:** 210 100% 45%
- **Text Primary:** 210 25% 15%

## Typography
- **Primary Font:** Inter (Google Fonts)
- **Monospace:** JetBrains Mono (for technical data)
- **Hierarchy:** 
  - Headers: font-semibold
  - Body: font-normal
  - Technical data: font-mono text-sm
  - Status indicators: font-medium

## Layout System
**Spacing Primitives:** Tailwind units of 2, 4, 8, 12, 16
- **Micro spacing:** p-2, m-2 (component internals)
- **Standard spacing:** p-4, gap-4 (between related elements)
- **Section spacing:** p-8, mb-8 (major sections)
- **Large spacing:** p-12, gap-12 (page-level separation)

## Component Library

### Navigation
- **Top Bar:** Fixed header with host status indicators and user controls
- **Sidebar:** Collapsible panel for host management and saved views
- **Breadcrumbs:** Current view/edit context

### Video Components
- **Camera Tiles:** 16:9 aspect ratio containers with overlay controls
- **Grid Layout:** Flexible grid system (1x1, 2x2, 3x3, 4x4, custom)
- **Stream Status:** Clear online/offline/loading states with color coding
- **Tile Controls:** Minimal overlay with expand, settings, remove actions

### Data Displays
- **Host Cards:** Status, name, camera count, connection health
- **Camera Lists:** Hierarchical view with server grouping
- **Status Indicators:** Dot indicators with consistent color coding
- **Tables:** Clean, scannable format for technical data

### Forms & Controls
- **Input Fields:** Dark-optimized with clear focus states
- **Toggle Switches:** For stream types (HLS/JPEG)
- **Dropdown Menus:** Server selection and camera filtering
- **Action Buttons:** Primary (blue), secondary (outline), danger (red)

### Overlays
- **Modals:** Host configuration, view settings
- **Tooltips:** Minimal, informative on hover
- **Context Menus:** Right-click tile actions
- **Notifications:** Toast-style for operations feedback

## Specific Dashboard Features

### Host Management Panel
- **Add Host Form:** URL validation with real-time status check
- **Host Cards:** Grid layout showing connection status, camera count
- **Status Pills:** Online (green), offline (red), checking (amber)

### Camera Grid Editor
- **Drag Zones:** Clear drop targets with visual feedback
- **Resize Handles:** Corner handles for tile sizing
- **Grid Overlay:** Optional guide lines for alignment
- **Empty States:** Clear instructions for adding cameras

### Video Streaming
- **Loading States:** Skeleton screens during stream initialization
- **Error States:** Clear error messages with retry options
- **Controls Overlay:** Minimal, fade on idle
- **Fullscreen Mode:** Clean, distraction-free viewing

## Responsive Behavior
- **Desktop First:** Optimized for control room monitors
- **Tablet:** Simplified grid with touch-friendly controls
- **Mobile:** Single-column layout with stacked cameras

## Animations
**Minimal Approach:** Only essential feedback animations
- **State Transitions:** 150ms ease for status changes
- **Hover Effects:** Subtle opacity/scale changes
- **Loading:** Subtle pulse on connection states
- **No Video Animations:** Avoid interfering with video streams

This design system prioritizes operational efficiency and 24/7 usability in professional surveillance environments while maintaining modern web standards.