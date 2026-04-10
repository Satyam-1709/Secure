// ============================================
// PASSWORD STRENGTH CHECKER
// ============================================

async function checkPasswordStrengthRealtime(passwordElement) {
  const password = passwordElement.value;
  const feedbackElement = document.getElementById('password-feedback');
  const strengthBar = document.getElementById('strength-bar');

  if (!password) {
    feedbackElement.innerHTML = '';
    if (strengthBar) strengthBar.style.width = '0%';
    return;
  }

  try {
    const res = await fetch('/api/check-password-strength', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });

    const { score, level, feedback } = await res.json();

    // Update strength bar
    if (strengthBar) {
      strengthBar.style.width = score + '%';

      if (level === 'strong') {
        strengthBar.style.background = 'var(--neon-green)';
        strengthBar.style.boxShadow = '0 0 10px rgba(0, 255, 136, 0.5)';
      } else if (level === 'medium') {
        strengthBar.style.background = '#f59e0b';
        strengthBar.style.boxShadow = '0 0 10px rgba(245, 158, 11, 0.5)';
      } else {
        strengthBar.style.background = 'var(--danger-red)';
        strengthBar.style.boxShadow = '0 0 10px rgba(255, 51, 102, 0.5)';
      }
    }

    // Update feedback
    if (feedbackElement) {
      const feedbackHtml = `
        <div class="strength-feedback strength-${level}">
          <strong>Password Strength: ${level.toUpperCase()} (${score}/100)</strong>
          ${
            feedback.length > 0
              ? `<ul>${feedback.map((f) => `<li>• ${f}</li>`).join('')}</ul>`
              : '<p>✅ Password strength is excellent</p>'
          }
        </div>
      `;
      feedbackElement.innerHTML = feedbackHtml;
    }
  } catch (error) {
    console.error('Password strength check failed:', error);
  }
}

// Attach to registration forms
function setupPasswordStrengthChecker() {
  const passwordInput = document.getElementById('password');
  if (passwordInput) {
    passwordInput.addEventListener('input', (e) => checkPasswordStrengthRealtime(e.target));
    passwordInput.addEventListener('change', (e) => checkPasswordStrengthRealtime(e.target));
  }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', setupPasswordStrengthChecker);
