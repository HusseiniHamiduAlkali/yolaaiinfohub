(function () {
  'use strict';

  var DEFAULT_CATEGORIES = [
    'Agents',
    'Banks',
    'Commercial_centers',
    'Educational',
    'Filling_Stations',
    'Green_spaces',
    'Health',
    'Hotels',
    'Judiciary',
    'Others',
    'Parks',
    'Religious centers',
    'Sports'
  ];

  var state = { records: [], selected: null };
  var $ = function (id) { return document.getElementById(id); };

  function apiBases() {
    if (Array.isArray(window.API_BASE_CANDIDATES) && window.API_BASE_CANDIDATES.length) {
      return window.API_BASE_CANDIDATES.slice();
    }
    var current = typeof window.getApiBase === 'function' ? window.getApiBase() : (window.API_BASE_URL || window.API_BASE || window.location.origin);
    var candidates = [current];
    var host = window.location.hostname || 'localhost';
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|::1)$/.test(host)) {
      [4002, 4001, 4000, 3000].forEach(function (port) { candidates.push('http://' + host + ':' + port); });
    }
    return candidates.filter(function (base, index) { return base && candidates.indexOf(base) === index; });
  }

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, function (character) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character];
    });
  }

  function status(message, type) {
    var node = $('status');
    if (!node) return;
    node.textContent = message;
    node.className = 'status ' + (type || '');
  }

  function friendlyError(error, action) {
    if (error.status === 401) return 'Your admin session may have expired. Sign in again, then retry.';
    if (error.status === 403) return 'Your account does not have permission to ' + action + '. Ask an administrator to check your access.';
    if (error.status === 400) return 'Please review the listing details. ' + error.message;
    if (error.status === 404) return 'The selected listing could not be found. Refresh the list and try again.';
    if (error.status === 409) return 'A listing with these details already exists. Review the slug and try again.';
    if (error.status >= 500) return 'The service could not ' + action + ' right now. Please try again shortly.';
    if (error instanceof TypeError) return 'Could not connect to the navigation service. Check that the backend is running, then retry.';
    return error.message || 'Unable to ' + action + '. Please try again.';
  }

  function request(url, options) {
    var candidates = apiBases();
    var index = 0;
    var requestOptions = Object.assign({ credentials: 'include' }, options || {});
    requestOptions.headers = Object.assign({}, requestOptions.headers || {});
    if (requestOptions.body && !requestOptions.headers['Content-Type']) requestOptions.headers['Content-Type'] = 'application/json';
    function tryNext(lastError) {
      if (index >= candidates.length) return Promise.reject(lastError || new Error('API unavailable'));
      var base = candidates[index++];
      return fetch(base + url, requestOptions).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) {
            var error = new Error(data.error || data.message || 'Request failed with status ' + response.status);
            error.stopRetry = true;
            throw error;
          }
          window.API_BASE = base;
          return data;
        });
      }).catch(function (error) {
        return error.stopRetry ? Promise.reject(error) : tryNext(error);
      });
    }
    return tryNext();
  }

  function uploadAdminImage(file) {
    var candidates = apiBases();
    var index = 0;
    function tryNext(lastError) {
      if (index >= candidates.length) return Promise.reject(lastError || new Error('Image upload service is unavailable.'));
      var formData = new FormData();
      formData.append('image', file);
      formData.append('scope', 'navi');
      return fetch(candidates[index++] + '/api/admin/uploads/image', { method: 'POST', credentials: 'include', body: formData })
        .then(function (response) {
          return response.json().catch(function () { return {}; }).then(function (data) {
            if (response.ok) return data;
            var error = new Error(data.error || 'Image upload failed.');
            error.stopRetry = response.status >= 400 && response.status < 500;
            throw error;
          });
        }).catch(function (error) { return error.stopRetry ? Promise.reject(error) : tryNext(error); });
    }
    return tryNext();
  }

  function showImageUploadPreview(urls) {
    var preview = $('image-upload-preview');
    if (!preview) return;
    var validUrls = (urls || []).filter(Boolean);
    preview.innerHTML = validUrls.map(function (url) { return '<img src="' + escapeHtml(url) + '" alt="Uploaded image preview">'; }).join('');
    preview.hidden = !validUrls.length;
  }

  function attachImageUploader(inputId, onUploaded, multiple) {
    var input = $(inputId);
    if (!input) return;
    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) return;
      input.disabled = true;
      status('Uploading ' + (multiple ? files.length + ' images' : 'image') + '…', 'info');
      Promise.all(files.map(uploadAdminImage)).then(function (uploads) {
        onUploaded(uploads);
        showImageUploadPreview(uploads.map(function (upload) { return upload.url; }));
        status((multiple ? uploads.length + ' images were' : 'Image was') + ' uploaded. Save the listing to publish the change.', 'success');
      }).catch(function (error) { status(error.message || 'Image upload failed.', 'error'); })
        .finally(function () { input.value = ''; input.disabled = false; });
    });
  }

  function populateCategoryOptions() {
    var field = $('category');
    if (!field) return;
    var values = DEFAULT_CATEGORIES.slice();
    state.records.forEach(function (record) {
      if (record.category && !values.includes(record.category)) values.push(record.category);
    });
    field.innerHTML = values.map(function (value) {
      return '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + '</option>';
    }).join('');
  }

  function renderRecords() {
    var filter = $('status-filter').value;
    var search = $('record-search').value.trim().toLowerCase();
    var records = state.records.filter(function (record) {
      if (filter && record.status !== filter) return false;
      if (!search) return true;
      return [record.displayName, record.category, record.subcategory, record.slug]
        .some(function (value) { return String(value || '').toLowerCase().indexOf(search) !== -1; });
    });

    var container = $('records');
    $('records-count').textContent = records.length + ' of ' + state.records.length + ' listings';
    if (!container) return;
    container.innerHTML = records.length ? records.map(function (record) {
      return '<button class="record ' + (state.selected && state.selected._id === record._id ? 'active' : '') + '" data-id="' + escapeHtml(record._id) + '" type="button"><strong>' + escapeHtml(record.displayName || 'Unnamed place') + '</strong><span>' + escapeHtml(record.status || 'draft') + ' · ' + escapeHtml(record.category || 'Others') + '</span></button>';
    }).join('') : '<p class="muted">No listings found.</p>';

    Array.prototype.forEach.call(container.querySelectorAll('[data-id]'), function (button) {
      button.addEventListener('click', function () {
        state.selected = state.records.find(function (record) { return record._id === button.dataset.id; });
        fillForm(state.selected);
        renderRecords();
      });
    });
  }

  function clearForm() {
    state.selected = null;
    $('navi-form').reset();
    $('record-id').value = '';
    $('editor-title').textContent = 'New listing';
    $('navi-form').querySelector('button[type="submit"]').textContent = 'Create listing';
    $('record-status').value = 'draft';
    $('verification-status').value = 'unverified';
    $('rating-average').value = '0';
    $('review-count').value = '0';
    $('delete-record').hidden = true;
    $('school-preview').hidden = true;
    $('university-preview').hidden = true;
    $('technical-preview').hidden = true;
    $('learning-preview').hidden = true;
    $('healthcare-preview').hidden = true;
    $('navigation-detail-preview').hidden = true;
    $('generic-demo-preview').hidden = true;
    $('flight-agent-profile').value = '{}';
    $('filling-station-profile').value = '{}';
    $('bank-profile').value = '{}';
    $('navi-template-profile').value = '{}';
    $('generic-demo-profile').value = '{}';
    $('generic-demo-profile-wrap').hidden = true;
    renderAllProfileEditors({});
  }

  function splitList(value) {
    return String(value || '').split(',').map(function (part) { return part.trim(); }).filter(Boolean);
  }

  function isSchoolRecord(record) {
    var value = [record && record.category, record && record.subcategory, record && record.displayName]
      .filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    return /\b(primary|secondary|nursery|high school|grammar school)\b/.test(value) &&
      !/\b(university|college|polytechnic|library)\b/.test(value);
  }

  function isUniversityRecord(record) {
    var value = [record && record.category, record && record.subcategory, record && record.displayName]
      .filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    return /\b(universities|university|polytechnic|institute of technology)\b/.test(value) &&
      !/\b(school|library|knowledge center)\b/.test(value);
  }

  function isTechnicalRecord(record) {
    var value = [record && record.category, record && record.subcategory, record && record.displayName]
      .filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    return /\b(colleges?|polytechnics?|monotechnics?|college of health|health technology|nursing sciences?|legal studies|institute of technology)\b/.test(value) &&
      !/\b(university|primary school|secondary school|nursery|elementary|library|knowledge center)\b/.test(value);
  }

  function isLearningRecord(record) {
    var value = [record && record.category, record && record.subcategory, record && record.displayName]
      .filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    return /\b(libraries?|library|knowledge centers?|learning centers?|learning hubs?|educational hubs?)\b/.test(value);
  }

  function isHealthcareRecord(record) {
    var value = [record && record.category, record && record.subcategory, record && record.displayName]
      .filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    if (/\b(university|universities|college|polytechnic|school|library|learning hub)\b/.test(value)) return false;
    return /\b(health|pharmacy|pharmacies|hospital|phcc|clinic|dispensary|maternity)\b/.test(value);
  }

  function healthcareType(record) {
    var slug = String(record && record.slug || '').toLowerCase();
    var value = [record && record.category, record && record.subcategory, record && record.displayName, slug]
      .filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    if (/\b(pharmacy|pharmacies|chemist)\b/.test(value)) return 'pharmacy';
    if (/\b(specialist hospital yola|adamawa german hospital|meddy specialists clinic|fortland orthopaedic|new boshang clinic|galbose specialists clinic|modibbo adama teaching hospital)\b/.test(value)) return 'secondaryHospital';
    if (/\b(specialists?|hospital|teaching)\b/.test(value)) return 'secondaryHospital';
    return 'primaryCare';
  }

  function navigationDetailType(record) {
    var value = [record && record.category, record && record.subcategory, record && record.displayName, record && record.slug]
      .filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    var category = String(record && record.category || '').toLowerCase().replace(/[&_/-]+/g, ' ');
    var identity = [record && record.displayName, record && record.slug].filter(Boolean).join(' ').toLowerCase().replace(/[&_/-]+/g, ' ');
    if (/\b(banks?|atms?|banking)\b/.test(value)) return 'bank';
    if (/\b(filling stations?|fuel stations?|petrol stations?)\b/.test(value)) return 'fillingStation';
    if (/\b(flights?|airlines?|travel agents?|travel and tours)\b/.test(value)) return 'flightAgent';
    if (category === 'agents') return '';
    if (/\b(judiciary|judicial|courts?)\b/.test(value)) return 'judiciary';
    if (/\b(mosques?|masjids?|islamic centers?|islamic centres?)\b/.test(value)) return 'mosque';
    if (/\bchurch(es)?\b|\bcathedrals?\b|\bchapels?\b|catholic secreteriat|catholic secretariat/.test(value)) return 'church';
    if (/\b(commercial centers?|commercial centres?|markets?|shopping complexes?)\b/.test(value)) return 'commercialCenter';
    if (/\b(event centers?|event centres?|event halls?)\b/.test(value)) return 'eventCenter';
    if (/\b(restaurant|cafe|bakery|grill|suya|shawarma|ice ?cream|chicken cottage|exclusive spot)\b/.test(identity)) return '';
    if (/\bparks?\b|\bgreen spaces?\b/.test(category)) return 'parksRecreation';
    if (/\bhotels?\b/.test(category) || /\b(hotels?|hospitality|lodges?|resorts?|guest houses?)\b/.test(identity) || /\bhospitality\b/.test(value)) return 'hospitality';
    if (/\b(parks?|recreation|green spaces?)\b/.test(value)) return 'parksRecreation';
    if (/\b(iconic structures?|landmarks?|flyovers?|roundabouts?)\b/.test(value)) return 'iconicStructure';
    if (/\b(sports?|spa|wellness|gyms?)\b/.test(value)) return 'sportsSpa';
    return '';
  }

  var templateProfileFields = {
    commercialCenter: 'commercialCenterProfile',
    church: 'churchProfile',
    mosque: 'mosqueProfile',
    judiciary: 'judiciaryProfile',
    parksRecreation: 'parksRecreationProfile',
    eventCenter: 'eventCenterProfile',
    hospitality: 'hospitalityProfile',
    iconicStructure: 'iconicStructureProfile',
    sportsSpa: 'sportsSpaProfile'
  };

  var templateProfileLabels = {
    commercialCenter: 'Commercial center', church: 'Church', mosque: 'Mosque', judiciary: 'Judiciary',
    parksRecreation: 'Parks and recreation', eventCenter: 'Event center', hospitality: 'Hospitality',
    iconicStructure: 'Iconic structure', sportsSpa: 'Sports and SPA'
  };

  function profileKind(record) {
    return navigationDetailType(record) || (isHealthcareRecord(record) ? 'healthcare' :
      isSchoolRecord(record) ? 'school' : isLearningRecord(record) ? 'learning' :
        isTechnicalRecord(record) ? 'technical' : isUniversityRecord(record) ? 'university' : '');
  }

  function readJsonProfile(id, label) {
    var text = $(id).value.trim();
    if (!text) return {};
    var value;
    try {
      value = JSON.parse(text);
    } catch (error) {
      throw new Error(label + ' must contain valid JSON');
    }
    if (!value || Array.isArray(value) || typeof value !== 'object') {
      throw new Error(label + ' must be a JSON object');
    }
    return value;
  }

  function parseMenuItems(value) {
    var text = String(value || '').trim();
    if (!text) return [];
    var parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  }

  var profileConfigs = {
    school: {
      title: 'School profile', description: 'Edit the information shown on the primary and secondary school details page.',
      scalars: [['tagline', 'Tagline', 'textarea'], ['schoolType', 'School type'], ['crest', 'Crest / initials'], ['heroImage', 'Hero image URL/path'], ['mission', 'Mission', 'textarea'], ['vision', 'Vision', 'textarea'], ['stats.students', 'Students'], ['stats.teachers', 'Teachers'], ['stats.years', 'Years established'], ['stats.levels', 'Levels']],
      repeaters: [['levels', 'Levels', [['name', 'Level name'], ['description', 'Description', 'textarea']]], ['subjects', 'Subjects', [['name', 'Subject'], ['icon', 'Icon']]], ['facilities', 'Facilities', [['name', 'Facility'], ['image', 'Image URL/path']]], ['staff', 'Staff', [['name', 'Name'], ['role', 'Role'], ['bio', 'Bio', 'textarea']]], ['fees', 'Fees', [['name', 'Fee name'], ['amount', 'Amount'], ['note', 'Note']]], ['activities', 'Activities', [['name', 'Activity'], ['icon', 'Icon']]], ['calendar', 'Calendar', [['month', 'Month'], ['event', 'Event']]], ['awards', 'Awards', [['name', 'Award'], ['detail', 'Detail'], ['icon', 'Icon']]], ['testimonials', 'Testimonials', [['quote', 'Quote', 'textarea'], ['author', 'Author']]], ['gallery', 'Gallery', [['image', 'Image URL/path'], ['caption', 'Caption']]]]
    },
    university: {
      title: 'University profile', description: 'Edit university information with labeled fields instead of raw JSON.',
      scalars: [['tagline', 'Tagline', 'textarea'], ['institutionType', 'Institution type'], ['logo', 'Logo URL/path'], ['heroImage', 'Hero image URL/path'], ['established', 'Established'], ['stats.students', 'Students'], ['stats.faculties', 'Faculties'], ['stats.programmes', 'Programmes'], ['stats.ranking', 'Ranking'], ['stats.established', 'Established (stats)'], ['story.heading', 'Story heading'], ['story.image', 'Story image URL/path']],
      repeaters: [['story.paragraphs', 'Story paragraphs', [['value', 'Paragraph', 'textarea']]], ['faculties', 'Faculties', [['name', 'Faculty'], ['icon', 'Icon'], ['description', 'Description', 'textarea']]], ['programmes', 'Programmes', [['level', 'Level'], ['description', 'Description', 'textarea'], ['examples', 'Examples (comma separated)']]], ['admissions', 'Admissions steps', [['title', 'Title'], ['description', 'Description', 'textarea']]], ['fees', 'Fees', [['level', 'Level'], ['amount', 'Amount'], ['note', 'Note']]], ['accreditations', 'Accreditations', [['name', 'Name'], ['detail', 'Detail', 'textarea']]], ['gallery', 'Gallery', [['image', 'Image URL/path'], ['caption', 'Caption']]], ['alumni', 'Alumni', [['name', 'Name'], ['field', 'Field'], ['year', 'Year'], ['image', 'Image URL/path']]], ['research', 'Research', [['title', 'Title'], ['description', 'Description', 'textarea']]], ['partnerships', 'Partnerships', [['name', 'Name'], ['detail', 'Detail', 'textarea']]], ['studentLife', 'Student life', [['title', 'Title'], ['image', 'Image URL/path']]]]
    },
    technical: {
      title: 'Technical institution profile', description: 'Edit colleges, polytechnics, monotechnics, nursing, and health-technology details.',
      scalars: [['tagline', 'Tagline', 'textarea'], ['institutionType', 'Institution type'], ['crest', 'Crest / initials'], ['heroImage', 'Hero image URL/path'], ['established', 'Established'], ['stats.programmes', 'Programmes'], ['stats.students', 'Students'], ['stats.accreditation', 'Accreditation summary'], ['overview.heading', 'Overview heading'], ['overview.image', 'Overview image URL/path'], ['industry.heading', 'Industry heading'], ['industry.description', 'Industry description', 'textarea'], ['industry.placement', 'Placement note'], ['brochure', 'Brochure URL'], ['footerNote', 'Footer note', 'textarea']],
      repeaters: [['overview.paragraphs', 'Overview paragraphs', [['value', 'Paragraph', 'textarea']]], ['programmes', 'Programmes', [['level', 'Level'], ['name', 'Programme'], ['duration', 'Duration'], ['entryRoute', 'Entry route', 'textarea']]], ['departments', 'Departments', [['name', 'Department'], ['description', 'Description', 'textarea']]], ['accreditation', 'Accreditation', [['name', 'Name'], ['status', 'Status'], ['detail', 'Detail', 'textarea']]], ['admissions', 'Admissions', [['title', 'Title'], ['description', 'Description', 'textarea']]], ['fees', 'Fees', [['name', 'Fee name'], ['amount', 'Amount'], ['note', 'Note']]], ['facilities', 'Facilities', [['name', 'Facility'], ['image', 'Image URL/path'], ['description', 'Description', 'textarea']]], ['careers', 'Careers', [['stage', 'Stage'], ['title', 'Title'], ['description', 'Description', 'textarea']]], ['services', 'Student services', [['name', 'Service'], ['icon', 'Icon'], ['description', 'Description', 'textarea']]], ['gallery', 'Gallery', [['image', 'Image URL/path'], ['caption', 'Caption']]]]
    },
    learning: {
      title: 'Library / learning hub profile', description: 'Edit libraries, knowledge centres, educational hubs, and community learning spaces.',
      scalars: [['tagline', 'Tagline', 'textarea'], ['institutionType', 'Institution type'], ['logo', 'Logo / initials'], ['heroImage', 'Hero image URL/path'], ['stats.collection', 'Collection size'], ['stats.seats', 'Seats'], ['stats.events', 'Events yearly'], ['stats.openDays', 'Days open'], ['mission.heading', 'Mission heading'], ['footerNote', 'Footer note', 'textarea']],
      repeaters: [['mission.paragraphs', 'Mission paragraphs', [['value', 'Paragraph', 'textarea']]], ['services', 'Services', [['name', 'Service'], ['icon', 'Icon'], ['description', 'Description', 'textarea']]], ['resources', 'Resources', [['count', 'Count'], ['name', 'Name'], ['description', 'Description', 'textarea']]], ['events', 'Events', [['day', 'Day'], ['month', 'Month'], ['tag', 'Tag'], ['title', 'Title'], ['description', 'Description', 'textarea']]], ['membership', 'Membership plans', [['name', 'Name'], ['price', 'Price'], ['description', 'Description', 'textarea'], ['benefits', 'Benefits (comma separated)']]], ['spaces', 'Learning spaces', [['name', 'Name'], ['image', 'Image URL/path'], ['description', 'Description', 'textarea']]], ['hours', 'Opening hours', [['day', 'Day'], ['hours', 'Hours'], ['services', 'Services']]], ['registration', 'Registration steps', [['step', 'Step'], ['title', 'Title'], ['description', 'Description', 'textarea']]], ['digital', 'Digital resources', [['title', 'Title'], ['url', 'URL'], ['description', 'Description', 'textarea']]], ['outreach', 'Outreach initiatives', [['title', 'Title'], ['image', 'Image URL/path'], ['description', 'Description', 'textarea']]], ['gallery', 'Gallery', [['image', 'Image URL/path'], ['caption', 'Caption']]]]
    },
    primaryCare: {
      title: 'Primary healthcare profile', description: 'Edit PHCC and community clinic details.',
      scalars: [['facilityType', 'Facility type'], ['tagline', 'Tagline', 'textarea'], ['overview.heading', 'Overview heading'], ['location.landmark', 'Nearby landmark'], ['location.mapUrl', 'Map URL'], ['footerNote', 'Footer note', 'textarea']],
      repeaters: [['heroBadges', 'Hero badges', [['value', 'Badge']], true], ['stats', 'Statistics', [['label', 'Label'], ['value', 'Value']]], ['overview.paragraphs', 'About paragraphs', [['value', 'Paragraph', 'textarea']], true], ['overview.facts', 'About facts', [['label', 'Label'], ['value', 'Value']]], ['overview.history', 'History paragraphs', [['value', 'Paragraph', 'textarea']], true], ['todayServices', 'Services available today', [['value', 'Service']], true], ['coreServices', 'Core services', [['name', 'Name'], ['desc', 'Description', 'textarea'], ['icon', 'Icon'], ['cat', 'Category']]], ['maternalChild', 'Maternal and child care', [['name', 'Name'], ['desc', 'Description', 'textarea']]], ['weeklySchedule', 'Weekly schedule', [['day', 'Day'], ['services', 'Services (comma separated)']]], ['staff', 'Staff', [['name', 'Name'], ['role', 'Role'], ['qual', 'Qualifications'], ['img', 'Image URL/path']]], ['facilities', 'Facilities', [['name', 'Name'], ['desc', 'Description', 'textarea'], ['icon', 'Icon']]], ['accessibility', 'Accessibility', [['name', 'Name'], ['note', 'Note', 'textarea'], ['icon', 'Icon']]], ['hoursData', 'Hours', [['label', 'Label'], ['val', 'Value']]], ['faqs', 'FAQs', [['q', 'Question', 'textarea'], ['a', 'Answer', 'textarea']]]]
    },
    secondaryHospital: {
      title: 'Hospital profile', description: 'Edit specialist and teaching hospital details.',
      scalars: [['facilityType', 'Facility type'], ['tagline', 'Tagline', 'textarea'], ['overview.heading', 'Overview heading'], ['emergency.phone', 'Emergency phone'], ['emergency.hours', 'Emergency hours'], ['emergency.ambulanceStatus', 'Ambulance status'], ['location.landmark', 'Nearby landmark'], ['location.mapUrl', 'Map URL'], ['footerNote', 'Footer note', 'textarea']],
      repeaters: [['heroBadges', 'Hero badges', [['value', 'Badge']], true], ['stats', 'Statistics', [['label', 'Label'], ['value', 'Value']]], ['overview.paragraphs', 'About paragraphs', [['value', 'Paragraph', 'textarea']], true], ['overview.facts', 'About facts', [['label', 'Label'], ['value', 'Value']]], ['overview.history', 'History paragraphs', [['value', 'Paragraph', 'textarea']], true], ['departments', 'Departments', [['id', 'ID'], ['name', 'Name'], ['icon', 'Icon'], ['cat', 'Category'], ['desc', 'Description', 'textarea'], ['head', 'Department head'], ['phone', 'Phone'], ['hours', 'Hours']]], ['services', 'Services', [['name', 'Name'], ['desc', 'Description', 'textarea'], ['icon', 'Icon']]], ['doctors', 'Doctors', [['name', 'Name'], ['title', 'Title'], ['qual', 'Qualifications'], ['dept', 'Department'], ['avail', 'Availability'], ['img', 'Image URL/path']]], ['facilities', 'Facilities', [['name', 'Name'], ['desc', 'Description', 'textarea'], ['icon', 'Icon']]], ['galleryImages', 'Gallery images', [['src', 'Image URL/path'], ['cap', 'Caption']]], ['emergency.notices', 'Emergency notices', [['value', 'Notice', 'textarea']], true], ['hoursData', 'Hours', [['label', 'Label'], ['val', 'Value'], ['em', 'Emphasis']]], ['faqs', 'FAQs', [['q', 'Question', 'textarea'], ['a', 'Answer', 'textarea']]]]
    },
    pharmacy: {
      title: 'Pharmacy profile', description: 'Edit pharmacy services, catalogue, team, checks and delivery.',
      scalars: [['facilityType', 'Facility type'], ['tagline', 'Tagline', 'textarea'], ['overview.heading', 'Overview heading'], ['delivery.available', 'Delivery availability'], ['delivery.details', 'Delivery details', 'textarea'], ['delivery.phone', 'Delivery phone'], ['delivery.pickup', 'Pickup details'], ['medicineNotice', 'Medicine notice', 'textarea'], ['location.landmark', 'Nearby landmark'], ['location.mapUrl', 'Map URL'], ['footerNote', 'Footer note', 'textarea']],
      repeaters: [['heroBadges', 'Hero badges', [['value', 'Badge']], true], ['statusItems', 'Status information', [['label', 'Label'], ['value', 'Value']]], ['overview.paragraphs', 'Overview paragraphs', [['value', 'Paragraph', 'textarea']], true], ['overview.facts', 'Overview facts', [['label', 'Label'], ['value', 'Value']]], ['services', 'Services', [['name', 'Name'], ['desc', 'Description', 'textarea'], ['icon', 'Icon']]], ['medCategories', 'Medicine categories', [['name', 'Name'], ['count', 'Count'], ['icon', 'Icon'], ['rx', 'Prescription required (yes/no)']]], ['products', 'Products', [['id', 'ID'], ['name', 'Name'], ['cat', 'Category'], ['avail', 'Availability'], ['price', 'Price'], ['desc', 'Description', 'textarea'], ['rx', 'Prescription required (yes/no)']]], ['pharmacists', 'Pharmacists', [['name', 'Name'], ['role', 'Role'], ['qual', 'Qualifications'], ['img', 'Image URL/path']]], ['healthChecks', 'Health checks', [['name', 'Name'], ['price', 'Price'], ['icon', 'Icon']]], ['delivery.areas', 'Delivery areas', [['value', 'Area']], true], ['delivery.paymentOptions', 'Payment options', [['value', 'Payment option']], true], ['hoursData', 'Hours', [['label', 'Label'], ['val', 'Value']]], ['faqs', 'FAQs', [['q', 'Question', 'textarea'], ['a', 'Answer', 'textarea']]]]
    }
  };

  function getPath(object, path) { return path.split('.').reduce(function (value, key) { return value == null ? '' : value[key]; }, object) || ''; }
  function setPath(object, path, value) { var parts = path.split('.'); var target = object; parts.slice(0, -1).forEach(function (key) { target[key] = target[key] || {}; target = target[key]; }); target[parts[parts.length - 1]] = value; }
  function profileInput(label, type, value, path) {
    var wrapper = document.createElement('label'); wrapper.textContent = label;
    var input = document.createElement(type === 'textarea' ? 'textarea' : 'input'); input.value = value == null ? '' : (Array.isArray(value) ? value.join(', ') : value); input.dataset.profilePath = path; input.rows = type === 'textarea' ? 3 : undefined; wrapper.appendChild(input); return wrapper;
  }
  function renderProfileEditor(kind, profile) {
    var config = profileConfigs[kind], container = $('' + kind + '-profile-editor'); if (!container) return;
    container.innerHTML = '<div class="profile-heading"><div><h3>' + config.title + '</h3><p>' + config.description + '</p></div></div>';
    var scalarSection = document.createElement('div'); scalarSection.className = 'profile-section'; scalarSection.innerHTML = '<h4>Basic information</h4>'; var fields = document.createElement('div'); fields.className = 'profile-fields';
    config.scalars.forEach(function (definition) { fields.appendChild(profileInput(definition[1], definition[2] || 'text', getPath(profile, definition[0]), definition[0])); }); scalarSection.appendChild(fields); container.appendChild(scalarSection);
    config.repeaters.forEach(function (definition) { var section = document.createElement('div'); section.className = 'profile-section'; section.dataset.profileRepeater = definition[0]; section.innerHTML = '<h4>' + definition[1] + '</h4>'; var list = document.createElement('div'); list.className = 'profile-repeaters'; list.dataset.profileList = 'true'; section.appendChild(list); var add = document.createElement('button'); add.type = 'button'; add.className = 'button profile-add'; add.textContent = 'Add ' + definition[1].replace(/s$/, '').toLowerCase(); add.addEventListener('click', function () { addProfileItem(list, definition[2], definition[3] ? '' : {}); }); section.appendChild(add); var values = getPath(profile, definition[0]); if (Array.isArray(values)) values.forEach(function (item) { addProfileItem(list, definition[2], item); }); container.appendChild(section); });
  }
  function addProfileItem(list, fields, item) { var card = document.createElement('div'); card.className = 'profile-item'; var head = document.createElement('div'); head.className = 'profile-item-head'; var count = list.children.length + 1; head.innerHTML = '<strong>Item ' + count + '</strong>'; var remove = document.createElement('button'); remove.type = 'button'; remove.className = 'button profile-remove'; remove.textContent = 'Remove'; remove.addEventListener('click', function () { card.remove(); }); head.appendChild(remove); card.appendChild(head); var grid = document.createElement('div'); grid.className = 'profile-fields'; var primitive = !item || typeof item !== 'object'; fields.forEach(function (field) { var value = primitive ? item : item[field[0]]; if (field[0] === 'examples' || field[0] === 'benefits' || field[0] === 'services') value = Array.isArray(value) ? value.join(', ') : value; grid.appendChild(profileInput(field[1], field[2] || (field[0] === 'description' || field[0] === 'desc' || field[0] === 'detail' || field[0] === 'bio' || field[0] === 'note' || field[0] === 'a' || field[0] === 'q' ? 'textarea' : 'text'), value, primitive ? '$value' : field[0])); }); card.appendChild(grid); list.appendChild(card); }
  function readProfileEditor(kind) { var config = profileConfigs[kind], container = $(kind + '-profile-editor'), result = {}; if (!container) return result; config.scalars.forEach(function (definition) { var input = container.querySelector('[data-profile-path="' + definition[0] + '"]'); if (input) setPath(result, definition[0], input.value.trim()); }); config.repeaters.forEach(function (definition) { var section = container.querySelector('[data-profile-repeater="' + definition[0] + '"]'); var values = []; if (section) section.querySelectorAll('[data-profile-list="true"] > .profile-item').forEach(function (card) { var item = {}; card.querySelectorAll('[data-profile-path]').forEach(function (input) { var path = input.dataset.profilePath, value = input.value.trim(); if (path === '$value') { item.$value = value; return; } if (path === 'examples' || path === 'benefits' || path === 'services') value = value.split(',').map(function (part) { return part.trim(); }).filter(Boolean); if (path === 'rx') value = /^(true|yes|1)$/i.test(value); item[path] = value; }); values.push(definition[3] ? item.$value || '' : item); }); setPath(result, definition[0], values); }); return result; }
  function renderAllProfileEditors(record) {
    var active = profileKind(record);
    ['school', 'university', 'technical', 'learning'].forEach(function (kind) {
      var container = $(kind + '-profile-editor');
      if (container) container.hidden = active !== kind;
      renderProfileEditor(kind, active === kind ? (record[kind === 'school' ? 'schoolProfile' : kind === 'university' ? 'universityProfile' : kind === 'technical' ? 'technicalProfile' : 'learningProfile'] || {}) : {});
    });
    var healthWrap = $('healthcare-profile-wrap');
    var healthProfile = record.healthcareProfile || {};
    if (healthWrap) healthWrap.hidden = active !== 'healthcare';
    $('healthcare-profile-type').value = healthProfile.type || healthcareType(record);
    ['primaryCare', 'secondaryHospital', 'pharmacy'].forEach(function (kind) {
      var container = $(kind + '-profile-editor');
      if (container) container.hidden = $('healthcare-profile-type').value !== kind;
      renderProfileEditor(kind, healthProfile[kind] || {});
    });
    ['flightAgent', 'fillingStation', 'bank'].forEach(function (kind) {
      var editor = $(kind + '-profile-editor');
      if (editor) editor.hidden = active !== kind;
    });
    var templateWrap = $('navi-template-profile-wrap');
    var templateField = templateProfileFields[active];
    if (templateWrap) templateWrap.hidden = !templateField;
    if (templateField) {
      $('navi-template-profile-title').textContent = templateProfileLabels[active] + ' detail profile';
      $('navi-template-profile').value = JSON.stringify(record[templateField] || {}, null, 2);
    } else {
      $('navi-template-profile').value = '{}';
    }
  }

  function fillForm(record) {
    $('record-id').value = record._id;
    $('editor-title').textContent = 'Edit ' + (record.displayName || 'place');
    $('navi-form').querySelector('button[type="submit"]').textContent = 'Update listing';
    $('display-name').value = record.displayName || '';
    $('google-place-id').value = record.googlePlaceId || '';
    $('slug').value = record.slug || '';
    $('category').value = record.category || 'Others';
    $('subcategory').value = record.subcategory || '';
    $('area').value = record.area || 'Yola';
    $('address').value = record.address || '';
    $('postcode').value = record.postcode || '';
    $('opening-hours').value = record.openingHours || '';
    $('phone').value = record.contact && record.contact.phone ? record.contact.phone : '';
    $('email').value = record.contact && record.contact.email ? record.contact.email : '';
    $('website').value = record.contact && record.contact.website ? record.contact.website : '';
    $('image').value = record.image || record.heroImage || '';
    $('hero-image').value = record.heroImage || record.image || '';
    $('gallery-images').value = (record.galleryImages || []).join(', ');
    $('gallery-captions').value = (record.galleryCaptions || []).join(', ');
    $('menu-items').value = JSON.stringify(record.menuItems || [], null, 2);
    $('highlights').value = (record.highlights || record.tags || []).join(', ');
    $('lat').value = record.coordinates && record.coordinates.lat != null ? record.coordinates.lat : '';
    $('lng').value = record.coordinates && record.coordinates.lng != null ? record.coordinates.lng : '';
    $('record-status').value = record.status || 'draft';
    $('demo-content').checked = record.demoContent === true;
    $('generic-demo-profile').value = JSON.stringify(record.demoProfile || {}, null, 2);
    $('generic-demo-profile-wrap').hidden = record.demoContent !== true;
    $('verification-status').value = record.verificationStatus || 'unverified';
    $('rating-average').value = record.ratingAverage != null ? record.ratingAverage : 0;
    $('review-count').value = record.reviewCount != null ? record.reviewCount : 0;
    $('seed-review-required').checked = record.seedReviewRequired === true;
    $('tags').value = (record.tags || []).join(', ');
    $('services').value = (record.services || []).join(', ');
    $('description').value = record.description || '';
    $('school-profile').value = JSON.stringify(record.schoolProfile || {}, null, 2);
    $('university-profile').value = JSON.stringify(record.universityProfile || {}, null, 2);
    $('technical-profile').value = JSON.stringify(record.technicalProfile || {}, null, 2);
    $('learning-profile').value = JSON.stringify(record.learningProfile || {}, null, 2);
    $('healthcare-profile').value = JSON.stringify(record.healthcareProfile || {}, null, 2);
    $('flight-agent-profile').value = JSON.stringify(record.flightAgentProfile || {}, null, 2);
    $('filling-station-profile').value = JSON.stringify(record.fillingStationProfile || {}, null, 2);
    $('bank-profile').value = JSON.stringify(record.bankProfile || {}, null, 2);
    renderAllProfileEditors(record);
    updateSchoolPreview(record);
    updateUniversityPreview(record);
    updateTechnicalPreview(record);
    updateLearningPreview(record);
    updateHealthcarePreview(record);
    updateNavigationDetailPreview(record);
    $('delete-record').hidden = false;
  }

  function updateSchoolPreview(record) {
    var link = $('school-preview');
    var school = record || { slug: $('slug').value.trim() };
    if (!link || !isSchoolRecord(school) || !school.slug) {
      if (link) link.hidden = true;
      return;
    }
    link.href = '/components/naviinfo/details/primary-secondaryschool-details.html?id=' + encodeURIComponent(school.slug);
    link.hidden = false;
  }

  function updateUniversityPreview(record) {
    var link = $('university-preview');
    var university = record || { slug: $('slug').value.trim() };
    if (!link || !isUniversityRecord(university) || !university.slug) {
      if (link) link.hidden = true;
      return;
    }
    link.href = '/components/naviinfo/details/university-details.html?id=' + encodeURIComponent(university.slug);
    link.hidden = false;
  }

  function updateTechnicalPreview(record) {
    var link = $('technical-preview');
    var technical = record || { category: $('category').value, subcategory: $('subcategory').value, displayName: $('display-name').value, slug: $('slug').value.trim() };
    if (!link || !isTechnicalRecord(technical) || !technical.slug) {
      if (link) link.hidden = true;
      return;
    }
    link.href = '/components/naviinfo/details/technical-institution-details.html?id=' + encodeURIComponent(technical.slug);
    link.hidden = false;
  }

  function updateLearningPreview(record) {
    var link = $('learning-preview');
    var learning = record || { category: $('category').value, subcategory: $('subcategory').value, displayName: $('display-name').value, slug: $('slug').value.trim() };
    if (!link || !isLearningRecord(learning) || !learning.slug) {
      if (link) link.hidden = true;
      return;
    }
    link.href = '/components/naviinfo/details/learning-hub-details.html?id=' + encodeURIComponent(learning.slug);
    link.hidden = false;
  }

  function updateHealthcarePreview(record) {
    var link = $('healthcare-preview');
    var health = record || { category: $('category').value, subcategory: $('subcategory').value, displayName: $('display-name').value, slug: $('slug').value.trim() };
    if (!link || !isHealthcareRecord(health) || !health.slug) {
      if (link) link.hidden = true;
      return;
    }
    var type = $('healthcare-profile-type') ? $('healthcare-profile-type').value : healthcareType(health);
    var page = type === 'pharmacy' ? 'pharmacy-details.html' : type === 'secondaryHospital' ? 'secondary-healthcare-details.html' : 'primary-healthcare-details.html';
    link.href = '/components/naviinfo/details/' + page + '?id=' + encodeURIComponent(health.slug);
    link.hidden = false;
  }

  function updateNavigationDetailPreview(record) {
    var link = $('navigation-detail-preview');
    var genericLink = $('generic-demo-preview');
    var item = record || {
      category: $('category').value,
      subcategory: $('subcategory').value,
      displayName: $('display-name').value,
      slug: $('slug').value.trim()
    };
    var kind = navigationDetailType(item);
    var pages = {
      flightAgent: 'flight-agents-details.html',
      fillingStation: 'filling-stations-details.html',
      bank: 'banks-details.html',
      commercialCenter: 'commercial-center-details.html',
      church: 'church-details.html',
      mosque: 'mosque-details.html',
      judiciary: 'judiciary-details.html',
      parksRecreation: 'parks-recreation-details.html',
      eventCenter: 'event-centers.html',
      hospitality: 'hospitality-details.html',
      iconicStructure: 'iconic-structures.html',
      sportsSpa: 'sports-spa-details.html'
    };
    if (genericLink) {
      genericLink.href = '/navi/' + encodeURIComponent(item.slug || '') + '?adminPreview=1';
      genericLink.hidden = !item.slug || !(item.demoProfile || $('demo-content').checked);
    }
    if (!link || !kind || !item.slug) {
      if (link) link.hidden = true;
      return;
    }
    link.href = '/components/naviinfo/details/' + pages[kind] + '?id=' + encodeURIComponent(item.slug) + '&adminPreview=1';
    link.hidden = false;
  }

  function payload() {
    $('school-profile').value = JSON.stringify(readProfileEditor('school'));
    $('university-profile').value = JSON.stringify(readProfileEditor('university'));
    $('technical-profile').value = JSON.stringify(readProfileEditor('technical'));
    $('learning-profile').value = JSON.stringify(readProfileEditor('learning'));
    var healthcareProfile = {
      type: $('healthcare-profile-type').value,
      primaryCare: readProfileEditor('primaryCare'),
      secondaryHospital: readProfileEditor('secondaryHospital'),
      pharmacy: readProfileEditor('pharmacy')
    };
    $('healthcare-profile').value = JSON.stringify(healthcareProfile);
    var schoolProfile = {};
    var profileText = $('school-profile').value.trim();
    if (profileText) {
      schoolProfile = JSON.parse(profileText);
      if (!schoolProfile || Array.isArray(schoolProfile) || typeof schoolProfile !== 'object') {
        throw new Error('School profile must be a JSON object');
      }
    }
    var universityProfile = {};
    var universityProfileText = $('university-profile').value.trim();
    if (universityProfileText) {
      universityProfile = JSON.parse(universityProfileText);
      if (!universityProfile || Array.isArray(universityProfile) || typeof universityProfile !== 'object') {
        throw new Error('University profile must be a JSON object');
      }
    }
    var technicalProfile = {};
    var technicalProfileText = $('technical-profile').value.trim();
    if (technicalProfileText) {
      technicalProfile = JSON.parse(technicalProfileText);
      if (!technicalProfile || Array.isArray(technicalProfile) || typeof technicalProfile !== 'object') {
        throw new Error('Technical profile must be a JSON object');
      }
    }
    var learningProfile = {};
    var learningProfileText = $('learning-profile').value.trim();
    if (learningProfileText) {
      learningProfile = JSON.parse(learningProfileText);
      if (!learningProfile || Array.isArray(learningProfile) || typeof learningProfile !== 'object') {
        throw new Error('Learning profile must be a JSON object');
      }
    }
    var result = {
      displayName: $('display-name').value.trim(),
      googlePlaceId: $('google-place-id').value.trim(),
      slug: $('slug').value.trim(),
      category: $('category').value,
      subcategory: $('subcategory').value.trim(),
      area: $('area').value.trim() || 'Yola',
      address: $('address').value.trim(),
      postcode: $('postcode').value.trim(),
      description: $('description').value.trim(),
      coordinates: {
        lat: $('lat').value === '' ? null : Number($('lat').value),
        lng: $('lng').value === '' ? null : Number($('lng').value)
      },
      tags: splitList($('tags').value),
      services: splitList($('services').value),
      highlights: splitList($('highlights').value),
      openingHours: $('opening-hours').value.trim(),
      image: $('image').value.trim(),
      heroImage: $('hero-image').value.trim(),
      galleryImages: splitList($('gallery-images').value),
      galleryCaptions: splitList($('gallery-captions').value),
      menuItems: parseMenuItems($('menu-items').value),
      contact: {
        phone: $('phone').value.trim(),
        email: $('email').value.trim(),
        website: $('website').value.trim()
      },
      status: $('record-status').value,
      verificationStatus: $('verification-status').value,
      seedReviewRequired: $('seed-review-required').checked,
      ratingAverage: Number($('rating-average').value || 0),
      reviewCount: Number($('review-count').value || 0)
    };
    var record = {
      category: result.category,
      subcategory: result.subcategory,
      displayName: result.displayName,
      slug: result.slug
    };
    var active = profileKind(record);
    if (active === 'school') result.schoolProfile = schoolProfile;
    if (active === 'university') result.universityProfile = universityProfile;
    if (active === 'technical') result.technicalProfile = technicalProfile;
    if (active === 'learning') result.learningProfile = learningProfile;
    if (active === 'healthcare') result.healthcareProfile = healthcareProfile;
    if (active === 'flightAgent') result.flightAgentProfile = readJsonProfile('flight-agent-profile', 'Flight agent profile');
    if (active === 'fillingStation') result.fillingStationProfile = readJsonProfile('filling-station-profile', 'Filling station profile');
    if (active === 'bank') result.bankProfile = readJsonProfile('bank-profile', 'Bank profile');
    if (templateProfileFields[active]) {
      result[templateProfileFields[active]] = readJsonProfile('navi-template-profile', templateProfileLabels[active] + ' profile');
    }
    if ($('demo-content').checked) {
      result.demoProfile = readJsonProfile('generic-demo-profile', 'Generic demo profile');
    }
    return result;
  }

  function loadRecords(successMessage) {
    var endpoint = '/api/admin/content/navigation-places?limit=200&page=';
    function fetchPages(page, pages, records) {
      if (page > pages) return Promise.resolve(records);
      return request(endpoint + page).then(function (data) {
        if (!data || !Array.isArray(data.items)) throw new Error('The listings response was incomplete.');
        return fetchPages(page + 1, pages, records.concat(data.items));
      });
    }

    return request(endpoint + '1').then(function (data) {
      if (!data || !Array.isArray(data.items)) throw new Error('The listings response was incomplete.');
      var total = Number(data.total);
      var limit = Number(data.limit) || 200;
      var pageCount = Number.isFinite(total) && total >= 0 ? Math.ceil(total / limit) : 1;
      return fetchPages(2, pageCount, data.items);
    }).then(function (records) {
      state.records = records;
      if (state.selected) {
        state.selected = records.find(function (record) { return record._id === state.selected._id; }) || null;
      }
      populateCategoryOptions();
      renderRecords();
      status(successMessage || 'Loaded ' + state.records.length + ' listings.', 'success');
    });
  }

  function googlePlaceQuery(record) {
    return [
      record.displayName,
      record.address,
      record.area,
      'Yola, Adamawa State, Nigeria'
    ].filter(Boolean).join(', ');
  }

  function googlePlacesLibrary() {
    if (typeof window.ensureGoogleMapsSDK !== 'function') {
      return Promise.reject(new Error('Google Maps loader is unavailable.'));
    }
    return window.ensureGoogleMapsSDK().then(function () {
      if (!window.google || !window.google.maps || typeof window.google.maps.importLibrary !== 'function') {
        throw new Error('Google Places is unavailable in this browser.');
      }
      return window.google.maps.importLibrary('places');
    }).then(function (places) {
      if (!places.Place || typeof places.Place.searchByText !== 'function') {
        throw new Error('Google Places text search is unavailable.');
      }
      return places.Place;
    });
  }

  function googlePlacesFailureMessage(error) {
    var message = String(error && (error.message || error) || '');
    if (/PERMISSION_DENIED|REQUEST_DENIED/i.test(message)) {
      return 'Google denied Places text search. Enable Places API (New) for the configured Maps project and check billing and API-key restrictions.';
    }
    return window.YolaGoogleMaps && window.YolaGoogleMaps.safeErrorMessage
      ? window.YolaGoogleMaps.safeErrorMessage(error)
      : message || 'Google Places matching failed.';
  }

  function isEligibleForPlaceMatch(record) {
    return record && !String(record.googlePlaceId || '').trim() &&
      record.demoContent !== true && record.seedReviewRequired !== true &&
      ['rejected', 'suspended'].indexOf(record.status) === -1;
  }

  function searchGooglePlaceIdMatches(records, Place) {
    var pending = records.filter(isEligibleForPlaceMatch);
    var assignedIds = new Set(state.records.map(function (record) {
      return String(record.googlePlaceId || '').trim();
    }).filter(Boolean));
    var matches = [];
    var unmatched = 0;

    function searchNext(index) {
      if (index >= pending.length) return Promise.resolve({ matches: matches, unmatched: unmatched });
      var record = pending[index];
      status('Searching Google Places ' + (index + 1) + ' of ' + pending.length + ': ' + record.displayName, 'info');
      var rawLat = record.coordinates && record.coordinates.lat;
      var rawLng = record.coordinates && record.coordinates.lng;
      var lat = Number(rawLat);
      var lng = Number(rawLng);
      var validCoordinates = rawLat !== null && rawLat !== undefined && rawLat !== '' &&
        rawLng !== null && rawLng !== undefined && rawLng !== '' &&
        Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
        Number.isFinite(lng) && lng >= -180 && lng <= 180;
      var center = validCoordinates ? { lat: lat, lng: lng } : { lat: 9.2035, lng: 12.4954 };
      return Place.searchByText({
        textQuery: googlePlaceQuery(record),
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'types'],
        locationBias: {
          center: new google.maps.LatLng(center.lat, center.lng),
          radius: validCoordinates ? 5000 : 20000
        },
        maxResultCount: 5,
        region: 'ng'
      }).then(function (response) {
        var match = window.NaviGooglePlaceMatching.chooseGooglePlaceMatch(
          record,
          response && response.places,
          assignedIds
        );
        if (match) {
          assignedIds.add(match.id);
          matches.push({ record: record, googlePlaceId: match.id });
        } else {
          unmatched++;
        }
        return new Promise(function (resolve) {
          window.setTimeout(resolve, 200);
        }).then(function () {
          return searchNext(index + 1);
        });
      });
    }

    return searchNext(0).then(function (result) {
      return {
        matches: result.matches,
        unmatched: result.unmatched,
        skipped: records.length - pending.length
      };
    });
  }

  function updatePlaceGoogleId(match) {
    return request('/api/admin/content/navigation-places/' + encodeURIComponent(match.record._id) + '/google-place-id', {
      method: 'PATCH',
      body: JSON.stringify({ googlePlaceId: match.googlePlaceId })
    }).then(function () {
      return { saved: true };
    });
  }

  function restoreSelectedRecord(recordId) {
    var record = recordId && state.records.find(function (item) { return item._id === recordId; });
    if (record) {
      state.selected = record;
      fillForm(record);
    } else {
      clearForm();
    }
    renderRecords();
  }

  $('match-google-place-ids').addEventListener('click', function () {
    var eligible = state.records.filter(isEligibleForPlaceMatch);
    if (!eligible.length) {
      status('There are no eligible listings missing Google Place IDs.', 'success');
      return;
    }
    if (!window.confirm(
      'Search Google Places for up to ' + eligible.length +
      ' listings and save only clear, unique matches? Google API usage may incur charges.'
    )) return;

    var button = $('match-google-place-ids');
    var selectedId = state.selected && state.selected._id;
    button.disabled = true;
    googlePlacesLibrary()
      .then(function (Place) {
        return searchGooglePlaceIdMatches(eligible, Place);
      })
      .then(function (result) {
        var saved = 0;
        var skipped = result.skipped;
        var failures = [];
        function saveNext(index) {
          if (index >= result.matches.length) return Promise.resolve();
          var match = result.matches[index];
          status('Saving Google Place IDs ' + (index + 1) + ' of ' + result.matches.length + ': ' + match.record.displayName, 'info');
          return updatePlaceGoogleId(match).then(function (outcome) {
            if (outcome.saved) saved++;
            else skipped++;
          }).catch(function (error) {
            failures.push({ name: match.record.displayName, error: error.message });
          }).then(function () {
            return saveNext(index + 1);
          });
        }
        return saveNext(0).then(function () {
          return loadRecords().then(function () {
            restoreSelectedRecord(selectedId);
            var summary = 'Saved ' + saved + ' Google Place IDs. ' + result.unmatched +
              ' listings had no clear unique match; ' + skipped + ' were skipped.';
            if (failures.length) {
              summary += ' ' + failures.length + ' updates failed: ' + failures.slice(0, 5).map(function (failure) {
                return failure.name + ' (' + failure.error + ')';
              }).join('; ');
              status(summary, 'error');
            } else {
              status(summary, 'success');
            }
          });
        });
      })
      .catch(function (error) {
        restoreSelectedRecord(selectedId);
        status('Google Place ID matching did not complete: ' + googlePlacesFailureMessage(error), 'error');
      })
      .finally(function () {
        button.disabled = false;
      });
  });

  $('approve-pending').addEventListener('click', function () {
    var pending = state.records.filter(function (record) { return record.status === 'pending'; });
    if (!pending.length) {
      status('There are no pending listings to approve.', 'success');
      return;
    }

    if (!window.confirm('Publish ' + pending.length + ' pending listings?')) return;

    var button = $('approve-pending');
    button.disabled = true;
    status('Reviewing ' + pending.length + ' pending listings…', 'info');
    Promise.all(pending.map(function (record) {
      return request('/api/admin/content/navigation-places/' + encodeURIComponent(record._id) + '/moderation', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'published' })
      }).then(function () {
        return { record: record, error: null };
      }, function (error) {
        return { record: record, error: error };
      });
    })).then(function (results) {
      var approved = results.filter(function (result) { return !result.error; }).length;
      var failures = results.filter(function (result) { return result.error; });
      var summary = 'Approved ' + approved + ' of ' + pending.length + ' pending listings.';
      if (failures.length) {
        summary += ' Could not publish: ' + failures.map(function (result) {
          return result.record.displayName + ' (' + result.error.message + ')';
        }).join('; ');
      }
      return loadRecords(summary);
    }).catch(function (error) {
      status(friendlyError(error, 'publish the pending listings'), 'error');
    }).finally(function () {
      button.disabled = false;
    });
  });

  $('publish-demo-profiles').addEventListener('click', function () {
    if (!window.confirm('Publish all prepared Navi demo profiles? They will be visibly labeled as demo content and remain unverified.')) return;
    var button = $('publish-demo-profiles');
    button.disabled = true;
    status('Publishing labeled demo profiles...', '');
    request('/api/admin/content/navigation-places/publish-demos', {
      method: 'POST',
      body: JSON.stringify({})
    }).then(function (data) {
      return loadRecords(data.message + ' Published: ' + data.published + '. Verification remains unverified.');
    }).catch(function (error) {
      status(friendlyError(error, 'publish the demo listings'), 'error');
    }).finally(function () {
      button.disabled = false;
    });
  });

  $('new-record').addEventListener('click', function () {
    clearForm();
    renderRecords();
  });

  $('reset-form').addEventListener('click', function () {
    if (state.selected) {
      fillForm(state.selected);
    } else {
      clearForm();
    }
  });

  $('status-filter').addEventListener('change', renderRecords);
  $('record-search').addEventListener('input', renderRecords);

  $('navi-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var id = $('record-id').value;
    var body;
    try {
      body = payload();
    } catch (error) {
      status(error.message, 'error');
      return;
    }

    var saveButton = $('navi-form').querySelector('button[type="submit"]');
    saveButton.disabled = true;
    status(id ? 'Updating listing…' : 'Creating listing…', 'info');
    request(id ? '/api/admin/content/navigation-places/' + encodeURIComponent(id) : '/api/admin/content/navigation-places', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(body)
    }).then(function () {
      status('Listing saved successfully.', 'success');
      return loadRecords().then(function () {
        status('Listing saved successfully.', 'success');
      }, function () {
        status('Listing saved, but the listings could not refresh. Reload the page to confirm the latest information.', 'error');
      });
    }).catch(function (error) {
      status(friendlyError(error, id ? 'update this listing' : 'create this listing'), 'error');
    }).finally(function () {
      saveButton.disabled = false;
    });
  });

  function updatePreviewFromForm() {
    var record = { category: $('category').value, subcategory: $('subcategory').value, displayName: $('display-name').value, slug: $('slug').value.trim() };
    updateSchoolPreview(record);
    updateUniversityPreview(record);
    updateTechnicalPreview(record);
    updateLearningPreview(record);
    updateHealthcarePreview(record);
    updateNavigationDetailPreview(record);
    if (!$('record-id').value) renderAllProfileEditors(record);
  }

  $('slug').addEventListener('input', updatePreviewFromForm);
  $('category').addEventListener('change', function () {
    updatePreviewFromForm();
    if (!$('record-id').value) {
      var draft = { category: $('category').value, subcategory: $('subcategory').value, displayName: $('display-name').value };
      if (isHealthcareRecord(draft)) draft.healthcareProfile = { type: healthcareType(draft) };
      renderAllProfileEditors(draft);
    }
  });
  $('subcategory').addEventListener('input', updatePreviewFromForm);
  $('display-name').addEventListener('input', updatePreviewFromForm);
  $('healthcare-profile-type').addEventListener('change', function () {
    ['primaryCare', 'secondaryHospital', 'pharmacy'].forEach(function (kind) {
      $(kind + '-profile-editor').hidden = $('healthcare-profile-type').value !== kind;
    });
    updateHealthcarePreview();
  });

  $('delete-record').addEventListener('click', function () {
    var id = $('record-id').value;
    var name = $('display-name').value.trim() || 'this navigation place';
    if (!id || !window.confirm('Permanently delete "' + name + '"? This cannot be undone.')) return;

    var button = $('delete-record');
    button.disabled = true;
    status('Deleting listing…', 'info');
    request('/api/admin/content/navigation-places/' + encodeURIComponent(id), { method: 'DELETE' })
      .then(function () {
        clearForm();
        return loadRecords().then(function () {
          status('Listing deleted successfully.', 'success');
        }, function () {
          status('Listing deleted, but the listings could not refresh. Reload the page to confirm the latest information.', 'error');
        });
      })
      .catch(function (error) {
        status(friendlyError(error, 'delete this listing'), 'error');
      })
      .finally(function () {
        button.disabled = false;
      });
  });

  attachImageUploader('image-upload', function (uploads) { $('image').value = uploads[0].url; });
  attachImageUploader('hero-image-upload', function (uploads) { $('hero-image').value = uploads[0].url; });
  attachImageUploader('gallery-images-upload', function (uploads) {
    $('gallery-images').value = splitList($('gallery-images').value).concat(uploads.map(function (upload) { return upload.url; })).join(', ');
  }, true);

  if (window.NipostPostcode) {
    window.NipostPostcode.attach($('postcode'), $('postcode-suggestions'), {
      onStatus: function (message) { status(message, 'info'); },
      onApply: function (location) {
        $('postcode').value = location.postcode;
        if (!$('address').value.trim() && location.address) $('address').value = location.address;
        if (location.locality) $('area').value = location.locality;
        status('Postcode selected. Review address and area before saving.', 'success');
      }
    });
  }

  loadRecords().catch(function (error) {
    $('records-count').textContent = 'Listings unavailable';
    $('records').innerHTML = '<p class="muted">Listings could not be loaded. Check your admin access and try reloading.</p>';
    var message = error.message === 'Content administrator access required'
      ? 'This account is signed in but is not a content-admin. Sign out and use the account created at /admin/setup.html, or ask an existing admin to promote this account.'
      : error.message + '. Sign in with a content-admin account first.';
    status(message, 'error');
  });
}());
