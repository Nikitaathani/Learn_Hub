document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('loginForm');
  if (!form) return;

  var emailInput = document.getElementById('email');
  var passwordInput = document.getElementById('password');
  var submitBtn = document.getElementById('loginSubmitBtn');
  var alertSummary = document.getElementById('loginAlertSummary');
  var alertMessage = document.getElementById('loginAlertMessage');

  // Password visibility toggle
  var toggleBtn = form.querySelector('.password-toggle-btn');
  if (toggleBtn && passwordInput) {
    toggleBtn.addEventListener('click', function () {
      if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.textContent = 'Hide';
        toggleBtn.setAttribute('aria-label', 'Hide password');
      } else {
        passwordInput.type = 'password';
        toggleBtn.textContent = 'Show';
        toggleBtn.setAttribute('aria-label', 'Show password');
      }
    });
  }

  function setFieldError(input, errorId, message) {
    var errorEl = document.getElementById(errorId);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.style.display = 'block';
    }
    input.setAttribute('aria-invalid', 'true');
  }

  function clearFieldError(input, errorId) {
    var errorEl = document.getElementById(errorId);
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.style.display = 'none';
    }
    input.setAttribute('aria-invalid', 'false');
  }

  function validateEmail() {
    var val = emailInput.value.trim().toLowerCase();
    if (!val) {
      setFieldError(emailInput, 'email-error', 'Email address is required.');
      return false;
    }
    var klePattern = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;
    var isSeededAdmin = (val === 'admin@learnhub.edu');
    if (!isSeededAdmin && !klePattern.test(val)) {
      setFieldError(emailInput, 'email-error', 'This site is only for @kletech.ac.in email addresses.');
      return false;
    }
    clearFieldError(emailInput, 'email-error');
    return true;
  }

  function validatePassword() {
    var val = passwordInput.value;
    if (!val) {
      setFieldError(passwordInput, 'password-error', 'Password is required.');
      return false;
    }
    clearFieldError(passwordInput, 'password-error');
    return true;
  }

  emailInput.addEventListener('blur', validateEmail);
  passwordInput.addEventListener('blur', validatePassword);

  form.addEventListener('submit', function (e) {
    var isEmailValid = validateEmail();
    var isPasswordValid = validatePassword();

    if (!isEmailValid || !isPasswordValid) {
      e.preventDefault();

      if (alertSummary && alertMessage) {
        alertMessage.textContent = 'Please enter your email and password.';
        alertSummary.style.display = 'flex';
      }

      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) {
        firstInvalid.focus();
      }
      return false;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      submitBtn.textContent = 'Signing in...';
    }

    return true;
  });
});