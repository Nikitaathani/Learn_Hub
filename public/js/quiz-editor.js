document.addEventListener('DOMContentLoaded', function () {
  var container = document.getElementById('questionsContainer');
  var addBtn = document.getElementById('addQuestionBtn');

  function updateQuestionNumbers() {
    if (!container) return;
    var blocks = container.querySelectorAll('.question-block');
    blocks.forEach(function (block, idx) {
      var numSpan = block.querySelector('.q-number');
      if (numSpan) numSpan.textContent = idx + 1;
      var removeBtn = block.querySelector('.remove-question-btn');
      if (removeBtn) {
        removeBtn.style.display = blocks.length > 1 ? 'inline-block' : 'none';
      }
    });
  }

  if (addBtn && container) {
    addBtn.addEventListener('click', function () {
      var count = container.querySelectorAll('.question-block').length;
      var newBlock = document.createElement('div');
      newBlock.className = 'card question-block';
      newBlock.style.marginBottom = 'var(--space-20)';
      newBlock.setAttribute('data-question-index', count);
      newBlock.innerHTML =
        '<div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-12);">' +
          '<strong style="font-size: var(--font-size-14);">Question <span class="q-number">' + (count + 1) + '</span></strong>' +
          '<button type="button" class="btn btn-danger btn-sm remove-question-btn" style="padding: 4px 8px;">Remove</button>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label">Question text <span class="required">*</span></label>' +
          '<textarea name="questions[' + count + '][question_text]" class="form-control" style="min-height: 80px;" placeholder="Enter question statement..." required></textarea>' +
        '</div>' +
        '<div style="font-size: var(--font-size-12); font-weight: 700; color: var(--color-text-muted); text-transform: uppercase; margin-bottom: var(--space-8);">Options & Correct Answer Mark:</div>' +
        '<div style="display: flex; flex-direction: column; gap: var(--space-8);">' +
          '<div style="display: flex; align-items: center; gap: var(--space-8);">' +
            '<input type="radio" name="questions[' + count + '][correct_option]" value="A" checked required title="Mark Option A as correct">' +
            '<span style="font-weight: 700; width: 20px;">A:</span>' +
            '<input type="text" name="questions[' + count + '][option_a]" class="form-control" placeholder="Option A text" required>' +
          '</div>' +
          '<div style="display: flex; align-items: center; gap: var(--space-8);">' +
            '<input type="radio" name="questions[' + count + '][correct_option]" value="B" required title="Mark Option B as correct">' +
            '<span style="font-weight: 700; width: 20px;">B:</span>' +
            '<input type="text" name="questions[' + count + '][option_b]" class="form-control" placeholder="Option B text" required>' +
          '</div>' +
          '<div style="display: flex; align-items: center; gap: var(--space-8);">' +
            '<input type="radio" name="questions[' + count + '][correct_option]" value="C" required title="Mark Option C as correct">' +
            '<span style="font-weight: 700; width: 20px;">C:</span>' +
            '<input type="text" name="questions[' + count + '][option_c]" class="form-control" placeholder="Option C text" required>' +
          '</div>' +
          '<div style="display: flex; align-items: center; gap: var(--space-8);">' +
            '<input type="radio" name="questions[' + count + '][correct_option]" value="D" required title="Mark Option D as correct">' +
            '<span style="font-weight: 700; width: 20px;">D:</span>' +
            '<input type="text" name="questions[' + count + '][option_d]" class="form-control" placeholder="Option D text" required>' +
          '</div>' +
        '</div>';

      container.appendChild(newBlock);
      updateQuestionNumbers();
    });

    container.addEventListener('click', function (e) {
      if (e.target && e.target.classList.contains('remove-question-btn')) {
        var block = e.target.closest('.question-block');
        if (block) {
          block.remove();
          updateQuestionNumbers();
        }
      }
    });

    updateQuestionNumbers();
  }
});