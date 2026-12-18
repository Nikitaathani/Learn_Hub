document.addEventListener('DOMContentLoaded', function () {
  // 1. Password visibility toggle
  var passwordToggles = document.querySelectorAll('[data-toggle="password"]');
  passwordToggles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-target');
      var input = document.getElementById(targetId);
      if (input) {
        if (input.type === 'password') {
          input.type = 'text';
          btn.textContent = 'Hide';
          btn.setAttribute('aria-label', 'Hide password');
        } else {
          input.type = 'password';
          btn.textContent = 'Show';
          btn.setAttribute('aria-label', 'Show password');
        }
      }
    });
  });

  // 2. Button loading states on form submission
  var forms = document.querySelectorAll('form[data-loading-state="true"]');
  forms.forEach(function (form) {
    form.addEventListener('submit', function () {
      var submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn && !submitBtn.disabled) {
        submitBtn.disabled = true;
        var originalText = submitBtn.textContent;
        submitBtn.setAttribute('data-original-text', originalText);
        submitBtn.textContent = 'Processing...';
      }
    });
  });

  // 3. Dismissible flash alert banners
  var alertCloses = document.querySelectorAll('.alert-close');
  alertCloses.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var alertBox = btn.closest('.alert');
      if (alertBox) {
        alertBox.remove();
      }
    });
  });

  // 4. Confirm deletion forms without inline scripts
  var confirmForms = document.querySelectorAll('form[data-confirm]');
  confirmForms.forEach(function (form) {
    form.addEventListener('submit', function (e) {
      var msg = form.getAttribute('data-confirm') || 'Are you sure you want to proceed?';
      if (!window.confirm(msg)) {
        e.preventDefault();
        return false;
      }
    });
  });
});
