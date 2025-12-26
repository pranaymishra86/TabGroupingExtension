// Popup script for Tab Grouping Tool

document.addEventListener('DOMContentLoaded', async () => {
  const groupBtn = document.getElementById('groupBtn');
  const ungroupBtn = document.getElementById('ungroupBtn');
  const statusMessage = document.getElementById('statusMessage');
  const statsDiv = document.getElementById('stats');
  const totalTabsSpan = document.getElementById('totalTabs');
  const totalDomainsSpan = document.getElementById('totalDomains');
  const infoBox = document.getElementById('infoBox');
  const modeIndicator = document.getElementById('modeIndicator');
  const modeStatus = document.getElementById('modeStatus');

  // Check if Tab Groups API is supported
  let isSupported = false;
  try {
    const response = await chrome.runtime.sendMessage({ action: 'checkSupport' });
    isSupported = response.supported;
  } catch (error) {
    console.error('Error checking support:', error);
  }

  if (!isSupported) {
    infoBox.innerHTML = '<p style="color: #f44336;"><strong>Note:</strong> Tab Groups API is not fully supported in this browser. The extension works best in Chrome or Edge.</p>';
    groupBtn.disabled = true;
    groupBtn.textContent = 'Not Supported';
    groupBtn.classList.add('disabled');
    ungroupBtn.disabled = true;
    ungroupBtn.textContent = 'Not Supported';
    ungroupBtn.classList.add('disabled');
  }

  // Load and display current tab statistics and mode state
  loadTabStats();
  updateModeIndicator();

  // Handle group button click
  groupBtn.addEventListener('click', async () => {
    if (!isSupported) return;

    groupBtn.disabled = true;
    groupBtn.innerHTML = '<span class="btn-icon">⏳</span> Grouping...';
    statusMessage.textContent = '';
    statusMessage.className = 'status-message';

    try {
      const response = await chrome.runtime.sendMessage({ action: 'groupTabs' });
      
      if (response.success) {
        showStatus('✅ Tabs grouped! Auto-grouping enabled.', 'success');
        groupBtn.innerHTML = '<span class="btn-icon">✓</span> Grouped!';
        
        // Update mode indicator
        updateModeIndicator();
        
        // Reload stats after grouping
        setTimeout(() => {
          loadTabStats();
          groupBtn.disabled = false;
          groupBtn.innerHTML = '<span class="btn-icon">📋</span> Group Tabs Now';
        }, 1500);
      } else {
        showStatus('❌ Error: ' + (response.error || 'Unknown error'), 'error');
        groupBtn.disabled = false;
        groupBtn.innerHTML = '<span class="btn-icon">📋</span> Group Tabs Now';
      }
    } catch (error) {
      showStatus('❌ Error: ' + error.message, 'error');
      groupBtn.disabled = false;
      groupBtn.innerHTML = '<span class="btn-icon">📋</span> Group Tabs Now';
    }
  });

  // Handle ungroup button click
  ungroupBtn.addEventListener('click', async () => {
    if (!isSupported) return;

    ungroupBtn.disabled = true;
    ungroupBtn.innerHTML = '<span class="btn-icon">⏳</span> Ungrouping...';
    statusMessage.textContent = '';
    statusMessage.className = 'status-message';

    try {
      const response = await chrome.runtime.sendMessage({ action: 'ungroupAll' });
      
      if (response.success) {
        showStatus('✅ Tabs ungrouped! Auto-grouping disabled.', 'success');
        ungroupBtn.innerHTML = '<span class="btn-icon">✓</span> Ungrouped!';
        
        // Update mode indicator
        updateModeIndicator();
        
        // Reload stats after ungrouping
        setTimeout(() => {
          loadTabStats();
          ungroupBtn.disabled = false;
          ungroupBtn.innerHTML = '<span class="btn-icon">🔓</span> Ungroup All';
        }, 1500);
      } else {
        showStatus('❌ Error: ' + (response.error || 'Unknown error'), 'error');
        ungroupBtn.disabled = false;
        ungroupBtn.innerHTML = '<span class="btn-icon">🔓</span> Ungroup All';
      }
    } catch (error) {
      showStatus('❌ Error: ' + error.message, 'error');
      ungroupBtn.disabled = false;
      ungroupBtn.innerHTML = '<span class="btn-icon">🔓</span> Ungroup All';
    }
  });

  /**
   * Display status message
   */
  function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.style.display = 'block';

    setTimeout(() => {
      statusMessage.style.display = 'none';
    }, 3000);
  }

  /**
   * Load and display tab statistics
   */
  async function loadTabStats() {
    try {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const domains = new Set();

      tabs.forEach(tab => {
        try {
          const url = new URL(tab.url);
          domains.add(url.hostname);
        } catch (e) {
          // Ignore invalid URLs
        }
      });

      totalTabsSpan.textContent = tabs.length;
      totalDomainsSpan.textContent = domains.size;
      statsDiv.style.display = 'block';
    } catch (error) {
      console.error('Error loading tab stats:', error);
    }
  }

  /**
   * Update mode indicator based on auto-grouping state
   */
  async function updateModeIndicator() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getAutoGroupingState' });
      const enabled = response.enabled;
      
      if (enabled) {
        modeStatus.textContent = 'Enabled';
        modeIndicator.classList.remove('disabled');
      } else {
        modeStatus.textContent = 'Disabled';
        modeIndicator.classList.add('disabled');
      }
    } catch (error) {
      console.error('Error updating mode indicator:', error);
    }
  }

  /**
   * Refresh stats and mode periodically
   */
  setInterval(() => {
    loadTabStats();
    updateModeIndicator();
  }, 5000);
});