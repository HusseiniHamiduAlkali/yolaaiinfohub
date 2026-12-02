(function () {
  'use strict';
  var state = { records: [], selected: null, categories: [], areas: [] };
  var $ = function (id) { return document.getElementById(id); };
  function apiBase() { return typeof window.getApiBase === 'function' ? window.getApiBase() : (window.API_BASE || 'http://localhost:4000'); }
  function escapeHtml(value) { return String(value || '').replace(/[&<>'"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c]; }); }
  function status(message, type) { $('status').textContent = message; $('status').className = 'status ' + (type || ''); $('status').setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite'); }
  function friendlyError(error, action) {
    if (error.status === 401) return 'Your admin session may have expired. Sign in again, then retry.';
    if (error.status === 403) return 'Your account does not have permission to ' + action + '. Ask an administrator to check your access.';
    if (error.status === 400) return 'Please review the listing details. ' + error.message;
    if (error.status === 404) return 'This listing could not be found. Refresh the list and try again.';
    if (error.status === 409) return 'A listing with these details already exists. Review the slug and try again.';
    if (error.status >= 500) return 'The service could not ' + action + ' right now. Please try again shortly.';
    if (error.isNetworkError || error instanceof TypeError) return 'Could not connect to the service. Check that the backend is running, then retry.';
    return error.message || 'Unable to ' + action + '. Please try again.';
  }
  function request(url, options) {
    return fetch(apiBase() + url, Object.assign({ credentials: 'include', headers: { 'Content-Type': 'application/json' } }, options || {}))
      .catch(function (error) {
        if (error instanceof TypeError) {
          var networkError = new Error(error.message);
          networkError.isNetworkError = true;
          throw networkError;
        }
        throw error;
      })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) {
            var requestError = new Error(data.error || 'Request failed');
            requestError.status = response.status;
            throw requestError;
          }
          return data;
        });
      });
  }
  function uploadImage(file) {
    var formData = new FormData();
    formData.append('image', file);
    formData.append('scope', 'servi');
    return fetch(apiBase() + '/api/admin/uploads/image', { method: 'POST', credentials: 'include', body: formData })
      .then(function (response) { return response.json().catch(function () { return {}; }).then(function (data) { if (!response.ok) { var error = new Error(data.error || 'Image upload failed.'); error.status = response.status; throw error; } return data; }); });
  }
  $('image-upload').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var input = this;
    input.disabled = true;
    status('Uploading image…', 'info');
    uploadImage(file).then(function (uploaded) {
      $('image').value = uploaded.url;
      $('image-upload-preview').innerHTML = '<img src="' + escapeHtml(uploaded.url) + '" alt="Uploaded image preview">';
      $('image-upload-preview').hidden = false;
      status('Image uploaded. Save the listing to publish the change.', 'success');
    }).catch(function (error) { status(friendlyError(error, 'upload this image'), 'error'); })
      .finally(function () { input.value = ''; input.disabled = false; });
  });
  function populateOptions() { $('category').innerHTML = state.categories.map(function (value) { return '<option>' + escapeHtml(value) + '</option>'; }).join(''); $('areas').innerHTML = state.areas.map(function (value) { return '<option>' + escapeHtml(value) + '</option>'; }).join(''); }
  function renderRecords() { var filter = $('status-filter').value; var records = state.records.filter(function (record) { return !filter || record.status === filter; }); $('records').innerHTML = records.length ? records.map(function (record) { return '<button class="record ' + (state.selected && state.selected._id === record._id ? 'active' : '') + '" data-id="' + escapeHtml(record._id) + '" type="button"><strong>' + escapeHtml(record.displayName) + '</strong><span>' + escapeHtml(record.status) + ' · ' + escapeHtml(record.verificationStatus || 'unverified') + ' · ' + escapeHtml(record.category) + '</span></button>'; }).join('') : '<p class="muted">No listings found.</p>'; Array.prototype.forEach.call(document.querySelectorAll('[data-id]'), function (button) { button.addEventListener('click', function () { state.selected = state.records.find(function (record) { return record._id === button.dataset.id; }); fillForm(state.selected); renderRecords(); }); }); }
  function clearForm() { state.selected = null; $('record-id').value = ''; $('professional-form').reset(); $('editor-title').textContent = 'New listing'; $('record-status').value = 'draft'; $('verification-status').value = 'unverified'; $('translate-record').hidden = true; $('delete-record').hidden = true; Array.prototype.forEach.call($('areas').options, function (option) { option.selected = false; }); }
  function formatServices(services) { return (services || []).map(function (service) { return service.name + (service.price ? ' | ' + service.price : ''); }).join('; '); }
  function parseServices(value) { return value.split(';').map(function (part) { var pieces = part.split('|'); return { name: pieces[0].trim(), price: (pieces[1] || '').trim() }; }).filter(function (service) { return service.name; }); }
  function fillForm(record) { $('record-id').value = record._id; $('editor-title').textContent = 'Edit ' + record.displayName; $('display-name').value = record.displayName || ''; $('profession').value = record.profession || ''; $('slug').value = record.slug || ''; $('category').value = record.category || ''; $('years-experience').value = record.yearsExperience || 0; $('availability').value = record.availability || 'available'; $('record-status').value = record.status || 'draft'; $('verification-status').value = record.verificationStatus || 'unverified'; $('postcode').value = record.postcode || ''; $('phone').value = record.contact?.phone || ''; $('email').value = record.contact?.email || ''; $('image').value = record.image || ''; $('price').value = record.pricing?.label || ''; $('service-tags').value = (record.serviceTags || []).join(', '); $('services').value = formatServices(record.services); $('languages').value = (record.languages || []).join(', '); $('hours').value = record.hours || ''; $('bio').value = record.bio || ''; $('reviews').value = JSON.stringify(record.reviews || [], null, 2); Array.prototype.forEach.call($('areas').options, function (option) { option.selected = (record.areas || []).includes(option.value); }); $('translate-record').hidden = false; $('delete-record').hidden = false; }
  function payload() { var reviews; try { reviews = JSON.parse($('reviews').value || '[]'); } catch (error) { throw new Error('Reviews must be valid JSON.'); } return { displayName: $('display-name').value.trim(), profession: $('profession').value.trim(), slug: $('slug').value.trim(), category: $('category').value, areas: Array.from($('areas').selectedOptions).map(function (option) { return option.value; }), yearsExperience: Number($('years-experience').value) || 0, availability: $('availability').value, status: $('record-status').value, verificationStatus: $('verification-status').value, postcode: $('postcode').value.trim(), phone: $('phone').value.trim(), email: $('email').value.trim(), image: $('image').value.trim(), price: $('price').value.trim(), serviceTags: $('service-tags').value.split(',').map(function (value) { return value.trim(); }).filter(Boolean), services: parseServices($('services').value), languages: $('languages').value.split(',').map(function (value) { return value.trim(); }).filter(Boolean), hours: $('hours').value.trim(), bio: $('bio').value.trim(), reviews: reviews }; }
  function loadRecords() {
    var limit = 200;
    return request('/api/admin/content/professionals?limit=' + limit + '&page=1').then(function (firstPage) {
      var pageCount = Math.ceil((firstPage.total || 0) / limit);
      var remainingPages = [];
      for (var page = 2; page <= pageCount; page += 1) {
        remainingPages.push(request('/api/admin/content/professionals?limit=' + limit + '&page=' + page));
      }
      return Promise.all(remainingPages).then(function (pages) {
        state.records = pages.reduce(function (records, data) {
          return records.concat(data.items || []);
        }, firstPage.items || []);
        state.categories = firstPage.categories || [];
        state.areas = firstPage.areas || [];
        populateOptions();
        renderRecords();
        status('Professional listings are ready. ' + state.records.length + ' of ' + firstPage.total + ' loaded.', 'success');
      });
    });
  }
  $('approve-pending').addEventListener('click', function () {
    var pending = state.records.filter(function (record) {
      return record.status === 'pending' && record.verificationStatus === 'verified';
    });
    if (!pending.length) { status('No verified pending listings are ready to publish. Review each pending listing and mark it verified first.', 'info'); return; }
    if (!window.confirm('Publish ' + pending.length + ' verified pending listings?')) return;
    var button = $('approve-pending');
    button.disabled = true;
    status('Publishing ' + pending.length + ' verified listings…', 'info');
    Promise.all(pending.map(function (record) {
      return request('/api/admin/content/professionals/' + encodeURIComponent(record._id) + '/moderation', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'published' })
      });
    })).then(function () {
      return loadRecords().then(function () {
        status('Published ' + pending.length + ' verified professional listings.', 'success');
      });
    }).catch(function (error) {
      status(friendlyError(error, 'publish the selected listings'), 'error');
    }).finally(function () { button.disabled = false; });
  });
  $('new-record').addEventListener('click', function () { clearForm(); renderRecords(); }); $('reset-form').addEventListener('click', function () { state.selected ? fillForm(state.selected) : clearForm(); }); $('status-filter').addEventListener('change', renderRecords);
  $('translate-record').addEventListener('click', function () {
    var id = $('record-id').value;
    if (!id) return;
    var button = $('translate-record');
    button.disabled = true;
    status('Queuing translations for this listing…', 'info');
    request('/api/admin/content/professionals/' + encodeURIComponent(id) + '/translate', { method: 'POST' })
      .then(function () { status('Translations are being generated in the background. Check the public listing after selecting another language in a moment.', 'success'); })
      .catch(function (error) { status(friendlyError(error, 'generate translations for this listing'), 'error'); })
      .finally(function () { button.disabled = false; });
  });
  $('professional-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var id = $('record-id').value;
    var data;
    try { data = payload(); } catch (error) { status(error.message, 'error'); return; }
    if (data.status === 'published' && data.verificationStatus !== 'verified') {
      status('Verify this professional before publishing the listing.', 'error');
      $('verification-status').focus();
      return;
    }
    var button = $('professional-form').querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = data.status === 'published' ? 'Publishing…' : 'Saving…';
    status(data.status === 'published' ? 'Publishing professional listing…' : 'Saving professional listing…', 'info');
    request(id ? '/api/admin/content/professionals/' + encodeURIComponent(id) : '/api/admin/content/professionals', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(data)
    }).then(function (response) {
      var savedMessage = data.status === 'published' ? 'Professional listing published successfully.' : 'Professional listing saved as ' + data.status + '.';
      savedMessage += response.translationsQueued ? ' Translations are being generated in the background.' : ' Automatic translation is not configured on this server yet.';
      return loadRecords().then(function () {
        status(savedMessage, 'success');
      }, function () {
        status(savedMessage + ' The listings could not refresh; reload the page to confirm the latest list.', 'error');
      });
    }).catch(function (error) {
      status(friendlyError(error, 'save this professional listing'), 'error');
    }).finally(function () {
      button.disabled = false;
      button.textContent = 'Save listing';
    });
  });
  $('delete-record').addEventListener('click', function () {
    var id = $('record-id').value;
    if (!id || !window.confirm('Delete this professional permanently?')) return;
    var button = $('delete-record');
    button.disabled = true;
    status('Deleting professional listing…', 'info');
    request('/api/admin/content/professionals/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(function () {
        clearForm();
        return loadRecords();
      }).then(function () {
        status('Professional listing deleted.', 'success');
      }).catch(function (error) {
        status(friendlyError(error, 'delete this professional listing'), 'error');
      }).finally(function () { button.disabled = false; });
  });
  if (window.NipostPostcode) {
    window.NipostPostcode.attach($('postcode'), $('postcode-suggestions'), {
      onStatus: function (message) { status(message, 'info'); },
      onApply: function (location) {
        $('postcode').value = location.postcode;
        if (location.locality && Array.from($('areas').options).some(function (option) { return option.value === location.locality; })) {
          Array.prototype.forEach.call($('areas').options, function (option) { option.selected = option.value === location.locality; });
        }
        status('Postcode selected. Review the service areas before saving.', 'success');
      }
    });
  }

  loadRecords().catch(function (error) {
    var message = error.message === 'Content administrator access required'
      ? 'This account is signed in but is not a content-admin. Sign out and use the account created at /admin/setup.html, or ask an existing admin to promote this account.'
      : friendlyError(error, 'load professional listings');
    status(message, 'error');
  });
}());
