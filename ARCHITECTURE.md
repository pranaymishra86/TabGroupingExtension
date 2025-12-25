# Tab Grouping Tool - Architecture & Technical Documentation

## 📋 Table of Contents
- [Project Overview](#project-overview)
- [File Structure](#file-structure)
- [Component Details](#component-details)
- [Control Flow](#control-flow)
- [Data Flow Diagrams](#data-flow-diagrams)
- [API Usage](#api-usage)
- [Technical Implementation](#technical-implementation)

---

## 🎯 Project Overview

The Tab Grouping Tool is a browser extension that automatically organizes browser tabs by grouping them based on their domain names. It uses the Chrome Tab Groups API to create visual groups with distinct colors for each domain.

### Key Technologies:
- **Manifest V3** - Latest Chrome extension manifest format
- **Service Workers** - Background processing for tab management
- **Chrome Tab Groups API** - Native browser tab grouping functionality
- **Vanilla JavaScript** - No external dependencies

---

## 📁 File Structure

```
TabGroupingTool/
├── manifest.json                 # Extension configuration & metadata
├── background.js                 # Service worker (background logic)
├── popup.html                    # User interface structure
├── popup.js                      # UI interaction logic
├── popup.css                     # UI styling
├── icons/                        # Extension icons
│   ├── icon16.png               # 16x16 toolbar icon
│   ├── icon32.png               # 32x32 icon
│   ├── icon48.png               # 48x48 icon
│   ├── icon128.png              # 128x128 icon
│   ├── icon16.svg               # SVG source files
│   ├── icon32.svg
│   ├── icon48.svg
│   ├── icon128.svg
│   └── convert-icons.html       # Icon conversion utility
├── convert-svg-to-png.js        # Node.js script for icon conversion
├── README.md                    # User documentation
├── INSTALL.md                   # Installation guide
├── ARCHITECTURE.md              # This file - Technical documentation
├── .gitignore                   # Git ignore rules
├── package.json                 # Node.js dependencies (canvas)
└── node_modules/                # Node.js packages (canvas for icon conversion)
```

---

## 🔧 Component Details

### 1. manifest.json
**Purpose**: Configuration file that defines the extension's properties, permissions, and behavior.

**Key Sections**:
```json
{
  "manifest_version": 3,              // Uses latest manifest format
  "name": "Tab Grouping Tool",        // Extension name
  "version": "1.0.0",                 // Version number
  "permissions": [
    "tabs",                           // Access to tab information
    "tabGroups",                      // Access to Tab Groups API
    "storage"                         // Local storage (for future features)
  ],
  "host_permissions": [
    "<all_urls>"                      // Access to all URLs to read domains
  ],
  "background": {
    "service_worker": "background.js" // Background processing script
  },
  "action": {
    "default_popup": "popup.html"     // UI that opens when icon clicked
  }
}
```

**What it does**:
- Declares required permissions from the browser
- Specifies the background service worker
- Links to the popup interface
- Defines extension icons for different sizes

---

### 2. background.js
**Purpose**: Service worker that runs in the background, handling tab events and grouping logic.

**Key Components**:

#### Global Variables:
```javascript
const COLORS = ['grey', 'blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan'];
let colorIndex = 0;                    // Current color in rotation
const isTabGroupsSupported = ...;      // Browser API compatibility check
let domainGroups = {};                 // Maps domain → groupId
```

#### Core Functions:

**`getDomain(url)`**
- Extracts domain from URL
- Input: `https://www.example.com/path` 
- Output: `www.example.com`
- Handles invalid URLs gracefully

**`getNextColor()`**
- Returns next color from palette in rotation
- Cycles through COLORS array
- Ensures diverse group colors

**`groupTabsByDomain()`**
- Main grouping function called by user action
- Process:
  1. Query all tabs in current window
  2. Group tabs by domain into object: `{ domain: [tab, tab, ...] }`
  3. For each domain with 2+ tabs:
     - Create tab group with all tabs
     - Assign color and domain name as title
     - Store groupId in domainGroups mapping

**`ungroupAllTabs()`**
- Removes all tabs from groups
- Process:
  1. Query all tabs in current window
  2. Filter tabs that are in groups (groupId !== -1)
  3. Ungroup all grouped tabs at once
  4. Clear domainGroups mapping

**`handleTabCreated(tab)`**
- Triggered when new tab is created
- Process:
  1. Wait 1 second for URL to load
  2. Get updated tab information
  3. Extract domain from tab URL
  4. Find other tabs with same domain
  5. If matches found:
     - Add to existing group (if one exists)
     - OR create new group with all matching tabs

**`handleTabUpdated(tabId, changeInfo, tab)`**
- Triggered when tab URL changes (user navigates)
- Process:
  1. Extract new domain from updated URL
  2. Ungroup tab from old group
  3. Find other tabs with new domain
  4. If matches found:
     - Add to existing group (if one exists)
     - OR create new group with all matching tabs
  5. If no matches, leave ungrouped

#### Message Handlers:
```javascript
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'groupTabs') {
    // Handle manual grouping request from popup
  } else if (request.action === 'ungroupAll') {
    // Handle ungroup all request from popup
  } else if (request.action === 'checkSupport') {
    // Check if Tab Groups API is supported
  }
});
```

#### Event Listeners:
```javascript
chrome.tabs.onCreated.addListener(handleTabCreated);    // New tabs
chrome.tabs.onUpdated.addListener(handleTabUpdated);    // URL changes
```

---

### 3. popup.html
**Purpose**: User interface structure shown when extension icon is clicked.

**Structure**:
```html
<div class="container">
  <div class="header">
    <!-- Title and subtitle -->
  </div>
  
  <div class="content">
    <div class="info-box">
      <!-- Information message -->
    </div>
    
    <div class="button-group">
      <button id="groupBtn">Group Tabs Now</button>
      <button id="ungroupBtn">Ungroup All</button>
    </div>
    
    <div class="stats">
      <!-- Display total tabs and domains -->
    </div>
    
    <div class="status-message">
      <!-- Success/error messages -->
    </div>
    
    <div class="settings">
      <!-- Feature list -->
    </div>
  </div>
  
  <div class="footer">
    <!-- Version info -->
  </div>
</div>
```

**Key Elements**:
- `#groupBtn` - Triggers manual tab grouping
- `#ungroupBtn` - Triggers ungrouping all tabs
- `#stats` - Shows real-time tab statistics
- `#statusMessage` - Displays operation results
- `#infoBox` - Shows compatibility warnings

---

### 4. popup.js
**Purpose**: Handles user interactions in the popup interface.

**Key Functions**:

**`DOMContentLoaded` Event Handler**
- Initializes popup when opened
- Checks browser API support
- Sets up event listeners
- Loads initial statistics

**`groupBtn` Click Handler**
```javascript
groupBtn.addEventListener('click', async () => {
  // 1. Disable button and show loading state
  // 2. Send 'groupTabs' message to background script
  // 3. Wait for response
  // 4. Show success/error message
  // 5. Re-enable button
  // 6. Reload statistics
});
```

**`ungroupBtn` Click Handler**
```javascript
ungroupBtn.addEventListener('click', async () => {
  // 1. Disable button and show loading state
  // 2. Send 'ungroupAll' message to background script
  // 3. Wait for response
  // 4. Show success/error message
  // 5. Re-enable button
  // 6. Reload statistics
});
```

**`showStatus(message, type)`**
- Displays temporary status message
- Types: 'success' or 'error'
- Auto-hides after 3 seconds

**`loadTabStats()`**
- Queries all tabs in current window
- Counts unique domains
- Updates UI with statistics
- Runs every 5 seconds automatically

---

### 5. popup.css
**Purpose**: Styling for the popup interface.

**Key Design Elements**:
- **Gradient backgrounds** - Purple gradient theme
- **Flexbox layouts** - Responsive container structure
- **Button animations** - Hover effects and transitions
- **Color scheme**:
  - Primary: Purple gradient (#667eea → #764ba2)
  - Secondary: Pink gradient (#f093fb → #f5576c)
  - Success: Green tones
  - Error: Red tones

**Responsive Features**:
- Fixed width (350px) for consistency
- Flexible height based on content
- Smooth transitions on all interactive elements

---

## 🔄 Control Flow

### Flow 1: Extension Installation

```
1. User installs extension
   ↓
2. manifest.json is loaded
   ↓
3. background.js service worker starts
   ↓
4. chrome.runtime.onInstalled event fires
   ↓
5. Event listeners registered:
   - tabs.onCreated
   - tabs.onUpdated
   ↓
6. Extension icon appears in toolbar
```

---

### Flow 2: Manual Grouping (User Clicks "Group Tabs Now")

```
1. User clicks extension icon
   ↓
2. popup.html loads
   ↓
3. popup.js initializes
   ↓
4. loadTabStats() displays current statistics
   ↓
5. User clicks "Group Tabs Now" button
   ↓
6. popup.js sends message: { action: 'groupTabs' }
   ↓
7. background.js receives message
   ↓
8. groupTabsByDomain() executes:
   ├─ Query all tabs
   ├─ Group by domain
   ├─ Create groups for domains with 2+ tabs
   └─ Assign colors and titles
   ↓
9. Success response sent to popup.js
   ↓
10. popup.js shows success message
   ↓
11. Statistics refreshed
```

**Detailed groupTabsByDomain() Flow**:
```
chrome.tabs.query({ currentWindow: true })
   ↓
Group tabs by domain:
{
  "google.com": [tab1, tab2, tab3],
  "github.com": [tab4, tab5],
  "stackoverflow.com": [tab6]
}
   ↓
For each domain with multiple tabs:
   ↓
Create group:
   chrome.tabs.group({ tabIds: [1, 2, 3] })
   ↓
Set properties:
   chrome.tabGroups.update(groupId, {
     title: "google.com",
     color: "blue",
     collapsed: false
   })
   ↓
Store mapping:
   domainGroups["google.com"] = groupId
```

---

### Flow 3: Manual Ungrouping (User Clicks "Ungroup All")

```
1. User clicks "Ungroup All" button
   ↓
2. popup.js sends message: { action: 'ungroupAll' }
   ↓
3. background.js receives message
   ↓
4. ungroupAllTabs() executes:
   ├─ Query all tabs
   ├─ Filter grouped tabs (groupId !== -1)
   ├─ Ungroup all at once: chrome.tabs.ungroup(tabIds)
   └─ Clear domainGroups mapping
   ↓
5. Success response sent to popup.js
   ↓
6. popup.js shows success message
```

---

### Flow 4: Automatic Grouping on New Tab

```
1. User opens new tab
   ↓
2. chrome.tabs.onCreated event fires
   ↓
3. handleTabCreated(tab) called
   ↓
4. Wait 1 second for URL to load
   ↓
5. Get updated tab info
   ↓
6. Extract domain from URL
   ↓
7. Query existing tabs with same domain
   ↓
8. If matching tabs found:
   ├─ Check if domain has existing group
   │  ├─ Yes: Add tab to existing group
   │  └─ No: Create new group with all matching tabs
   └─ Update domainGroups mapping
```

**Example**:
```
User has 3 google.com tabs already grouped
   ↓
User opens new tab, navigates to google.com
   ↓
handleTabCreated detects:
   - New tab domain: google.com
   - Existing tabs: [tab1, tab2, tab3]
   - Existing group: groupId_123
   ↓
Add new tab to groupId_123
   ↓
Result: 4 google.com tabs in one group
```

---

### Flow 5: Automatic Regrouping on URL Change

```
1. User changes URL in existing tab
   ↓
2. chrome.tabs.onUpdated event fires
   ↓
3. handleTabUpdated(tabId, changeInfo, tab) called
   ↓
4. Check if changeInfo contains URL change
   ↓
5. Extract new domain
   ↓
6. Get current tab's groupId
   ↓
7. Ungroup tab from old group:
   chrome.tabs.ungroup([tabId])
   ↓
8. Query tabs with new domain
   ↓
9. If matching tabs found:
   ├─ Check if domain has existing group
   │  ├─ Yes: Add tab to existing group
   │  └─ No: Create new group with all matching tabs
   └─ Update domainGroups mapping
   ↓
10. If no matching tabs: Leave ungrouped
```

**Example**:
```
Tab is in "google.com" group
   ↓
User navigates to "github.com"
   ↓
handleTabUpdated detects URL change:
   - Old domain: google.com
   - New domain: github.com
   ↓
Ungroup from "google.com" group
   ↓
Check for other "github.com" tabs
   ↓
Found 2 other "github.com" tabs with groupId_456
   ↓
Add tab to groupId_456
   ↓
Result: Tab moved from google group to github group
```

---

## 📊 Data Flow Diagrams

### Data Structure: domainGroups

```javascript
// Global state maintained in background.js
domainGroups = {
  "google.com": 123,      // groupId
  "github.com": 456,
  "stackoverflow.com": 789
}
```

**Purpose**: Maps domain names to their group IDs for quick lookup

**Updates**:
- Created: When new group is created
- Used: When adding tabs to existing groups
- Cleared: When ungrouping all tabs

---

### Message Passing Architecture

```
popup.js (Frontend)          background.js (Backend)
      │                              │
      ├─────── message ──────────────→
      │    { action: 'groupTabs' }   │
      │                              ├─ Execute groupTabsByDomain()
      │                              ├─ Process tabs
      │                              ├─ Create groups
      │    { success: true }         │
      ←────── response ──────────────┤
      │                              │
```

**Message Types**:
1. **groupTabs** - Request to group all tabs
2. **ungroupAll** - Request to ungroup all tabs
3. **checkSupport** - Check Tab Groups API availability

---

## 🔌 API Usage

### Chrome Extension APIs Used

#### 1. chrome.tabs
**Purpose**: Query and manipulate browser tabs

**Methods Used**:
```javascript
// Query tabs
chrome.tabs.query({ currentWindow: true })
  → Returns array of tab objects

// Get specific tab
chrome.tabs.get(tabId)
  → Returns tab object

// Group tabs
chrome.tabs.group({ tabIds: [1, 2, 3] })
  → Returns groupId

chrome.tabs.group({ tabIds: [4], groupId: 123 })
  → Adds tab to existing group

// Ungroup tabs
chrome.tabs.ungroup([1, 2, 3])
  → Removes tabs from groups
```

**Tab Object Structure**:
```javascript
{
  id: 123,
  url: "https://www.example.com/path",
  title: "Page Title",
  groupId: 456,      // -1 if not in a group
  windowId: 789,
  active: true,
  // ... other properties
}
```

#### 2. chrome.tabGroups
**Purpose**: Manage tab group properties

**Methods Used**:
```javascript
// Update group
chrome.tabGroups.update(groupId, {
  title: "google.com",
  color: "blue",
  collapsed: false
})
```

**Available Colors**:
- grey, blue, red, yellow, green, pink, purple, cyan

#### 3. chrome.runtime
**Purpose**: Handle extension lifecycle and messaging

**Methods Used**:
```javascript
// Message passing
chrome.runtime.sendMessage({ action: 'groupTabs' })
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Handle message
})

// Extension lifecycle
chrome.runtime.onInstalled.addListener(() => {
  // Extension installed
})
```

---

## 🛠️ Technical Implementation

### Browser Compatibility Detection

```javascript
const isTabGroupsSupported = typeof chrome !== 'undefined' && chrome.tabGroups;
```

**Why**: Firefox doesn't fully support Tab Groups API
**Result**: Feature gracefully disabled with warning message

---

### Asynchronous Operations

All tab operations are asynchronous:
```javascript
async function groupTabsByDomain() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const groupId = await chrome.tabs.group({ tabIds });
  await chrome.tabGroups.update(groupId, { title, color });
}
```

**Why**: Tab operations may take time, especially with many tabs

---

### Error Handling

```javascript
try {
  await chrome.tabs.group({ tabIds });
} catch (error) {
  console.error('Error grouping tabs:', error);
  // Continue with other operations
}
```

**Strategy**: Catch errors per-domain to avoid breaking entire operation

---

### Color Rotation

```javascript
let colorIndex = 0;
function getNextColor() {
  const color = COLORS[colorIndex];
  colorIndex = (colorIndex + 1) % COLORS.length;
  return color;
}
```

**Result**: Each new group gets a different color

---

### Delay for URL Loading

```javascript
setTimeout(async () => {
  const updatedTab = await chrome.tabs.get(tab.id);
  // Process tab
}, 1000);
```

**Why**: New tabs may not have URL immediately loaded
**Trade-off**: 1-second delay ensures URL is available

---

## 🔍 Debugging Tips

### View Background Script Logs
1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Inspect views: background page"
4. Check Console tab

### View Popup Logs
1. Click extension icon
2. Right-click popup
3. Select "Inspect"
4. Check Console tab

### Common Issues

**Tabs not grouping**:
- Check if Tab Groups API is supported
- Verify permissions in manifest.json
- Check background script console for errors

**Extension not loading**:
- Ensure all required files are present
- Check manifest.json syntax
- Verify icon files exist

---

## 📈 Performance Considerations

### Efficiency Measures
1. **Batch operations**: Group all tabs at once instead of one-by-one
2. **State caching**: Store domainGroups mapping to avoid repeated queries
3. **Event-driven**: Only process when events occur, not continuous polling
4. **Minimal UI updates**: Statistics refresh every 5 seconds, not continuously

### Scalability
- Handles 100+ tabs efficiently
- Group creation is O(n) where n = number of tabs
- Domain extraction is O(1) per tab

---

## 🔐 Security & Privacy

### Permissions Justification
- **tabs**: Required to read tab URLs and create groups
- **tabGroups**: Required to use Tab Groups API
- **host_permissions (<all_urls>)**: Required to extract domains from any URL

### Privacy Notes
- Extension only reads domain names, not full URLs or page content
- No data sent to external servers
- No tracking or analytics
- All processing happens locally in browser

---

## 🚀 Future Enhancement Ideas

1. **Persistent groups**: Save groups across browser restarts
2. **Custom rules**: User-defined grouping rules
3. **Whitelist/blacklist**: Exclude certain domains
4. **Auto-collapse**: Automatically collapse groups
5. **Keyboard shortcuts**: Quick access to grouping functions
6. **Group templates**: Save and load group configurations
7. **Statistics dashboard**: Visual analytics of tab usage

---

## 📚 Resources

- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Tab Groups API](https://developer.chrome.com/docs/extensions/reference/tabGroups/)
- [Manifest V3 Migration Guide](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Service Workers in Extensions](https://developer.chrome.com/docs/extensions/mv3/service_workers/)

---

**Document Version**: 1.0.0  
**Last Updated**: 2025-12-25  
**Maintained By**: Tab Grouping Tool Team