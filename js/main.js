(function () {
  'use strict';

  var SESSION_KEY = 'flip7_auth_session';
  var USERS_KEY = 'flip7_registered_users';
  var LOGIN_DELAY_MS = 400;
  var REDIRECT_DELAY_MS = 850;

  var DEMO_ACCOUNTS = [
    {
      username: 'test',
      password: 'test123',
      displayName: 'Test Player'
    }
  ];

  var CONFETTI_COLORS = [
    '#2BA8A2',
    '#FFD23F',
    '#EF6C4A',
    '#5DADE2',
    '#3CC4BD',
    '#FFE47A'
  ];

  /* ========================================================================
     Session Persistence Helpers (localStorage / sessionStorage)
     ======================================================================== */

  function readStorage(storage) {
    try {
      var raw = storage.getItem(SESSION_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.username !== 'string' || !parsed.username.trim()) {
        storage.removeItem(SESSION_KEY);
        return null;
      }
      return parsed;
    } catch (_err) {
      try {
        storage.removeItem(SESSION_KEY);
      } catch (_ignore) {
        // Storage unavailable
      }
      return null;
    }
  }

  function getSession() {
    var remembered = readStorage(window.localStorage);
    if (remembered) {
      return { data: remembered, storageType: 'localStorage' };
    }
    var temporary = readStorage(window.sessionStorage);
    if (temporary) {
      return { data: temporary, storageType: 'sessionStorage' };
    }
    return null;
  }

  function saveSession(account, rememberMe) {
    clearSession();
    var payload = {
      username: account.username,
      displayName: account.displayName,
      rememberMe: Boolean(rememberMe),
      loggedInAt: new Date().toISOString()
    };
    var targetStorage = rememberMe ? window.localStorage : window.sessionStorage;
    try {
      targetStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Fallback gracefully if storage quota is blocked
    }
    return payload;
  }

  function clearSession() {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch (_err) {
      // Ignore storage errors
    }
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch (_err) {
      // Ignore storage errors
    }
  }

  /* ========================================================================
     Validation Helpers
     ======================================================================== */

  function validateUsername(value) {
    var trimmed = value.trim();
    if (!trimmed) {
      return 'Username is required.';
    }
    if (trimmed.length < 3) {
      return 'Username must be at least 3 characters.';
    }
    if (trimmed.length > 24) {
      return 'Username must be 24 characters or fewer.';
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(trimmed)) {
      return 'Use only letters, numbers, dots, underscores, or hyphens.';
    }
    return '';
  }

  function validatePassword(value) {
    if (!value) {
      return 'Password is required.';
    }
    if (value.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    return '';
  }

  function getRegisteredUsers() {
    try {
      var raw = window.localStorage.getItem(USERS_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function authenticate(username, password) {
    var normalized = username.trim().toLowerCase();
    var allAccounts = DEMO_ACCOUNTS.concat(getRegisteredUsers());
    for (var i = 0; i < allAccounts.length; i += 1) {
      var account = allAccounts[i];
      if (
        account &&
        typeof account.username === 'string' &&
        account.username.toLowerCase() === normalized &&
        account.password === password
      ) {
        return account;
      }
    }
    return null;
  }

  /* ========================================================================
     Celebration Confetti (10 Pieces, 3.2s-4.5s)
     ======================================================================== */

  function spawnConfetti(container, count) {
    if (!container) return;
    container.innerHTML = '';
    var total = count || 10;

    for (var i = 0; i < total; i += 1) {
      var piece = document.createElement('span');
      piece.className = 'confetti-piece';

      var size = 8 + Math.round(Math.random() * 8);
      var isCircle = i % 3 === 0;
      var leftPct = 8 + Math.random() * 84;
      var duration = (3.2 + Math.random() * 1.3).toFixed(2) + 's';
      var delay = (Math.random() * 0.25).toFixed(2) + 's';
      var driftX = Math.round((Math.random() - 0.5) * 140) + 'px';
      var spinDeg = (360 + Math.round(Math.random() * 540)) + 'deg';

      piece.style.width = size + 'px';
      piece.style.height = isCircle ? size + 'px' : Math.round(size * 1.45) + 'px';
      piece.style.borderRadius = isCircle ? '50%' : '3px';
      piece.style.backgroundColor = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.left = leftPct.toFixed(1) + '%';
      piece.style.animationDelay = delay;
      piece.style.setProperty('--fall-duration', duration);
      piece.style.setProperty('--drift-x', driftX);
      piece.style.setProperty('--spin-deg', spinDeg);

      container.appendChild(piece);
    }
  }

  /* ========================================================================
     Login Page Controller (html/login.html)
     ======================================================================== */

  function openHomeViaAnchor(anchorEl) {
    if (anchorEl && typeof anchorEl.click === 'function') {
      anchorEl.click();
      return;
    }
    var fallbackLink = document.createElement('a');
    fallbackLink.href = './home.html';
    document.body.appendChild(fallbackLink);
    fallbackLink.click();
  }

  function initLoginPage() {
    var homeRedirectLink = document.getElementById('homeRedirectLink');
    if (getSession()) {
      openHomeViaAnchor(homeRedirectLink);
      return;
    }

    var loginCard = document.getElementById('loginCard');
    var form = document.getElementById('loginForm');
    var usernameField = document.getElementById('usernameField');
    var passwordField = document.getElementById('passwordField');
    var usernameInput = document.getElementById('username');
    var passwordInput = document.getElementById('password');
    var usernameError = document.getElementById('usernameError');
    var passwordError = document.getElementById('passwordError');
    var togglePasswordBtn = document.getElementById('togglePassword');
    var eyeIconShow = document.getElementById('eyeIconShow');
    var eyeIconHide = document.getElementById('eyeIconHide');
    var rememberMeCheckbox = document.getElementById('rememberMe');
    var sessionHint = document.getElementById('sessionHint');
    var submitBtn = document.getElementById('submitBtn');
    var submitSpinner = document.getElementById('submitSpinner');
    var submitBtnText = document.getElementById('submitBtnText');
    var formAlert = document.getElementById('formAlert');
    var formAlertIcon = document.getElementById('formAlertIcon');
    var formAlertMessage = document.getElementById('formAlertMessage');
    var fillDemoBtn = document.getElementById('fillDemoBtn');
    var confettiLayer = document.getElementById('confettiLayer');

    if (!form || !usernameInput || !passwordInput) return;

    var touched = { username: false, password: false };
    var isSubmitting = false;
    var demoFeedbackTimer = null;

    function setCardState(state, triggerShake) {
      loginCard.classList.remove('game-card--error', 'game-card--shake', 'game-card--success');
      if (state === 'error') {
        loginCard.classList.add('game-card--error');
        if (triggerShake) {
          // Force reflow so consecutive error submissions re-trigger the shake animation
          void loginCard.offsetWidth;
          loginCard.classList.add('game-card--shake');
        }
      } else if (state === 'success') {
        loginCard.classList.add('game-card--success');
      }
    }

    function showAlert(type, message) {
      formAlert.classList.remove('form-alert--error', 'form-alert--success');
      if (type === 'error') {
        formAlert.classList.add('form-alert--error');
        formAlertIcon.textContent = '💥';
      } else {
        formAlert.classList.add('form-alert--success');
        formAlertIcon.textContent = '🎉';
      }
      formAlertMessage.textContent = message;
      formAlert.hidden = false;
    }

    function hideAlert() {
      formAlert.hidden = true;
      formAlertMessage.textContent = '';
      formAlert.classList.remove('form-alert--error', 'form-alert--success');
    }

    function renderFieldState(fieldEl, inputEl, errorEl, message, isTouched) {
      fieldEl.classList.remove('form-field--invalid', 'form-field--valid');
      if (!isTouched) {
        errorEl.textContent = '';
        errorEl.classList.remove('field-error--visible');
        inputEl.setAttribute('aria-invalid', 'false');
        return true;
      }
      if (message) {
        fieldEl.classList.add('form-field--invalid');
        errorEl.textContent = message;
        errorEl.classList.add('field-error--visible');
        inputEl.setAttribute('aria-invalid', 'true');
        return false;
      }
      fieldEl.classList.add('form-field--valid');
      errorEl.textContent = '';
      errorEl.classList.remove('field-error--visible');
      inputEl.setAttribute('aria-invalid', 'false');
      return true;
    }

    function checkUsername() {
      var err = validateUsername(usernameInput.value);
      return renderFieldState(usernameField, usernameInput, usernameError, err, touched.username);
    }

    function checkPassword() {
      var err = validatePassword(passwordInput.value);
      return renderFieldState(passwordField, passwordInput, passwordError, err, touched.password);
    }

    function setLoading(loading) {
      isSubmitting = loading;
      submitBtn.disabled = loading;
      fillDemoBtn.disabled = loading;
      submitSpinner.hidden = !loading;
      submitBtnText.textContent = loading ? 'Signing in...' : 'Sign In to Flip7';
    }

    // Real-time inline validation
    usernameInput.addEventListener('blur', function () {
      touched.username = true;
      checkUsername();
    });

    usernameInput.addEventListener('input', function () {
      if (!formAlert.hidden && formAlert.classList.contains('form-alert--error')) {
        hideAlert();
        setCardState('default', false);
      }
      if (touched.username) {
        var valid = checkUsername();
        if (valid && !passwordField.classList.contains('form-field--invalid')) {
          setCardState('default', false);
        }
      }
    });

    passwordInput.addEventListener('blur', function () {
      touched.password = true;
      checkPassword();
    });

    passwordInput.addEventListener('input', function () {
      if (!formAlert.hidden && formAlert.classList.contains('form-alert--error')) {
        hideAlert();
        setCardState('default', false);
      }
      if (touched.password) {
        var valid = checkPassword();
        if (valid && !usernameField.classList.contains('form-field--invalid')) {
          setCardState('default', false);
        }
      }
    });

    // Show / Hide Password Toggle
    togglePasswordBtn.addEventListener('click', function () {
      var isCurrentlyPassword = passwordInput.type === 'password';
      passwordInput.type = isCurrentlyPassword ? 'text' : 'password';
      togglePasswordBtn.setAttribute('aria-pressed', String(isCurrentlyPassword));
      togglePasswordBtn.setAttribute(
        'aria-label',
        isCurrentlyPassword ? 'Hide password' : 'Show password'
      );
      eyeIconShow.hidden = isCurrentlyPassword;
      eyeIconHide.hidden = !isCurrentlyPassword;
    });

    // Remember Me Hint Update
    rememberMeCheckbox.addEventListener('change', function () {
      sessionHint.textContent = rememberMeCheckbox.checked
        ? 'Stays signed in'
        : 'Session only';
    });

    // Demo Credentials Quick-Fill
    fillDemoBtn.addEventListener('click', function () {
      if (isSubmitting) return;
      var demo = DEMO_ACCOUNTS[0];
      usernameInput.value = demo.username;
      passwordInput.value = demo.password;
      touched.username = true;
      touched.password = true;
      checkUsername();
      checkPassword();
      hideAlert();
      setCardState('default', false);

      fillDemoBtn.textContent = 'Filled! ✓';
      if (demoFeedbackTimer) {
        window.clearTimeout(demoFeedbackTimer);
      }
      demoFeedbackTimer = window.setTimeout(function () {
        fillDemoBtn.textContent = 'Fill Demo';
      }, 900);

      submitBtn.focus();
    });

    // Form Submit Handler
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (isSubmitting) return;

      touched.username = true;
      touched.password = true;
      var isUserValid = checkUsername();
      var isPassValid = checkPassword();

      if (!isUserValid || !isPassValid) {
        hideAlert();
        setCardState('error', true);
        if (!isUserValid) {
          usernameInput.focus();
        } else {
          passwordInput.focus();
        }
        return;
      }

      hideAlert();
      setCardState('default', false);
      setLoading(true);

      var enteredUsername = usernameInput.value;
      var enteredPassword = passwordInput.value;
      var rememberMe = rememberMeCheckbox.checked;

      window.setTimeout(function () {
        var matchedAccount = authenticate(enteredUsername, enteredPassword);

        if (!matchedAccount) {
          setLoading(false);
          setCardState('error', true);
          showAlert(
            'error',
            'BOOM! Invalid username or password. Try test / test123.'
          );
          passwordInput.focus();
          passwordInput.select();
          return;
        }

        saveSession(matchedAccount, rememberMe);
        submitSpinner.hidden = true;
        submitBtnText.textContent = 'Welcome, ' + matchedAccount.displayName + '!';
        if (homeRedirectLink) {
          homeRedirectLink.hidden = false;
        }
        setCardState('success', false);
        showAlert(
          'success',
          'Flip7! Welcome back, ' + matchedAccount.displayName + '. Opening home...'
        );
        spawnConfetti(confettiLayer, 10);

        window.setTimeout(function () {
          openHomeViaAnchor(homeRedirectLink);
        }, REDIRECT_DELAY_MS);
      }, LOGIN_DELAY_MS);
    });
  }

  /* ========================================================================
     Home / Lobby Page Controller (index.html)
     ======================================================================== */

  function formatSignInTime(isoString) {
    try {
      var date = new Date(isoString);
      if (isNaN(date.getTime())) return 'Just now';
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (_err) {
      return 'Just now';
    }
  }

  function initHomePage() {
    var authView = document.getElementById('authenticatedView');
    var guestView = document.getElementById('guestView');
    if (!authView || !guestView) return;

    var session = getSession();

    if (!session) {
      authView.hidden = true;
      guestView.hidden = false;
      return;
    }

    var data = session.data;
    var displayName = data.displayName || data.username;

    var avatarEl = document.getElementById('playerAvatar');
    var displayNameEl = document.getElementById('playerDisplayName');
    var usernameEl = document.getElementById('playerUsername');
    var sessionBadgeEl = document.getElementById('sessionBadge');
    var loggedInAtEl = document.getElementById('loggedInAt');
    var storageModeEl = document.getElementById('storageMode');
    var logoutBtn = document.getElementById('logoutBtn');

    if (avatarEl) {
      avatarEl.textContent = displayName.charAt(0).toUpperCase();
    }
    if (displayNameEl) {
      displayNameEl.textContent = displayName;
    }
    if (usernameEl) {
      usernameEl.textContent = '@' + data.username;
    }
    if (sessionBadgeEl) {
      sessionBadgeEl.classList.remove('status-pill--remembered', 'status-pill--session');
      if (data.rememberMe) {
        sessionBadgeEl.textContent = 'Remembered on this device';
        sessionBadgeEl.classList.add('status-pill--remembered');
      } else {
        sessionBadgeEl.textContent = 'Temporary session';
        sessionBadgeEl.classList.add('status-pill--session');
      }
    }
    if (loggedInAtEl) {
      loggedInAtEl.textContent = formatSignInTime(data.loggedInAt);
    }
    if (storageModeEl) {
      storageModeEl.textContent = session.storageType;
    }

    guestView.hidden = true;
    authView.hidden = false;

    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        clearSession();
        var loginUrl = (document.body && document.body.dataset.loginUrl) || './login.html';
        window.location.href = loginUrl;
      });
    }
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */

  document.addEventListener('DOMContentLoaded', function () {
    var page = document.body ? document.body.dataset.page : '';
    if (page === 'login') {
      initLoginPage();
    } else if (page === 'home') {
      initHomePage();
    }
  });
})();
