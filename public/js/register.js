document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('registerForm');
  if (!form) return;

  var nameInput = document.getElementById('name');
  var emailInput = document.getElementById('email');
  var roleSelect = document.getElementById('role');
  var adminCodeGroup = document.getElementById('adminCodeGroup');
  var adminCodeInput = document.getElementById('admin_code');
  var passwordInput = document.getElementById('password');
  var confirmPasswordInput = document.getElementById('confirm_password');
  var termsCheckbox = document.getElementById('terms');
  var submitBtn = document.getElementById('submitBtn');

  var alertSummary = document.getElementById('registerAlertSummary');
  var alertMessage = document.getElementById('registerAlertMessage');

  // Password checklist items
  var reqLength = document.getElementById('req-length');
  var reqUpper = document.getElementById('req-uppercase');
  var reqLower = document.getElementById('req-lowercase');
  var reqNumber = document.getElementById('req-number');
  var reqSpecial = document.getElementById('req-special');
  var reqSpaces = document.getElementById('req-spaces');

  // Password visibility toggles
  var toggleButtons = document.querySelectorAll('.password-toggle-btn');
  toggleButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-target');
      var targetInput = document.getElementById(targetId);
      if (!targetInput) return;

      if (targetInput.type === 'password') {
        targetInput.type = 'text';
        btn.textContent = 'Hide';
        btn.setAttribute('aria-label', 'Hide ' + targetId.replace('_', ' '));
      } else {
        targetInput.type = 'password';
        btn.textContent = 'Show';
        btn.setAttribute('aria-label', 'Show ' + targetId.replace('_', ' '));
      }
    });
  });

  // Admin access code visibility toggle based on role
  function updateAdminCodeVisibility() {
    if (!adminCodeGroup) return;
    if (roleSelect && roleSelect.value.toLowerCase() === 'admin') {
      adminCodeGroup.style.display = 'block';
    } else {
      adminCodeGroup.style.display = 'none';
      if (adminCodeInput) {
        clearFieldError(adminCodeInput, 'admin_code-error');
      }
    }
  }

  if (roleSelect) {
    roleSelect.addEventListener('change', function () {
      updateAdminCodeVisibility();
      validateRole();
    });
    updateAdminCodeVisibility();
  }

  // Helper to set field error
  function setFieldError(input, errorId, message) {
    var errorEl = document.getElementById(errorId);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.style.display = 'block';
    }
    input.setAttribute('aria-invalid', 'true');
  }

  // Helper to clear field error
  function clearFieldError(input, errorId) {
    var errorEl = document.getElementById(errorId);
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.style.display = 'none';
    }
    input.setAttribute('aria-invalid', 'false');
  }

  // Update a single checklist item
  function setChecklistItem(element, isMet) {
    if (!element) return;
    var icon = element.querySelector('.checklist-icon');
    var status = element.querySelector('.checklist-status');

    if (isMet) {
      element.classList.add('is-met');
      if (icon) icon.textContent = '\u2713'; // checkmark
      if (status) status.textContent = 'Met';
    } else {
      element.classList.remove('is-met');
      if (icon) icon.textContent = '\u25CB'; // open circle
      if (status) status.textContent = 'Unmet';
    }
  }

  // Live password checklist validation
  function updatePasswordChecklist() {
    var val = passwordInput ? passwordInput.value : '';

    var hasLength = val.length >= 8 && val.length <= 64;
    var hasUpper = /[A-Z]/.test(val);
    var hasLower = /[a-z]/.test(val);
    var hasNumber = /[0-9]/.test(val);
    var hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(val);
    var hasNoSpaces = val.length > 0 && val === val.trim();

    setChecklistItem(reqLength, hasLength);
    setChecklistItem(reqUpper, hasUpper);
    setChecklistItem(reqLower, hasLower);
    setChecklistItem(reqNumber, hasNumber);
    setChecklistItem(reqSpecial, hasSpecial);
    setChecklistItem(reqSpaces, hasNoSpaces);

    return hasLength && hasUpper && hasLower && hasNumber && hasSpecial && hasNoSpaces;
  }

  if (passwordInput) {
    passwordInput.addEventListener('input', function () {
      updatePasswordChecklist();
      validatePassword();
      if (confirmPasswordInput && confirmPasswordInput.value) {
        validateConfirmPassword();
      }
    });
  }

  // Individual field validators
  function validateName() {
    var val = nameInput.value.trim();
    if (!val) {
      setFieldError(nameInput, 'name-error', 'Full name is required.');
      return false;
    }
    if (val.length < 2 || val.length > 60) {
      setFieldError(nameInput, 'name-error', 'Enter between 2 and 60 characters.');
      return false;
    }
    var namePattern = /^[a-zA-Z\s.'-]+$/;
    if (!namePattern.test(val)) {
      setFieldError(nameInput, 'name-error', 'Full name can only contain letters, spaces, dots, apostrophes, and hyphens.');
      return false;
    }
    clearFieldError(nameInput, 'name-error');
    return true;
  }

  function validateEmail() {
    var val = emailInput.value.trim().toLowerCase();
    if (!val) {
      setFieldError(emailInput, 'email-error', 'Email address is required.');
      return false;
    }
    if (val.length > 254) {
      setFieldError(emailInput, 'email-error', 'Email address cannot exceed 254 characters.');
      return false;
    }
    var klePattern = /^[a-z0-9._%+-]+@kletech\.ac\.in$/;
    if (!klePattern.test(val)) {
      setFieldError(emailInput, 'email-error', 'Enter your @kletech.ac.in email address.');
      return false;
    }
    clearFieldError(emailInput, 'email-error');
    return true;
  }

  function validateRole() {
    var val = roleSelect.value.trim().toLowerCase();
    if (!val) {
      setFieldError(roleSelect, 'role-error', 'Please select an account role.');
      return false;
    }
    if (val !== 'student' && val !== 'teacher' && val !== 'admin') {
      setFieldError(roleSelect, 'role-error', 'Select a valid role (Student, Teacher, or Admin).');
      return false;
    }
    clearFieldError(roleSelect, 'role-error');
    return true;
  }

  function validateAdminCode() {
    if (!roleSelect || roleSelect.value.toLowerCase() !== 'admin') {
      return true;
    }
    if (!adminCodeInput) return true;
    var val = adminCodeInput.value.trim();
    if (!val) {
      setFieldError(adminCodeInput, 'admin_code-error', 'Admin access code is required for the Administrator role.');
      return false;
    }
    clearFieldError(adminCodeInput, 'admin_code-error');
    return true;
  }

  function validatePassword() {
    var val = passwordInput.value;
    if (!val) {
      setFieldError(passwordInput, 'password-error', 'Password is required.');
      return false;
    }
    if (val.length < 8) {
      setFieldError(passwordInput, 'password-error', 'Enter at least 8 characters (up to 64).');
      return false;
    }
    if (val.length > 64) {
      setFieldError(passwordInput, 'password-error', 'Password cannot exceed 64 characters.');
      return false;
    }
    if (val !== val.trim()) {
      setFieldError(passwordInput, 'password-error', 'Password must not contain leading or trailing spaces.');
      return false;
    }
    if (!/[A-Z]/.test(val)) {
      setFieldError(passwordInput, 'password-error', 'Include at least one uppercase letter.');
      return false;
    }
    if (!/[a-z]/.test(val)) {
      setFieldError(passwordInput, 'password-error', 'Include at least one lowercase letter.');
      return false;
    }
    if (!/[0-9]/.test(val)) {
      setFieldError(passwordInput, 'password-error', 'Include at least one number.');
      return false;
    }
    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(val)) {
      setFieldError(passwordInput, 'password-error', 'Include at least one special character.');
      return false;
    }
    clearFieldError(passwordInput, 'password-error');
    return true;
  }

  function validateConfirmPassword() {
    var pass = passwordInput.value;
    var confirm = confirmPasswordInput.value;
    if (!confirm) {
      setFieldError(confirmPasswordInput, 'confirm_password-error', 'Please confirm your password.');
      return false;
    }
    if (pass !== confirm) {
      setFieldError(confirmPasswordInput, 'confirm_password-error', 'Passwords do not match.');
      return false;
    }
    clearFieldError(confirmPasswordInput, 'confirm_password-error');
    return true;
  }

  function validateTerms() {
    if (!termsCheckbox.checked) {
      setFieldError(termsCheckbox, 'terms-error', 'You must agree to the Terms and Privacy Policy.');
      return false;
    }
    clearFieldError(termsCheckbox, 'terms-error');
    return true;
  }

  // Attach blur event listeners
  nameInput.addEventListener('blur', validateName);
  emailInput.addEventListener('blur', validateEmail);
  roleSelect.addEventListener('blur', validateRole);
  if (adminCodeInput) {
    adminCodeInput.addEventListener('blur', validateAdminCode);
  }
  passwordInput.addEventListener('blur', validatePassword);
  confirmPasswordInput.addEventListener('blur', validateConfirmPassword);
  termsCheckbox.addEventListener('change', validateTerms);

  // Form submission handler
  form.addEventListener('submit', function (e) {
    var isNameValid = validateName();
    var isEmailValid = validateEmail();
    var isRoleValid = validateRole();
    var isAdminCodeValid = validateAdminCode();
    var isPasswordValid = validatePassword();
    var isConfirmValid = validateConfirmPassword();
    var isTermsValid = validateTerms();

    var isValid = isNameValid && isEmailValid && isRoleValid && isAdminCodeValid && isPasswordValid && isConfirmValid && isTermsValid;

    if (!isValid) {
      e.preventDefault();

      // Show top alert banner
      if (alertSummary && alertMessage) {
        alertMessage.textContent = 'Please correct the highlighted errors before creating your account.';
        alertSummary.style.display = 'flex';
      }

      // Move focus to first invalid element
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) {
        firstInvalid.focus();
      }
      return false;
    }

    // Form is valid: set loading state
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      submitBtn.textContent = 'Creating account...';
    }

    return true;
  });
});