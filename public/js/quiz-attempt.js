document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('quizAttemptForm');
  if (!form) return;

  function updateSelectedOptions() {
    var radios = form.querySelectorAll('input[type="radio"]');
    radios.forEach(function (radio) {
      var label = radio.closest('.quiz-option-card');
      if (label) {
        if (radio.checked) {
          label.classList.add('is-selected');
        } else {
          label.classList.remove('is-selected');
        }
      }
    });
  }

  form.addEventListener('change', function (e) {
    if (e.target && e.target.type === 'radio') {
      updateSelectedOptions();
    }
  });

  updateSelectedOptions();
});
