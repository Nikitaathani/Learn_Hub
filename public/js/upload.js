document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('uploadForm');
  if (!form) return;

  var titleInput = document.getElementById('title');
  var subjectSelect = document.getElementById('subject_id');
  var semesterSelect = document.getElementById('semester');
  var topicInput = document.getElementById('topic');
  var descTextarea = document.getElementById('description');
  var descCounter = document.getElementById('desc-counter');
  var fileInput = document.getElementById('material_file');
  var fileDropzone = document.getElementById('fileDropzone');
  var dropzoneMainText = document.getElementById('dropzoneMainText');
  var dropzonePrompt = document.getElementById('dropzonePrompt');
  var selectedFileRow = document.getElementById('selectedFileRow');
  var selectedFileName = document.getElementById('selectedFileName');
  var selectedFileSize = document.getElementById('selectedFileSize');
  var removeFileBtn = document.getElementById('removeFileBtn');
  var submitBtn = document.getElementById('uploadSubmitBtn');

  var uploadProgressContainer = document.getElementById('uploadProgressContainer');
  var uploadProgressBar = document.getElementById('uploadProgressBar');
  var uploadProgressPercentage = document.getElementById('uploadProgressPercentage');

  var alertSummary = document.getElementById('uploadAlertSummary');
  var alertMessage = document.getElementById('uploadAlertMessage');

  // Character counter for description
  if (descTextarea && descCounter) {
    descTextarea.addEventListener('input', function () {
      var len = descTextarea.value.length;
      descCounter.textContent = len + ' / 500 characters';
    });
  }

  // Keyboard accessibility for dropzone
  if (fileDropzone && fileInput) {
    fileDropzone.addEventListener('click', function () {
      fileInput.click();
    });

    fileDropzone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });

    fileDropzone.addEventListener('focus', function () {
      fileDropzone.classList.add('has-focus');
    });

    fileDropzone.addEventListener('blur', function () {
      fileDropzone.classList.remove('has-focus');
    });

    // Drag and drop event listeners
    ['dragenter', 'dragover'].forEach(function (eventName) {
      fileDropzone.addEventListener(eventName, function (e) {
        e.preventDefault();
        e.stopPropagation();
        fileDropzone.classList.add('dragover');
        if (dropzoneMainText) {
          dropzoneMainText.textContent = 'Drop the file here';
        }
      });
    });

    ['dragleave', 'drop'].forEach(function (eventName) {
      fileDropzone.addEventListener(eventName, function (e) {
        e.preventDefault();
        e.stopPropagation();
        fileDropzone.classList.remove('dragover');
        if (dropzoneMainText) {
          dropzoneMainText.textContent = 'Drag and drop your file here, or click to browse';
        }
      });
    });

    fileDropzone.addEventListener('drop', function (e) {
      var dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length > 0) {
        fileInput.files = dt.files;
        handleFileSelected();
        validateFile();
      }
    });

    fileInput.addEventListener('change', function () {
      handleFileSelected();
      validateFile();
    });
  }

  function handleFileSelected() {
    if (fileInput && fileInput.files && fileInput.files.length > 0) {
      var file = fileInput.files[0];
      var sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      if (selectedFileName) selectedFileName.textContent = file.name;
      if (selectedFileSize) selectedFileSize.textContent = sizeMb + ' MB';
      if (selectedFileRow) selectedFileRow.classList.add('is-visible');
      if (dropzonePrompt) dropzonePrompt.style.display = 'none';
      if (fileDropzone) fileDropzone.style.display = 'none';
    } else {
      clearSelectedFile();
    }
  }

  function clearSelectedFile() {
    if (fileInput) fileInput.value = '';
    if (selectedFileRow) selectedFileRow.classList.remove('is-visible');
    if (dropzonePrompt) dropzonePrompt.style.display = 'flex';
    if (fileDropzone) fileDropzone.style.display = 'flex';
    clearFieldError(fileInput, 'file-error');
  }

  if (removeFileBtn) {
    removeFileBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      clearSelectedFile();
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

  function validateTitle() {
    var val = titleInput.value.trim();
    if (!val) {
      setFieldError(titleInput, 'title-error', 'Resource title is required.');
      return false;
    }
    if (val.length < 3 || val.length > 120) {
      setFieldError(titleInput, 'title-error', 'Title must be between 3 and 120 characters.');
      return false;
    }
    clearFieldError(titleInput, 'title-error');
    return true;
  }

  function validateSubject() {
    var val = subjectSelect.value;
    if (!val) {
      setFieldError(subjectSelect, 'subject_id-error', 'Select a subject.');
      return false;
    }
    clearFieldError(subjectSelect, 'subject_id-error');
    return true;
  }

  function validateSemester() {
    var val = semesterSelect.value;
    if (!val) {
      setFieldError(semesterSelect, 'semester-error', 'Select a semester (1 to 8).');
      return false;
    }
    clearFieldError(semesterSelect, 'semester-error');
    return true;
  }

  function validateTopic() {
    var val = topicInput.value.trim();
    if (!val) {
      setFieldError(topicInput, 'topic-error', 'Topic or unit name is required.');
      return false;
    }
    if (val.length < 2 || val.length > 100) {
      setFieldError(topicInput, 'topic-error', 'Topic must be between 2 and 100 characters.');
      return false;
    }
    clearFieldError(topicInput, 'topic-error');
    return true;
  }

  function getAllowedExts() {
    var acceptAttr = fileInput ? fileInput.getAttribute('accept') : '';
    if (acceptAttr) {
      var parsed = acceptAttr.split(',').map(function (s) {
        return s.trim().replace(/^\./, '').toLowerCase();
      }).filter(Boolean);
      if (parsed.length > 0) return parsed;
    }
    return ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'mp4'];
  }

  function validateFile() {
    if (!fileInput.files || fileInput.files.length === 0) {
      setFieldError(fileInput, 'file-error', 'Please attach a file to upload.');
      return false;
    }
    var file = fileInput.files[0];
    var maxMb = parseInt(fileInput.getAttribute('data-max-mb'), 10) || 500;
    var maxBytes = maxMb * 1024 * 1024;
    if (file.size > maxBytes) {
      setFieldError(fileInput, 'file-error', 'File is larger than the ' + maxMb + ' MB limit.');
      return false;
    }
    var allowedExts = getAllowedExts();
    var parts = file.name.split('.');
    var ext = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
    if (!allowedExts.includes(ext)) {
      setFieldError(fileInput, 'file-error', 'File type not allowed. Use ' + allowedExts.map(function (e) { return e.toUpperCase(); }).join(', ') + '.');
      return false;
    }
    clearFieldError(fileInput, 'file-error');
    return true;
  }

  titleInput.addEventListener('blur', validateTitle);
  subjectSelect.addEventListener('change', validateSubject);
  semesterSelect.addEventListener('change', validateSemester);
  topicInput.addEventListener('blur', validateTopic);

  // Form submission with AJAX and real progress bar
  form.addEventListener('submit', function (e) {
    var isTitleValid = validateTitle();
    var isSubjectValid = validateSubject();
    var isSemValid = validateSemester();
    var isTopicValid = validateTopic();
    var isFileValid = validateFile();

    var isValid = isTitleValid && isSubjectValid && isSemValid && isTopicValid && isFileValid;

    if (!isValid) {
      e.preventDefault();

      if (alertSummary && alertMessage) {
        alertMessage.textContent = 'Please fill out all required fields with valid information.';
        alertSummary.style.display = 'flex';
      }

      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) {
        firstInvalid.focus();
      }
      return false;
    }

    // Progressive enhancement: Use XMLHttpRequest for progress if supported
    if (window.XMLHttpRequest && window.FormData) {
      e.preventDefault();

      // IMPORTANT: Capture FormData BEFORE disabling form elements,
      // because browsers omit disabled inputs from FormData serialization.
      var formData = new FormData(form);
      var csrfInput = form.querySelector('input[name="_csrf"]');
      var csrfValue = csrfInput ? csrfInput.value : '';
      var btnSpan = submitBtn ? submitBtn.querySelector('span') : null;
      var defaultSubmitText = btnSpan ? btnSpan.textContent : 'Upload for review';

      // Clear previous error summary banner before upload
      if (alertSummary) alertSummary.style.display = 'none';

      // Show progress container
      if (uploadProgressContainer) {
        uploadProgressContainer.classList.add('is-active');
        if (uploadProgressBar) uploadProgressBar.style.width = '0%';
        if (uploadProgressPercentage) uploadProgressPercentage.textContent = 'Uploading... 0%';
      }

      // Disable all form fields and submit button to prevent double submit
      var formElements = Array.prototype.slice.call(form.elements);
      formElements.forEach(function (el) {
        el.disabled = true;
      });

      if (submitBtn) {
        submitBtn.classList.add('is-loading');
        if (btnSpan) btnSpan.textContent = 'Uploading, please wait';
      }

      var xhr = new XMLHttpRequest();

      xhr.open('POST', form.action, true);
      xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
      if (csrfValue) {
        xhr.setRequestHeader('X-CSRF-Token', csrfValue);
      }

      xhr.upload.onprogress = function (event) {
        if (event.lengthComputable) {
          var percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
          if (uploadProgressBar) {
            uploadProgressBar.style.width = percent + '%';
          }
          if (uploadProgressPercentage) {
            uploadProgressPercentage.textContent = 'Uploading... ' + percent + '%';
          }
        }
      };

      function resetFormControls() {
        formElements.forEach(function (el) {
          el.disabled = false;
        });
        if (uploadProgressContainer) uploadProgressContainer.classList.remove('is-active');
        if (submitBtn) {
          submitBtn.classList.remove('is-loading');
          if (btnSpan) btnSpan.textContent = defaultSubmitText;
        }
      }

      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 400) {
          if (uploadProgressBar) uploadProgressBar.style.width = '100%';
          if (uploadProgressPercentage) uploadProgressPercentage.textContent = 'Upload complete! Redirecting...';
          try {
            var resData = JSON.parse(xhr.responseText);
            if (resData && resData.redirect) {
              window.location.href = resData.redirect;
              return;
            }
          } catch (err) {
            // Non-JSON response, follow redirect to /my-uploads
          }
          window.location.href = '/my-uploads';
        } else {
          resetFormControls();

          var fieldMap = {
            title: [titleInput, 'title-error'],
            subject_id: [subjectSelect, 'subject_id-error'],
            semester: [semesterSelect, 'semester-error'],
            topic: [topicInput, 'topic-error'],
            description: [descTextarea, 'desc-error'],
            file: [fileInput, 'file-error']
          };
          Object.keys(fieldMap).forEach(function (key) {
            clearFieldError(fieldMap[key][0], fieldMap[key][1]);
          });

          var errorMsg = '';
          if (xhr.status === 401) {
            errorMsg = 'Your session expired. Please reload the page and log in again.';
          } else if (xhr.status === 413) {
            var limitMb = parseInt(fileInput.getAttribute('data-max-mb'), 10) || 500;
            errorMsg = 'File is larger than the ' + limitMb + ' MB limit.';
          } else if (xhr.status === 403) {
            errorMsg = 'Permission denied or your session security token expired. Please reload the page and try again.';
          } else {
            errorMsg = 'Server could not process the upload (HTTP ' + xhr.status + '). Please check the highlighted fields.';
          }

          try {
            var errJson = JSON.parse(xhr.responseText);
            if (errJson && errJson.errors && typeof errJson.errors === 'object') {
              Object.keys(errJson.errors).forEach(function (key) {
                if (fieldMap[key] && errJson.errors[key]) {
                  setFieldError(fieldMap[key][0], fieldMap[key][1], errJson.errors[key]);
                }
              });
            }
            if (errJson && errJson.error) {
              errorMsg = errJson.error;
            }
          } catch (e2) {}

          if (alertSummary && alertMessage) {
            alertMessage.textContent = errorMsg;
            alertSummary.style.display = 'flex';
            alertSummary.focus();
          }

          var firstServerInvalid = form.querySelector('[aria-invalid="true"]');
          if (firstServerInvalid) {
            firstServerInvalid.focus();
          }
        }
      };

      xhr.onerror = function () {
        resetFormControls();
        if (alertSummary && alertMessage) {
          alertMessage.textContent = 'Network error during upload. Please check your connection and try again.';
          alertSummary.style.display = 'flex';
        }
      };

      xhr.send(formData);
      return false;
    }

    // Fallback standard POST if XMLHttpRequest is unavailable
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      var btnSpanFallback = submitBtn.querySelector('span');
      if (btnSpanFallback) {
        btnSpanFallback.textContent = 'Uploading, please wait';
      }
    }
    return true;
  });
});
