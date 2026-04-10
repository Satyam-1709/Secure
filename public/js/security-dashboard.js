// ============================================
// ADVANCED SECURITY DASHBOARD
// ============================================

// Initialize security dashboard
async function initSecurityDashboard() {
  const securitySection = document.getElementById('security-section');
  if (!securitySection) return;

  try {
    // Fetch all security data in parallel
    const [loginHistoryRes, activeSessionsRes, suspiciousRes] = await Promise.all([
      fetch('/api/login-history'),
      fetch('/api/active-sessions'),
      fetch('/api/suspicious-activities'),
    ]);

    const loginHistory = (await loginHistoryRes.json()).loginHistory || [];
    const activeSessions = (await activeSessionsRes.json()).sessions || [];
    const suspiciousActivities = (await suspiciousRes.json()).activities || [];

    // Render sections
    renderLoginHistory(loginHistory);
    renderActiveSessions(activeSessions);
    renderSecurityAlerts(suspiciousActivities);
    renderSecurityScore(activeSessions, loginHistory);
  } catch (error) {
    console.error('Security Dashboard Error:', error);
  }
}

// Render Login History
function renderLoginHistory(history) {
  const container = document.getElementById('login-history-list');
  if (!container) return;

  if (history.length === 0) {
    container.innerHTML = '<p class="empty-state">No login history</p>';
    return;
  }

  container.innerHTML = history
    .map(
      (login) => `
    <div class="history-item ${login.is_suspicious ? 'suspicious' : ''}">
      <div class="history-header">
        <span class="device-info">📱 ${login.device_info}</span>
        <span class="location">📍 ${login.location}</span>
        ${login.is_suspicious ? '<span class="badge suspicious-badge">⚠️ Suspicious</span>' : ''}
      </div>
      <div class="history-details">
        <p><strong>IP:</strong> ${login.ip_address}</p>
        <p><strong>Login:</strong> ${new Date(login.login_time).toLocaleString()}</p>
        ${login.logged_out_at ? `<p><strong>Logout:</strong> ${new Date(login.logged_out_at).toLocaleString()}</p>` : '<p><strong>Status:</strong> Active</p>'}
      </div>
    </div>
  `
    )
    .join('');
}

// Render Active Sessions with Revoke functionality
function renderActiveSessions(sessions) {
  const container = document.getElementById('active-sessions-list');
  if (!container) return;

  if (sessions.length === 0) {
    container.innerHTML = '<p class="empty-state">No active sessions</p>';
    return;
  }

  container.innerHTML = sessions
    .map(
      (session) => `
    <div class="session-item ${session.is_current ? 'current-session' : ''}">
      <div class="session-header">
        <span class="device-type">${getDeviceEmoji(session.device_type)} ${session.device_type.toUpperCase()}</span>
        <span class="device-name">${session.device_name}</span>
        ${session.is_current ? '<span class="badge current-badge">Current Session</span>' : ''}
      </div>
      <div class="session-details">
        <p><strong>Browser:</strong> ${session.browser || 'Unknown'}</p>
        <p><strong>IP:</strong> ${session.ip_address}</p>
        <p><strong>Connected:</strong> ${new Date(session.created_at).toLocaleString()}</p>
        <p><strong>Last Active:</strong> ${new Date(session.last_activity).toLocaleString()}</p>
      </div>
      ${!session.is_current ? `<button class="revoke-btn" onclick="revokeSession(${session.id})">🔒 Revoke</button>` : ''}
    </div>
  `
    )
    .join('');
}

// Render Security Alerts
function renderSecurityAlerts(activities) {
  const container = document.getElementById('security-alerts-list');
  if (!container) return;

  if (activities.length === 0) {
    container.innerHTML = '<p class="empty-state">✅ No security alerts</p>';
    return;
  }

  container.innerHTML = activities
    .map(
      (activity) => `
    <div class="alert-item severity-${activity.severity}">
      <div class="alert-icon">${getSeverityIcon(activity.severity)}</div>
      <div class="alert-content">
        <h4>${activity.activity_type.replace(/_/g, ' ')}</h4>
        <p>${activity.description}</p>
        <small>📍 ${activity.ip_address || 'Unknown'} • ${new Date(activity.created_at).toLocaleString()}</small>
      </div>
      <span class="severity-badge ${activity.severity}">${activity.severity.toUpperCase()}</span>
    </div>
  `
    )
    .join('');
}

// Render Security Score
function renderSecurityScore(sessions, loginHistory) {
  const scoreContainer = document.getElementById('security-score');
  if (!scoreContainer) return;

  let score = 100;

  // Deduct points for suspicious activities
  const suspiciousCount = loginHistory.filter((l) => l.is_suspicious).length;
  score -= suspiciousCount * 5;

  // Bonus for multiple devices (good for security awareness)
  const uniqueDevices = new Set(loginHistory.map((l) => l.device_info)).size;
  if (uniqueDevices > 3) score += 10;

  // Active sessions check
  if (sessions.length > 5) score -= 10;

  score = Math.max(0, Math.min(100, score)); // Clamp between 0-100

  const scoreColor = score >= 80 ? '#00ff88' : score >= 60 ? '#f59e0b' : '#ff3366';

  scoreContainer.innerHTML = `
    <div class="score-display" style="color: ${scoreColor}">
      <div class="score-number">${score}</div>
      <div class="score-label">${getSecurityLevel(score)}</div>
    </div>
    <canvas id="security-gauge"></canvas>
  `;

  // Draw security gauge
  drawSecurityGauge(score);
}

// Helper: Get Device Emoji
function getDeviceEmoji(deviceType) {
  const emojis = {
    desktop: '🖥️',
    mobile: '📱',
    tablet: '📲',
    other: '💻',
  };
  return emojis[deviceType] || '💻';
}

// Helper: Get Severity Icon
function getSeverityIcon(severity) {
  const icons = {
    low: 'ℹ️',
    medium: '⚠️',
    high: '🔴',
    critical: '🚨',
  };
  return icons[severity] || 'ℹ️';
}

// Helper: Get Security Level
function getSecurityLevel(score) {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Fair';
  if (score >= 40) return 'Poor';
  return 'Critical';
}

// Draw Security Gauge Visualization
function drawSecurityGauge(score) {
  const canvas = document.getElementById('security-gauge');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const radius = 60;

  // Clear canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw background arc
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Draw score arc
  const scoreRadian = (score / 100) * Math.PI * 2;
  const color =
    score >= 80
      ? '#00ff88'
      : score >= 60
        ? '#f59e0b'
        : '#ff3366';

  ctx.strokeStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, scoreRadian);
  ctx.stroke();
}

// Revoke Session Function
async function revokeSession(sessionId) {
  if (!confirm('Are you sure you want to revoke this session?')) return;

  try {
    const res = await fetch('/api/revoke-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });

    if (res.ok) {
      showToast('Session revoked successfully', 'success');
      // Refresh dashboard
      initSecurityDashboard();
    } else {
      showToast('Failed to revoke session', 'error');
    }
  } catch (error) {
    showToast('Error revoking session', 'error');
  }
}

// Logout from all devices
async function logoutAllDevices() {
  if (!confirm('This will logout from ALL devices. Continue?')) return;

  try {
    const res = await fetch('/api/logout-all-devices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    if (res.ok) {
      showToast('Logged out from all devices', 'success');
      setTimeout(() => {
        window.location.href = '/login.html';
      }, 1500);
    } else {
      showToast('Failed to logout', 'error');
    }
  } catch (error) {
    showToast('Error during logout', 'error');
  }
}

// Initialize dashboard when page loads
window.addEventListener('DOMContentLoaded', initSecurityDashboard);
