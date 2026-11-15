(function (window, document) {
  'use strict';

  function getApiBase() {
    return typeof window.getApiBase === 'function' ? window.getApiBase() : (window.API_BASE || '');
  }

  function attach(input, list, options) {
    if (!input || !list) return;
    options = options || {};
    var timer = null;
    var controller = null;
    var selectedCode = '';

    function clearList() {
      list.replaceChildren();
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
    }

    function item(label, className) {
      var li = document.createElement('li');
      li.className = className || 'suggestion-item';
      li.setAttribute('role', 'option');
      li.textContent = label;
      return li;
    }

    function showMessage(message) {
      clearList();
      var li = item(message, 'suggestion-item');
      li.setAttribute('role', 'status');
      list.appendChild(li);
      list.hidden = false;
    }

    async function lookup(code) {
      if (controller) controller.abort();
      controller = new AbortController();
      selectedCode = code;
      showMessage('Looking up postcode…');
      try {
        var response = await fetch(getApiBase() + '/api/nipost/lookup?code=' + encodeURIComponent(code) + '&level=' + (options.level || 2), {
          credentials: 'include',
          signal: controller.signal
        });
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) throw new Error(data.error && data.error.message || data.error || 'Postcode lookup is unavailable.');
        var result = data.data || {};
        if (result.valid !== true) throw new Error('NIPOST did not confirm this postcode as valid.');

        var address = result.recent_house_address && result.recent_house_address.recent || '';
        var administrative = result.administrative_address || {};
        var locality = administrative.locality_name || '';
        var summary = [address, locality, administrative.lga_name, administrative.state_name].filter(Boolean).join(', ');
        var li = document.createElement('li');
        li.className = 'suggestion-item nipost-confirmation';
        li.setAttribute('role', 'option');
        var text = document.createElement('span');
        text.textContent = summary || 'Postcode is valid. Confirm to use it.';
        var confirm = document.createElement('button');
        confirm.type = 'button';
        confirm.className = 'nipost-confirm-button';
        confirm.textContent = options.confirmLabel || 'Use this location';
        confirm.addEventListener('click', function () {
          if (selectedCode !== code) return;
          if (typeof options.onApply === 'function') {
            options.onApply({
              postcode: result.postcode || code,
              address: address,
              locality: locality,
              state: administrative.state_name || '',
              lga: administrative.lga_name || ''
            });
          }
          clearList();
          if (typeof options.onStatus === 'function') options.onStatus('Postcode location selected.');
        });
        li.appendChild(text);
        li.appendChild(confirm);
        list.replaceChildren(li);
        list.hidden = false;
        input.setAttribute('aria-expanded', 'true');
      } catch (error) {
        if (error.name === 'AbortError') return;
        showMessage(error.message || 'Postcode lookup failed. You can continue with manual address entry.');
        if (typeof options.onStatus === 'function') options.onStatus(error.message || 'Postcode lookup failed.');
      }
    }

    async function search(query) {
      if (controller) controller.abort();
      controller = new AbortController();
      try {
        var response = await fetch(getApiBase() + '/api/nipost/search/autocomplete?q=' + encodeURIComponent(query), {
          credentials: 'include',
          signal: controller.signal
        });
        var data = await response.json().catch(function () { return {}; });
        if (!response.ok) throw new Error(data.error && data.error.message || data.error || 'Postcode suggestions are unavailable.');
        var suggestions = data.data && Array.isArray(data.data.suggestions) ? data.data.suggestions : [];
        list.replaceChildren();
        suggestions.forEach(function (suggestion) {
          if (!suggestion || !suggestion.code) return;
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'suggestion-item';
          button.setAttribute('role', 'option');
          button.textContent = suggestion.label || suggestion.code;
          button.addEventListener('click', function () {
            input.value = suggestion.code;
            lookup(suggestion.code);
          });
          var li = document.createElement('li');
          li.appendChild(button);
          list.appendChild(li);
        });
        if (!list.children.length) {
          showMessage('No postcode suggestions. You can still enter an address manually.');
          return;
        }
        list.hidden = false;
        input.setAttribute('aria-expanded', 'true');
      } catch (error) {
        if (error.name === 'AbortError') return;
        showMessage(error.message || 'Postcode suggestions are unavailable. Continue with manual address entry.');
        if (typeof options.onStatus === 'function') options.onStatus(error.message || 'Postcode suggestions are unavailable.');
      }
    }

    input.setAttribute('aria-autocomplete', 'list');
    input.addEventListener('input', function () {
      selectedCode = '';
      if (controller) controller.abort();
      window.clearTimeout(timer);
      var query = input.value.trim();
      if (query.length < 2) {
        clearList();
        return;
      }
      timer = window.setTimeout(function () { search(query); }, 300);
    });
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') clearList();
      if (event.key === 'Enter' && input.value.trim()) {
        event.preventDefault();
        lookup(input.value.trim());
      }
    });
    input.addEventListener('blur', function () {
      window.setTimeout(clearList, 250);
    });
  }

  window.NipostPostcode = { attach: attach };
})(window, document);
