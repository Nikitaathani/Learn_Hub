document.addEventListener('DOMContentLoaded', function () {
  // Client-side filtering for Tab 2: All Content (Status filter)
  var statusFilter = document.getElementById('statusFilter');
  if (statusFilter) {
    statusFilter.addEventListener('change', function () {
      var selected = statusFilter.value.toLowerCase();
      var rows = document.querySelectorAll('#allContentTable tbody tr');
      rows.forEach(function (row) {
        var rowStatus = row.getAttribute('data-status') || '';
        if (!selected || selected === 'all' || rowStatus.toLowerCase() === selected) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    });
  }

  // Client-side filtering for Tab 3: Users Management (Role filter)
  var roleFilter = document.getElementById('roleFilter');
  if (roleFilter) {
    roleFilter.addEventListener('change', function () {
      var selected = roleFilter.value.toLowerCase();
      var rows = document.querySelectorAll('#usersTable tbody tr');
      rows.forEach(function (row) {
        var rowRole = row.getAttribute('data-role') || '';
        if (!selected || selected === 'all' || rowRole.toLowerCase() === selected) {
          row.style.display = '';
        } else {
          row.style.display = 'none';
        }
      });
    });
  }
});