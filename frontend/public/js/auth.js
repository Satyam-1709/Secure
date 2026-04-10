// IntrusionX Registration Logic
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    const passwordInput = document.getElementById('password');
    const strengthBar = document.getElementById('strength-bar');

    passwordInput.addEventListener('input', (e) => {
        const val = e.target.value;
        let strength = 0;
        if (val.length >= 8) strength += 33;
        if (val.match(/[A-Z]/) && val.match(/[0-9]/)) strength += 33;
        if (val.match(/[^a-zA-Z0-9]/)) strength += 34;
        
        strengthBar.style.width = strength + '%';
        if (strength < 34) {
            strengthBar.style.background = 'var(--danger-red)';
            strengthBar.style.boxShadow = '0 0 10px rgba(255, 51, 102, 0.5)';
        }
        else if (strength < 67) {
            strengthBar.style.background = '#f59e0b';
            strengthBar.style.boxShadow = '0 0 10px rgba(245, 158, 11, 0.5)';
        }
        else {
            strengthBar.style.background = 'var(--neon-green)';
            strengthBar.style.boxShadow = '0 0 10px rgba(0, 255, 136, 0.5)';
        }
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = passwordInput.value;

        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                showToast(data.message, 'success');
                setTimeout(() => window.location.href = '/login.html', 1500);
            } else {
                showToast(data.error, 'error');
            }
        } catch (err) {
            showToast('Network interface error.', 'error');
        }
    });
}

// IntrusionX Login Logic
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    let otpRequested = false;
    let otpVerified = false;
    let currentUsername = '';
    let currentPassword = '';

    const otpSection = document.getElementById('otp-section');
    const loginBtn = document.getElementById('loginBtn');
    const fingerprintIcon = document.getElementById('fingerprintIcon');
    const fingerprintStatus = document.getElementById('fingerprint-status');

    if (fingerprintIcon) {
        fingerprintIcon.style.pointerEvents = 'none';
        fingerprintIcon.style.opacity = '0.5';
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const otpInput = document.getElementById('otp').value;

        if (!otpRequested) {
            // Request OTP first
            if (!username || !password) {
                showToast('Please enter username and password', 'error');
                return;
            }

            try {
                const res = await fetch('/api/request-otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const data = await res.json();

                if (res.ok) {
                    currentUsername = username;
                    currentPassword = password;
                    otpRequested = true;
                    showToast('Credentials accepted. Check for OTP.', 'success');
                    if (otpSection) otpSection.classList.remove('hidden');
                    if (loginBtn) loginBtn.innerText = 'VERIFY OTP //>';
                    // Show OTP in dev mode
                    if (data.otp) {
                        showToast(`DEV MODE - Your OTP: ${data.otp}`, 'info');
                    }
                } else {
                    showToast(data.error || 'Failed to request OTP', 'error');
                }
            } catch (err) {
                showToast('Network interface error.', 'error');
            }
            return;
        }

        if (otpRequested && !otpVerified) {
            // Verify OTP
            if (!otpInput) {
                showToast('Please enter OTP', 'error');
                return;
            }

            try {
                const res = await fetch('/api/verify-otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: currentUsername, otp: otpInput })
                });
                const data = await res.json();

                if (res.ok) {
                    otpVerified = true;
                    showToast('OTP verified. Now touch the fingerprint sensor.', 'success');
                    if (loginBtn) loginBtn.innerText = 'WAITING FOR FINGERPRINT';
                    if (loginBtn) loginBtn.disabled = true;
                    if (fingerprintIcon) {
                        fingerprintIcon.classList.add('active');
                        fingerprintIcon.style.pointerEvents = 'auto';
                        fingerprintIcon.style.opacity = '1';
                        fingerprintIcon.style.borderColor = 'var(--neon-green)';
                        fingerprintIcon.style.boxShadow = '0 0 30px rgba(0, 255, 136, 0.6)';
                    }
                    if (fingerprintStatus) {
                        fingerprintStatus.textContent = 'OTP OK. Place your finger on the sensor to complete authentication.';
                        fingerprintStatus.classList.remove('hidden');
                    }
                } else {
                    showToast(data.error || 'Invalid OTP', 'error');
                }
            } catch (err) {
                showToast('Network interface error.', 'error');
            }
            return;
        }

        if (otpVerified && loginBtn && loginBtn.disabled) {
            showToast('Touch the fingerprint sensor to finish login.', 'info');
            return;
        }
    });

    if (fingerprintIcon) {
        fingerprintIcon.addEventListener('click', async () => {
            if (!otpVerified) {
                showToast('Complete OTP verification first.', 'error');
                return;
            }

            if (fingerprintStatus) {
                fingerprintStatus.textContent = 'Scanning fingerprint...';
                fingerprintStatus.classList.remove('hidden');
            }

            fingerprintIcon.textContent = '🔄';
            fingerprintIcon.style.opacity = '0.7';
            fingerprintIcon.style.pointerEvents = 'none';
            fingerprintIcon.style.transform = 'scale(1.1)';

            setTimeout(async () => {
                try {
                    const res = await fetch('/api/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ username: currentUsername, password: currentPassword })
                    });
                    if (res.ok) {
                        showToast('Fingerprint verified. ACCESS GRANTED', 'success');
                        setTimeout(() => window.location.href = '/dashboard.html', 1000);
                    } else {
                        showToast('Fingerprint authentication failed.', 'error');
                        fingerprintIcon.textContent = '🔐';
                        fingerprintIcon.style.opacity = '1';
                        fingerprintIcon.style.pointerEvents = 'auto';
                        fingerprintIcon.style.transform = 'scale(1)';
                        fingerprintIcon.style.borderColor = 'var(--neon-blue)';
                        fingerprintIcon.style.boxShadow = '0 0 20px rgba(0,255,255,0.15)';
                        fingerprintIcon.classList.remove('active');
                        if (fingerprintStatus) {
                            fingerprintStatus.textContent = 'Authentication failed. Try again.';
                        }
                    }
                } catch (err) {
                    showToast('Connection Refused.', 'error');
                    fingerprintIcon.textContent = '🔐';
                    fingerprintIcon.style.opacity = '1';
                    fingerprintIcon.style.pointerEvents = 'auto';
                    fingerprintIcon.style.transform = 'scale(1)';
                    fingerprintIcon.style.borderColor = 'var(--neon-blue)';
                    fingerprintIcon.style.boxShadow = '0 0 20px rgba(0,255,255,0.15)';
                    fingerprintIcon.classList.remove('active');
                }
            }, 1500);
        });
    }
}

// IntrusionX Dashboard Logic
async function initDashboard() {
    const dashboardContent = document.getElementById('dashboard-content');
    if (!dashboardContent) return;

    try {
        const res = await fetch('/api/me');
        if (!res.ok) {
            window.location.href = '/login.html';
            return;
        }
        const data = await res.json();
        document.getElementById('userId').textContent = "SYS-" + String(data.user.id).padStart(4, '0');
        document.getElementById('profileName').textContent = data.user.username;
        document.getElementById('createdAt').textContent = new Date(data.user.created_at).toLocaleString();
        document.getElementById('lastLogin').textContent = new Date(data.user.last_login).toLocaleString();
        
        dashboardContent.classList.remove('hidden');

        // Simulate baseline tracking
        setInterval(() => {
            const logs = [
                "[AI] Heartbeat sync optimal.",
                "[SYS] Route tables verified.",
                "[AI] User typing cadence: Nominal.",
                "[NET] Encrypted packet transferred."
            ];
            addBehaviorLog(logs[Math.floor(Math.random() * logs.length)]);
        }, 4000);

    } catch (err) {
        window.location.href = '/login.html';
    }

    // Navigation Menu Handler
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            const section = item.textContent;
            if (section === 'OVERVIEW') {
                showToast('OVERVIEW SECTION LOADED', 'info');
            } else if (section === 'THREAT INTEL') {
                showToast('Fetching threat intelligence feeds...', 'info');
            } else if (section === 'NETWORK LOGS') {
                showToast('Network packet analysis in progress...', 'info');
            } else if (section === 'SETTINGS') {
                showToast('Accessing security parameters...', 'info');
            }
        });
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await fetch('/api/logout', { method: 'POST' });
                window.location.href = '/index.html';
            } catch (err) {
                showToast('Logout failed', 'error');
            }
        });
    }

    // Threat Simulation
    const simulateAttackBtn = document.getElementById('simulateAttackBtn');
    if (simulateAttackBtn) {
        simulateAttackBtn.addEventListener('click', () => {
            document.getElementById('threatPanel').classList.remove('hidden');
            document.getElementById('threatLevelStatus').textContent = "CRITICAL";
            document.getElementById('threatLevelStatus').style.color = "var(--danger-red)";
            document.getElementById('threatLevelStatus').classList.add('blinking');
            
            const logBox = document.getElementById('threatLog');
            logBox.innerHTML = '';
            
            const attacks = [
                "[FIREWALL] Port scan detected from 10.0.0.45",
                "[IDS] Brute force signature matched on /api/auth",
                "[AI] Anomaly detected: Access requested from unknown geography",
                "[CORE] Initiating lockdown protocols..."
            ];
            
            let i = 0;
            const logInterval = setInterval(() => {
                if (i < attacks.length) {
                    const p = document.createElement('p');
                    p.innerText = `> ${attacks[i]}`;
                    p.classList.add('critical');
                    logBox.appendChild(p);
                    logBox.scrollTop = logBox.scrollHeight;
                    addBehaviorLog(`ALERT: ${attacks[i]}`, true);
                    i++;
                } else {
                    clearInterval(logInterval);
                }
            }, 600);
        });
    }
}

// Run dashboard init when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboard);
} else {
    initDashboard();
}
