# 🧪 COMPLETE TESTING GUIDE

## Prerequisites
- Server running: `npm run dev`
- Browser open to: http://localhost:3000
- Developer console ready (F12)

---

## TEST 1: User Registration with Password Strength

### Objective
Verify password strength validation is working with real-time feedback.

### Steps
1. Navigate to `http://localhost:3000/register.html`
2. Enter Username: `john_doe`
3. In Password field, start typing:
   - Type: `test` → Shows **WEAK** (red) with feedback
   - Add: `test123` → Shows **WEAK** 
   - Change to: `Test@123Pass` → Shows **STRONG** (green) ✅
4. Click "⚡ Execute Provisioning"
5. Should see: "User registered successfully!" toast

### Expected Results
✅ ✅ ✅
- Password feedback updates live
- Color changes based on strength
- Registration completes and redirects to `/login.html`

---

## TEST 2: OTP-Based 2FA Login

### Objective
Test two-factor authentication flow with OTP.

### Steps
1. Navigate to `http://localhost:3000/login.html`
2. Enter Credentials:
   - Username: `john_doe`
   - Password: `Test@123Pass`
3. Click "VERIFY OTP //>"
4. **DEV MODE**: Check browser console for OTP
   - OR check toast notification (top 5 seconds)
   - Example: `DEV MODE - Your OTP: 456789`
5. Copy the OTP number
6. Paste in OTP field
7. Click "VERIFY OTP //>" again
8. Should redirect to `/dashboard.html`

### Expected Results
✅ ✅ ✅
- OTP sent successfully (shown in dev mode)
- OTP input field appears after first step
- 2FA verification completes
- Session created and user logged in

---

## TEST 3: Session Activity Dashboard

### Objective
Verify session tracking, device detection, and session management.

### Steps
1. After successful login (Test 2), scroll to "📱 Active Sessions"
2. Verify session details:
   - Device Type: Should show desktop/mobile emoji
   - Device Name: Should show browser + OS info (e.g., "Chrome Windows")
   - IP Address: Should show localhost IP
   - Connected Time: Should show recent time
   - **Current Session** badge: Should be visible on current session
3. Login from another device/browser (or simulate):
   - Open incognito window
   - Register new user: `jane_doe`
   - Login from there
4. Back on first browser, refresh dashboard
5. Verify second session appears in Active Sessions list
6. Click "🔒 Revoke" on second session
7. Check second browser - should be logged out

### Expected Results
✅ ✅ ✅
- All session details correctly displayed
- Multiple devices tracked separately
- Session revocation works
- User logged out after revocation

---

## TEST 4: Login History

### Objective
Verify login history tracking with device and location info.

### Steps
1. On dashboard, scroll to "📜 Login History"
2. Should see multiple login entries
3. Click on each entry and verify:
   - Device Info: Browser + OS shown
   - Location: "Local Machine" for localhost
   - IP Address: Shows the login IP
   - Login Time: Shows timestamp
   - Status: "Active" or logout time

### Expected Results
✅ ✅ ✅
- Login history displays all logins
- Device fingerprinting works
- Location detection works (Local/Remote)
- Timestamps are accurate

---

## TEST 5: Suspicious Activity Detection

### Objective  
Test detection of unusual login patterns.

### Steps
1. Login normally (device A, IP 1)
2. **Immediately** logout and re-login from different user agent:
   - Same browser: Open DevTools → Device Emulation
   - Switch to Mobile device
   - Login again as same user
3. Go to dashboard → "🚨 Security Alerts"
4. Should see alert: "New device/location login detected"

### Flags to Check
- Activity Type: `SUSPICIOUS_LOGIN`
- Description: "New device/location login detected"
- Severity: `medium`
- IP Address: Shows the login IP

### Expected Results
✅ ✅ ✅
- Suspicious activity logged
- Alert appears in dashboard
- Severity level is appropriate
- Activity details are accurate

---

## TEST 6: Brute Force Protection

### Objective
Verify account locking after failed attempts.

### Steps
1. Go to `/login.html`
2. Enter Username: `test_bruteforce` (new user)
3. Attempt login 5 times with WRONG password
4. **Attempt 1-4**: See "Invalid credentials" error
5. **Attempt 5**: See **"Account locked. Please try again later."** message
6. Wait or manually check database for `locked_until` field > now
7. Try login after 30 minutes (or modify test time) - should work

### Log Checking in Dashboard
1. Login as admin user
2. Check `/api/suspicious-activities`
3. Should see:
   ```json
   {
     "activity_type": "MULTIPLE_FAILED_LOGINS",
     "description": "Account locked due to failed attempts",
     "severity": "high"
   }
   ```

### Expected Results
✅ ✅ ✅
- Failed attempts tracked
- Account locks after 5 attempts
- Cannot login while locked
- Lock expires after time period

---

## TEST 7: Security Score

### Objective
Verify security scoring algorithm.

### Steps
1. On dashboard, look at "⚡ Security Score" at top
2. Should show:
   - Score number (0-100)
   - Security level: Excellent/Good/Fair/Poor/Critical
   - Color gauge: Green (80+), Yellow (60-80), Red (<60)
3. Trigger suspicious login (Test 5)
4. Refresh dashboard
5. Score should decrease by ~5 points
6. Login from multiple devices
7. Refresh dashboard
8. Score should improve (bonus for multiple devices)

### Debug Info
Score calculation in JavaScript:
```javascript
let score = 100;
score -= suspiciousCount * 5;     // Suspicious logins penalty
if (uniqueDevices > 3) score += 10;  // Multiple devices bonus
if (sessions.length > 5) score -= 10; // Too many sessions penalty
```

### Expected Results
✅ ✅ ✅
- Score calculates correctly
- Changes based on security events
- Color/level updates accordingly
- Gauge visualization works

---

## TEST 8: Logout All Devices

### Objective
Verify ability to logout from all sessions at once.

### Steps
1. Login as user from Browser A
2. Open incognito → Login same user from Browser B
3. On Browser A dashboard, click "🔒 Logout All Devices"
4. Confirm dialog
5. Should be logged out from Browser A
6. Switch to Browser B
7. Browser B should also be logged out

### Expected Results
✅ ✅ ✅
- All active sessions ended
- User logged out from all devices
- Redirected to login page
- Database `active_sessions` marked as expired

---

## TEST 9: Session Timeout

### Objective
Verify automatic logout after inactivity.

### Steps
1. Login successfully
2. Note current time
3. **Wait 10 minutes** (or modify code: `sessionActivityMiddleware(10 * 60 * 1000)` to 1 minute)
4. Make any API call (refresh page, click button)
5. Should receive 401 Unauthorized
6. Should be redirected to login page
7. Message: "Session expired due to inactivity"

### Expected Results
✅ ✅ ✅
- Session expires after inactivity
- User logged out automatically
- Graceful error message
- Cannot use expired session

---

## TEST 10: CSRF Protection

### Objective
Verify CSRF tokens are set in response headers.

### Steps
1. Open browser DevTools (F12)
2. Go to Network tab
3. Make any API request from dashboard
4. Check Response Headers
5. Look for: `X-CSRF-Token: [value]`

### Expected Results
✅ ✅ ✅
- CSRF token present in header
- Token value changes per request
- SecurityHTTP-only prevents token theft

---

## TEST 11: Security Headers

### Objective
Verify helmet.js security headers are set.

### Steps
1. Open DevTools Network tab
2. Make any request
3. Check Response Headers for:
   - ✅ `X-Content-Type-Options: nosniff`
   - ✅ `X-Frame-Options: DENY`
   - ✅ `X-XSS-Protection: 1; mode=block`
   - ✅ `Strict-Transport-Security: max-age=31536000`
   - ✅ `Content-Security-Policy: ...`

### Expected Results
✅ ✅ ✅
- All security headers present
- CSP strict policy enabled
- XSS protection active
- Framebusting enabled

---

## TEST 12: API Rate Limiting

### Objective
Verify rate limiting on auth endpoints.

### Steps
1. Use cURL or Postman to rapid-fire login attempts:
```bash
for i in {1..15}; do
  curl -X POST http://localhost:3000/api/request-otp \
    -H "Content-Type: application/json" \
    -d '{"username":"user","password":"wrong"}'
done
```

2. After 5 requests within 15 minutes:
   - Should receive: 429 Too Many Requests
   - Message: "Too many authentication attempts..."

### Expected Results
✅ ✅ ✅
- Rate limiting active
- 429 status returned
- Request blocked
- Limit resets after window

---

## TEST 13: Password Validation Rules

### Objective
Verify all password strength rules work.

### Test Cases
| Password | Expected Level | Reason |
|----------|----------------|--------|
| `short` | WEAK | Too short |
| `12341234` | WEAK | No letters |
| `abcdefgh` | WEAK | No caps/numbers |
| `Abcdefgh` | MEDIUM | Missing numbers/special |
| `Abcd@1234` | STRONG | All requirements met |
| `password` | WEAK | Common word |
| `Pass@123` | STRONG | Meets all rules |

### Expected Results
✅ ✅ ✅
- All rules evaluated correctly
- Feedback messages clear
- Score calculated accurately
- UI updates in real-time

---

## TEST 14: Database Integrity

### Objective
Verify database schema and data integrity.

### Steps
1. Use SQLite browser or query tool
2. Open: `/backend/database.sqlite`
3. Check tables exist:
   - ✅ `users`
   - ✅ `login_history`
   - ✅ `active_sessions`
   - ✅ `brute_force_attempts`
   - ✅ `suspicious_activities`
4. Verify foreign key relationships
5. Check indexes are created on:
   - `login_history(user_id)`
   - `active_sessions(user_id)`
   - `brute_force_attempts(ip_address)`

### Expected Results
✅ ✅ ✅
- All tables created
- Schema matches documentation
- Indexes exist
- Data types correct

---

## TEST 15: Cross-Browser Testing

### Objective
Verify application works across browsers.

### Test Browsers
- ✅ Chrome
- ✅ Firefox
- ✅ Safari
- ✅ Edge

### Test Cases Per Browser
1. Register & login
2. View security dashboard
3. Session tracking
4. Responsive design (mobile view)
5. Console for errors

### Expected Results
✅ ✅ ✅
- Works consistently across browsers
- No console errors
- Responsive on mobile
- All features functional

---

## TEST 16: Mobile Responsiveness

### Objective
Verify mobile/tablet layout.

### Steps
1. Open dashboard in DevTools
2. Toggle Device Emulation (Ctrl+Shift+M)
3. Test iPhone 12, iPad, Android
4. Verify:
   - Text readable (no tiny fonts)
   - Buttons clickable (adequate size)
   - No horizontal scroll
   - Navigation works
   - Forms fit screen

### Expected Results
✅ ✅ ✅
- Responsive design works
- Mobile-friendly layout
- Touch-friendly buttons
- No layout issues

---

## 🎯 FINAL CHECKLIST

- [ ] All 16 tests passed
- [ ] No console errors
- [ ] Database intact
- [ ] Security headers verified
- [ ] Rate limiting working
- [ ] Session management working
- [ ] UI responsive
- [ ] Performance acceptable
- [ ] No security vulnerabilities

---

## 🚀 PERFORMANCE METRICS

Test these after implementation:

```
Login Time: < 2 seconds
Dashboard Load: < 1 second
API Response: < 200ms
Database Query: < 50ms
Memory Usage: < 100MB
CPU Usage: < 15%
```

---

## 📝 NOTES

- Tests assume non-production database
- Timing tests may vary on slower computers
- Use separate test account per feature
- Clear database between test runs if needed
- Document any failing tests

---

**Last Updated**: April 10, 2024
**Test Status**: ✅ READY FOR QA
