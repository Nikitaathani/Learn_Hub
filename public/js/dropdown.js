document.addEventListener('DOMContentLoaded', function () {
  // Desktop and Mobile Dropdown Navigation Controller
  var dropdowns = document.querySelectorAll('.nav-dropdown');

  function closeAllDropdowns() {
    dropdowns.forEach(function (dd) {
      var btn = dd.querySelector('.nav-dropdown-btn');
      var panel = dd.querySelector('.nav-dropdown-panel');
      if (btn && panel) {
        btn.setAttribute('aria-expanded', 'false');
        panel.classList.remove('is-open');
      }
    });
  }

  dropdowns.forEach(function (dd) {
    var btn = dd.querySelector('.nav-dropdown-btn');
    var panel = dd.querySelector('.nav-dropdown-panel');

    if (btn && panel) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var isExpanded = btn.getAttribute('aria-expanded') === 'true';

        // Close any other open dropdowns first
        closeAllDropdowns();

        if (!isExpanded) {
          btn.setAttribute('aria-expanded', 'true');
          panel.classList.add('is-open');
        }
      });
    }
  });

  // Close when clicking outside of any dropdown
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-dropdown')) {
      closeAllDropdowns();
    }
  });

  // Close on Escape key press and return focus to active toggle
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var openBtn = document.querySelector('.nav-dropdown-btn[aria-expanded="true"]');
      if (openBtn) {
        closeAllDropdowns();
        openBtn.focus();
      }
    }
  });

  // User profile dropdown toggle
  var userMenuToggle = document.getElementById('userMenuToggle');
  var userMenuPanel = document.getElementById('userMenuPanel');
  if (userMenuToggle && userMenuPanel) {
    userMenuToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var isExpanded = userMenuToggle.getAttribute('aria-expanded') === 'true';
      closeAllDropdowns();
      userMenuToggle.setAttribute('aria-expanded', String(!isExpanded));
      userMenuPanel.classList.toggle('is-open');
    });

    document.addEventListener('click', function (e) {
      if (!e.target.closest('#userMenuWrapper')) {
        userMenuToggle.setAttribute('aria-expanded', 'false');
        userMenuPanel.classList.remove('is-open');
      }
    });
  }

  // Mobile navigation slide-down panel toggle
  var mobileNavToggle = document.getElementById('mobileNavToggle');
  var primaryNavMenu = document.getElementById('primaryNavMenu');
  if (mobileNavToggle && primaryNavMenu) {
    mobileNavToggle.addEventListener('click', function () {
      var isExpanded = mobileNavToggle.getAttribute('aria-expanded') === 'true';
      mobileNavToggle.setAttribute('aria-expanded', String(!isExpanded));
      primaryNavMenu.classList.toggle('is-open');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && primaryNavMenu.classList.contains('is-open')) {
        primaryNavMenu.classList.remove('is-open');
        mobileNavToggle.setAttribute('aria-expanded', 'false');
        mobileNavToggle.focus();
      }
    });
  }
});
