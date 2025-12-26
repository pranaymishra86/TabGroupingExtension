// Background service worker for Tab Grouping Tool

// Color palette for tab groups
const COLORS = ['grey', 'blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan'];
let colorIndex = 0;

// Check if Tab Groups API is available (Chrome/Edge)
const isTabGroupsSupported = typeof chrome !== 'undefined' && chrome.tabGroups;

// Store domain to group ID mapping
let domainGroups = {};

// Auto-grouping mode: true = enabled, false = disabled
let autoGroupingEnabled = true;

/**
 * Extract domain from URL
 */
function getDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch (e) {
    return 'other';
  }
}

/**
 * Get next color from palette
 */
function getNextColor() {
  const color = COLORS[colorIndex];
  colorIndex = (colorIndex + 1) % COLORS.length;
  return color;
}

/**
 * Group tabs by domain using Tab Groups API
 */
async function groupTabsByDomain() {
  if (!isTabGroupsSupported) {
    console.log('Tab Groups API not supported in this browser');
    return;
  }

  // Enable auto-grouping when user manually groups tabs
  autoGroupingEnabled = true;
  console.log('Auto-grouping mode: ENABLED');

  try {
    // Get all tabs in current window
    const tabs = await chrome.tabs.query({ currentWindow: true });
    
    // Group tabs by domain
    const tabsByDomain = {};
    
    tabs.forEach(tab => {
      const domain = getDomain(tab.url);
      if (!tabsByDomain[domain]) {
        tabsByDomain[domain] = [];
      }
      tabsByDomain[domain].push(tab);
    });

    // Reset domain groups mapping
    domainGroups = {};

    // Create groups for each domain with multiple tabs
    for (const [domain, domainTabs] of Object.entries(tabsByDomain)) {
      if (domainTabs.length > 1) {
        const tabIds = domainTabs.map(tab => tab.id);
        
        try {
          // Check if tabs are already in a group
          const existingGroupId = domainTabs[0].groupId;
          
          if (existingGroupId && existingGroupId !== -1) {
            // Update existing group
            domainGroups[domain] = existingGroupId;
          } else {
            // Create new group
            const groupId = await chrome.tabs.group({ tabIds });
            domainGroups[domain] = groupId;
            
            // Update group properties
            await chrome.tabGroups.update(groupId, {
              title: domain,
              color: getNextColor(),
              collapsed: false
            });
          }
        } catch (err) {
          console.error(`Error grouping tabs for ${domain}:`, err);
        }
      }
    }

    console.log('Tabs grouped successfully');
  } catch (error) {
    console.error('Error in groupTabsByDomain:', error);
  }
}

/**
 * Ungroup all tabs in the current window
 */
async function ungroupAllTabs() {
  if (!isTabGroupsSupported) {
    console.log('Tab Groups API not supported in this browser');
    return;
  }

  // Disable auto-grouping when user manually ungroups all tabs
  autoGroupingEnabled = false;
  console.log('Auto-grouping mode: DISABLED');

  try {
    // Get all tabs in current window
    const tabs = await chrome.tabs.query({ currentWindow: true });
    
    // Get all tab IDs that are in groups
    const groupedTabIds = tabs
      .filter(tab => tab.groupId && tab.groupId !== -1)
      .map(tab => tab.id);
    
    if (groupedTabIds.length > 0) {
      // Ungroup all tabs at once
      await chrome.tabs.ungroup(groupedTabIds);
      console.log(`Ungrouped ${groupedTabIds.length} tabs`);
    }
    
    // Clear domain groups mapping
    domainGroups = {};
    
    console.log('All tabs ungrouped successfully');
  } catch (error) {
    console.error('Error in ungroupAllTabs:', error);
    throw error;
  }
}

/**
 * Handle new tab creation
 */
async function handleTabCreated(tab) {
  if (!isTabGroupsSupported) return;
  
  // Skip auto-grouping if disabled
  if (!autoGroupingEnabled) {
    console.log('Auto-grouping disabled - skipping new tab grouping');
    return;
  }

  // Wait a bit for the URL to be loaded
  setTimeout(async () => {
    try {
      const updatedTab = await chrome.tabs.get(tab.id);
      const domain = getDomain(updatedTab.url);
      
      // Check if there are other tabs with same domain
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const sameDomainTabs = tabs.filter(t => getDomain(t.url) === domain && t.id !== tab.id);
      
      if (sameDomainTabs.length > 0) {
        // Check if domain already has a group
        if (domainGroups[domain]) {
          // Add to existing group
          await chrome.tabs.group({
            tabIds: [tab.id],
            groupId: domainGroups[domain]
          });
        } else {
          // Create new group with all tabs of this domain
          const tabIds = [tab.id, ...sameDomainTabs.map(t => t.id)];
          const groupId = await chrome.tabs.group({ tabIds });
          domainGroups[domain] = groupId;
          
          await chrome.tabGroups.update(groupId, {
            title: domain,
            color: getNextColor(),
            collapsed: false
          });
        }
      }
    } catch (error) {
      console.error('Error handling new tab:', error);
    }
  }, 1000);
}

/**
 * Handle tab updates (URL changes)
 */
async function handleTabUpdated(tabId, changeInfo, tab) {
  if (!isTabGroupsSupported) return;
  
  // Skip auto-grouping if disabled
  if (!autoGroupingEnabled) {
    console.log('Auto-grouping disabled - skipping tab URL change grouping');
    return;
  }
  
  if (changeInfo.url) {
    const newDomain = getDomain(changeInfo.url);
    
    try {
      // Get current tab info
      const currentTab = await chrome.tabs.get(tabId);
      
      // Ungroup the tab first (remove from old group)
      if (currentTab.groupId && currentTab.groupId !== -1) {
        await chrome.tabs.ungroup([tabId]);
      }
      
      // Check if there are other tabs with same domain
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const sameDomainTabs = tabs.filter(t => getDomain(t.url) === newDomain && t.id !== tabId);
      
      if (sameDomainTabs.length > 0) {
        // Check if domain already has a group
        if (domainGroups[newDomain]) {
          // Add to existing group
          await chrome.tabs.group({
            tabIds: [tabId],
            groupId: domainGroups[newDomain]
          });
        } else {
          // Create new group with all tabs of this domain
          const tabIds = [tabId, ...sameDomainTabs.map(t => t.id)];
          const groupId = await chrome.tabs.group({ tabIds });
          domainGroups[newDomain] = groupId;
          
          await chrome.tabGroups.update(groupId, {
            title: newDomain,
            color: getNextColor(),
            collapsed: false
          });
        }
      }
    } catch (error) {
      console.error('Error updating tab group:', error);
    }
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'groupTabs') {
    groupTabsByDomain().then(() => {
      sendResponse({ success: true });
    }).catch((error) => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep channel open for async response
  } else if (request.action === 'ungroupAll') {
    ungroupAllTabs().then(() => {
      sendResponse({ success: true });
    }).catch((error) => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep channel open for async response
  } else if (request.action === 'checkSupport') {
    sendResponse({ supported: isTabGroupsSupported });
    return true;
  } else if (request.action === 'getAutoGroupingState') {
    sendResponse({ enabled: autoGroupingEnabled });
    return true;
  }
});

// Listen for tab events
if (isTabGroupsSupported) {
  chrome.tabs.onCreated.addListener(handleTabCreated);
  chrome.tabs.onUpdated.addListener(handleTabUpdated);
}

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  console.log('Tab Grouping Tool installed');
  // Auto-grouping is enabled by default
  autoGroupingEnabled = true;
});