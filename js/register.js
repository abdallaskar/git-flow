(function () {
  'use strict';

  var SESSION_KEY = 'flip7_auth_session';
  var USERS_KEY = 'flip7_registered_users';
  var RESERVED_USERNAMES = ['test'];
  var REGISTER_DELAY_MS = 400;
  var REDIRECT_DELAY_MS = 850;

  var CONFETTI_COLORS = [
    '#2BA8A2',
    '#FFD23F',
    '#EF6C4A',
    '#5DADE2',
    '#3CC4BD',
    '#FFE47A'
  ];

  /* ========================================================================
     Storage Helpers
     ======================================================================== */

  function readRegisteredUsers() {
    try {
      var raw = window.localStorage.getItem(USERS_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveRegisteredUser(user) {
    var users = readRegisteredUsers();
    users.push(user);
    try {
      window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (_err) {
      // Storage unavailable
    }
  }

  function isUsernameTaken(username) {
    var normalized = username.trim().toLowerCase();
    if (RESERVED_USERNAMES.indexOf(normalized) !== -1) {
      return true;
    }
    var users = readRegisteredUsers();
    for (var i = 0; i < users.length; i += 1) {
      if (
        users[i] &&
        typeof users[i].username === 'string' &&
        users[i].username.toLowerCase() === normalized
      ) {
        return true;
      }
    }
    return false;
  }

  function hasActiveSession() {
    try {
      var raw =
        window.localStorage.getItem(SESSION_KEY) ||
        window.sessionStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      return Boolean(parsed && typeof parsed.username === 'string' && parsed.username.trim());
    } catch (_err) {
      return false;
    }
  }

  function startSession(account) {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch (_err) {
      // Ignore
    }
    var payload = {
      username: account.username,
      displayName: account.displayName,
      rememberMe: false,
      loggedInAt: new Date().toISOString()
    };
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore
    }
    return payload;
  }

  /* ========================================================================
     Validation Helpers
     ======================================================================== */

  function validateDisplayName(value) {
    var trimmed = value.trim();
    if (!trimmed) {
      return 'Display name is required.';
    }
    if (trimmed.length < 2) {
      return 'Display name must be at least 2 characters.';
    }
    if (trimmed.length > 32) {
      return 'Display name must be 32 characters or fewer.';
    }
    return '';
  }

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
    if (isUsernameTaken(trimmed)) {
      return 'That username is already taken. Try another one.';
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

  function validateConfirmPassword(passwordValue, confirmValue) {
    if (!confirmValue) {
      return 'Please confirm your password.';
    }
    if (confirmValue !== passwordValue) {
      return 'Passwords do not match.';
    }
    return '';
  }

  function evaluateStrength(password) {
    if (!password) return null;
    var score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^a-zA-Z0-9]/.test(password)) score += 1;

    if (password.length < 6 || score <= 2) {
      return { level: 'weak', label: 'Weak' };
    }
    if (score === 3) {
      return { level: 'fair', label: 'Fair' };
    }
    return { level: 'strong', label: 'Strong' };
  }

  /* ========================================================================
     Celebration Confetti & Anchor Navigation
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

  function wirePasswordToggle(buttonEl, inputEl, showIcon, hideIcon, labelNoun) {
    if (!buttonEl || !inputEl) return;
    buttonEl.addEventListener('click', function () {
      var isPassword = inputEl.type === 'password';
      inputEl.type = isPassword ? 'text' : 'password';
      buttonEl.setAttribute('aria-pressed', String(isPassword));
      buttonEl.setAttribute('aria-label', (isPassword ? 'Hide ' : 'Show ') + labelNoun);
      if (showIcon) showIcon.hidden = isPassword;
      if (hideIcon) hideIcon.hidden = !isPassword;
    });
  }

  /* ========================================================================
     Register Page Controller (html/register.html)
     ======================================================================== */

  function initRegisterPage() {
    var homeRedirectLink = document.getElementById('homeRedirectLink');
    if (hasActiveSession()) {
      openHomeViaAnchor(homeRedirectLink);
      return;
    }

    var registerCard = document.getElementById('registerCard');
    var form = document.getElementById('registerForm');
    var displayNameField = document.getElementById('displayNameField');
    var usernameField = document.getElementById('usernameField');
    var passwordField = document.getElementById('passwordField');
    var confirmPasswordField = document.getElementById('confirmPasswordField');

    var displayNameInput = document.getElementById('displayName');
    var usernameInput = document.getElementById('username');
    var passwordInput = document.getElementById('password');
    var confirmPasswordInput = document.getElementById('confirmPassword');

    var displayNameError = document.getElementById('displayNameError');
    var usernameError = document.getElementById('usernameError');
    var passwordError = document.getElementById('passwordError');
    var confirmPasswordError = document.getElementById('confirmPasswordError');

    var strengthMeter = document.getElementById('strengthMeter');
    var strengthFill = document.getElementById('strengthFill');
    var strengthLabel = document.getElementById('strengthLabel');

    var submitBtn = document.getElementById('submitBtn');
    var submitSpinner = document.getElementById('submitSpinner');
    var submitBtnText = document.getElementById('submitBtnText');
    var formAlert = document.getElementById('formAlert');
    var formAlertIcon = document.getElementById('formAlertIcon');
    var formAlertMessage = document.getElementById('formAlertMessage');
    var confettiLayer = document.getElementById('confettiLayer');

    if (!form || !displayNameInput || !usernameInput || !passwordInput || !confirmPasswordInput) {
      return;
    }

    var touched = {
      displayName: false,
      username: false,
      password: false,
      confirmPassword: false
    };
    var isSubmitting = false;

    function setCardState(state, triggerShake) {
      registerCard.classList.remove('game-card--error', 'game-card--shake', 'game-card--success');
      if (state === 'error') {
        registerCard.classList.add('game-card--error');
        if (triggerShake) {
          void registerCard.offsetWidth;
          registerCard.classList.add('game-card--shake');
        }
      } else if (state === 'success') {
        registerCard.classList.add('game-card--success');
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

    function checkDisplayName() {
      return renderFieldState(
        displayNameField,
        displayNameInput,
        displayNameError,
        validateDisplayName(displayNameInput.value),
        touched.displayName
      );
    }

    function checkUsername() {
      return renderFieldState(
        usernameField,
        usernameInput,
        usernameError,
        validateUsername(usernameInput.value),
        touched.username
      );
    }

    function checkPassword() {
      return renderFieldState(
        passwordField,
        passwordInput,
        passwordError,
        validatePassword(passwordInput.value),
        touched.password
      );
    }

    function checkConfirmPassword() {
      return renderFieldState(
        confirmPasswordField,
        confirmPasswordInput,
        confirmPasswordError,
        validateConfirmPassword(passwordInput.value, confirmPasswordInput.value),
        touched.confirmPassword
      );
    }

    function updateStrengthMeter() {
      if (!strengthMeter || !strengthFill || !strengthLabel) return;
      var result = evaluateStrength(passwordInput.value);
      strengthFill.classList.remove('strength-fill--weak', 'strength-fill--fair', 'strength-fill--strong');
      strengthLabel.classList.remove('strength-label--weak', 'strength-label--fair', 'strength-label--strong');

      if (!result) {
        strengthMeter.hidden = true;
        return;
      }

      strengthMeter.hidden = false;
      strengthFill.classList.add('strength-fill--' + result.level);
      strengthLabel.classList.add('strength-label--' + result.level);
      strengthLabel.textContent = result.label;
    }

    function clearErrorCardIfClean() {
      var hasInvalid =
        displayNameField.classList.contains('form-field--invalid') ||
        usernameField.classList.contains('form-field--invalid') ||
        passwordField.classList.contains('form-field--invalid') ||
        confirmPasswordField.classList.contains('form-field--invalid');
      if (!hasInvalid) {
        setCardState('default', false);
      }
    }

    function setLoading(loading) {
      isSubmitting = loading;
      submitBtn.disabled = loading;
      submitSpinner.hidden = !loading;
      submitBtnText.textContent = loading ? 'Creating account...' : 'Create Flip7 Account';
    }

    // Wire password visibility toggles
    wirePasswordToggle(
      document.getElementById('togglePassword'),
      passwordInput,
      document.getElementById('eyeIconShow'),
      document.getElementById('eyeIconHide'),
      'password'
    );
    wirePasswordToggle(
      document.getElementById('toggleConfirmPassword'),
      confirmPasswordInput,
      document.getElementById('confirmEyeShow'),
      document.getElementById('confirmEyeHide'),
      'confirm password'
    );

    // Real-time inline validation
    displayNameInput.addEventListener('blur', function () {
      touched.displayName = true;
      checkDisplayName();
    });
    displayNameInput.addEventListener('input', function () {
      hideAlert();
      if (touched.displayName) {
        checkDisplayName();
        clearErrorCardIfClean();
      }
    });

    usernameInput.addEventListener('blur', function () {
      touched.username = true;
      checkUsername();
    });
    usernameInput.addEventListener('input', function () {
      hideAlert();
      if (touched.username) {
        checkUsername();
        clearErrorCardIfClean();
      }
    });

    passwordInput.addEventListener('blur', function () {
      touched.password = true;
      checkPassword();
    });
    passwordInput.addEventListener('input', function () {
      hideAlert();
      updateStrengthMeter();
      if (touched.password) {
        checkPassword();
      }
      if (touched.confirmPassword) {
        checkConfirmPassword();
      }
      clearErrorCardIfClean();
    });

    confirmPasswordInput.addEventListener('blur', function () {
      touched.confirmPassword = true;
      checkConfirmPassword();
    });
    confirmPasswordInput.addEventListener('input', function () {
      hideAlert();
      if (touched.confirmPassword) {
        checkConfirmPassword();
        clearErrorCardIfClean();
      }
    });

    // Submit handler
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (isSubmitting) return;

      touched.displayName = true;
      touched.username = true;
      touched.password = true;
      touched.confirmPassword = true;

      var isDisplayValid = checkDisplayName();
      var isUserValid = checkUsername();
      var isPassValid = checkPassword();
      var isConfirmValid = checkConfirmPassword();

      if (!isDisplayValid || !isUserValid || !isPassValid || !isConfirmValid) {
        hideAlert();
        setCardState('error', true);
        if (!isDisplayValid) {
          displayNameInput.focus();
        } else if (!isUserValid) {
          usernameInput.focus();
        } else if (!isPassValid) {
          passwordInput.focus();
        } else {
          confirmPasswordInput.focus();
        }
        return;
      }

      hideAlert();
      setCardState('default', false);
      setLoading(true);

      var newAccount = {
        displayName: displayNameInput.value.trim(),
        username: usernameInput.value.trim(),
        password: passwordInput.value,
        createdAt: new Date().toISOString()
      };

      window.setTimeout(function () {
        if (isUsernameTaken(newAccount.username)) {
          setLoading(false);
          checkUsername();
          setCardState('error', true);
          showAlert('error', 'BOOM! That username was just claimed. Please pick another.');
          usernameInput.focus();
          return;
        }

        saveRegisteredUser(newAccount);
        startSession(newAccount);

        submitSpinner.hidden = true;
        submitBtnText.textContent = 'Welcome, ' + newAccount.displayName + '!';
        if (homeRedirectLink) {
          homeRedirectLink.hidden = false;
        }
        setCardState('success', false);
        showAlert(
          'success',
          'Flip7! Account created for ' + newAccount.displayName + '. Opening home...'
        );
        spawnConfetti(confettiLayer, 10);

        window.setTimeout(function () {
          openHomeViaAnchor(homeRedirectLink);
        }, REDIRECT_DELAY_MS);
      }, REGISTER_DELAY_MS);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (document.body && document.body.dataset.page === 'register') {
      initRegisterPage();
    }
  });
})();
