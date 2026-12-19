
// Load common AI utilities first
if (!window.commonAILoaded) {
  const script = document.createElement('script');
    script.src = 'scripts/commonAI.js';
  script.onload = () => { window.commonAILoaded = true; };
  document.head.appendChild(script);
}

// Robust navbar loader (fallback if not defined in commonAI)
window.ensureNavbarLoaded = window.ensureNavbarLoaded || function(cb) {
  if (typeof window.renderNavbar === 'function') {
    window.renderNavbar();
    if (cb) cb();
  } else if (window.Navbar && typeof window.Navbar.render === 'function') {
    window.Navbar.render();
    if (cb) cb();
  } else {
    console.warn('Navbar not yet available, deferring render');
    if (cb) cb();
  }
};

function safeGoogleMapsError(error) {
  return window.YolaGoogleMaps.safeErrorMessage(error);
}

// Register the section initialization
if (typeof window.registerSectionInit === 'function' && typeof window.initNaviInfo === 'function') {
    window.registerSectionInit('naviinfo', window.initNaviInfo);
} else {
    // If registration function isn't available yet, wait for it
    window.addEventListener('load', () => {
        if (typeof window.registerSectionInit === 'function' && typeof window.initNaviInfo === 'function') {
            window.registerSectionInit('naviinfo', window.initNaviInfo);
        }
    });
}



window.renderSection = function() {
  ensureNavbarLoaded();
  if (!document.getElementById('global-css')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'styles/global.css';
    link.id = 'global-css';
    document.head.appendChild(link);
  }

  function initExpandableCardSections() {
    const groups = document.querySelectorAll('.section3[data-category]');
    groups.forEach((group) => {
      const container = group.querySelector('.section4-container');
      if (!container) return;
      const cards = Array.from(container.querySelectorAll('.section4'));
      let button = group.querySelector('.see-all');
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'see-all';
        button.hidden = true;
        const header = group.querySelector('.section3-head');
        if (header) header.appendChild(button);
        else container.insertAdjacentElement('beforebegin', button);
      }

      button._naviCards = cards;
      button._naviExpanded = false;
      const updateState = () => {
        const expanded = button._naviExpanded;
        const currentCards = button._naviCards;
        currentCards.forEach((card, index) => {
          const visible = card.dataset.inlineFallbackHidden !== 'true' && (expanded || index < 3);
          card.hidden = !visible;
          card.classList.toggle('hiding', !visible);
          card.classList.toggle('showing', visible);
        });

        button.hidden = currentCards.length <= 3;
        button.textContent = expanded ? 'Show less' : 'See all (' + currentCards.length + ')';
        button.setAttribute('aria-expanded', String(expanded));
      };

      if (cards.length <= 3) {
        updateState();
        return;
      }

      if (button.dataset.naviExpandableBound !== 'true') {
        button.dataset.naviExpandableBound = 'true';
        button.addEventListener('click', () => {
          button._naviExpanded = !button._naviExpanded;
          updateState();
        });
      }
      updateState();
    });
  }

    return fetch('templates/navi.html').then(r => r.text()).then(html => {
    document.getElementById('main-content').innerHTML = html;
      const section = document.querySelector('.info-section');
      const naviDirectoryCardsEnabled = section && section.dataset.naviDirectoryCards !== 'hibernated';
      if (naviDirectoryCardsEnabled) {
        document.querySelectorAll('.section3[data-category]').forEach((group) => {
          if (group.querySelector('.section4-container')) {
            group.dataset.databaseBacked = 'true';
          }
        });
        if (window.setupInlineOfflineCardFallback) {
          window.setupInlineOfflineCardFallback();
        }
    }

      const naviDirectoryLoad = naviDirectoryCardsEnabled && window.loadNaviDirectory
        ? window.loadNaviDirectory()
        : Promise.resolve(false);
      return naviDirectoryLoad.then(function () {
        if (naviDirectoryCardsEnabled) {
          initExpandableCardSections();
          if (window.setupInlineOfflineCardFallback) {
            window.setupInlineOfflineCardFallback();
          }
        }
      if (typeof window.initializeSearchHandlers === 'function') window.initializeSearchHandlers();
      if (typeof window.initYolaGoogleMap === 'function') window.initYolaGoogleMap();

        if (naviDirectoryCardsEnabled && 'IntersectionObserver' in window) {
        const revealCards = document.querySelectorAll('.section4');
        let lastScrollY = window.scrollY || document.documentElement.scrollTop || 0;
        let scrollDirection = 'down';

        window.addEventListener('scroll', () => {
          const currentY = window.scrollY || document.documentElement.scrollTop || 0;
          if (currentY > lastScrollY) {
            scrollDirection = 'down';
          } else if (currentY < lastScrollY) {
            scrollDirection = 'up';
          }
          lastScrollY = currentY;
        }, { passive: true });

        if (revealCards.length) {
          const cardObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
              if (entry.isIntersecting) {
                entry.target.classList.remove('hiding');
                entry.target.classList.add('showing');
                if (scrollDirection === 'up') {
                  entry.target.classList.add('instant');
                  requestAnimationFrame(() => entry.target.classList.remove('instant'));
                }
              } else if (scrollDirection === 'down') {
                entry.target.classList.add('hiding');
                entry.target.classList.remove('showing');
              }
            });
          }, { threshold: 0.2, rootMargin: '100px 0px' });
          revealCards.forEach(card => cardObserver.observe(card));
        }
      }
    });
  }).catch(err => {
    console.error('Failed to load navi template:', err);
    document.getElementById('main-content').innerHTML = '<p>Failed to load content.</p>';
  });
}



/* ============================================================
   Yola AI Info Hub — Map explorer
   Pure JavaScript, Google Maps JavaScript API + Places (New)
   ============================================================ */

/* ------------------------------------------------------------
   1. PASTE YOUR GOOGLE MAPS API KEY HERE
   Enable: Maps JavaScript API, Places API (New),
           Geocoding API, Directions API
    Restrict the key by HTTP referrer to your own domain.
   ------------------------------------------------------------ */
;(function () {
    'use strict';

    /* --------------------------------------------------------
       Config
       -------------------------------------------------------- */
    var DEFAULT_CENTER = { lat: 9.2035, lng: 12.4954 }; // Yola, Adamawa State
    var DEFAULT_ZOOM = 13;
    var MIN_ZOOM = 7;
    var MAX_ZOOM = 21;

    var MAP_STYLE = [
        { elementType: 'geometry', stylers: [{ color: '#f6f2e4' }] },
        { elementType: 'labels.text.fill', stylers: [{ color: '#3d4d47' }] },
        { elementType: 'labels.text.stroke', stylers: [{ color: '#ffffff' }] },
        { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#c9a84c' }] },
        { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#eef0dd' }] },
        { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'on' }] },
        { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#3d4d47' }] },
        { featureType: 'poi', elementType: 'labels.icon', stylers: [{ visibility: 'on' }] },
        { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#d6e7d4' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
        { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#fdf7e6' }] },
        { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#f0d78c' }] },
        { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#c9a84c' }] },
        { featureType: 'transit.line', elementType: 'geometry', stylers: [{ color: '#cfe0d8' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17997a' }] },
        { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#04322a' }] }
    ];

    var COLORS = {
        emerald: '#064e3b',
        emeraldLight: '#17997a',
        gold: '#c9a84c',
        cream: '#f5f0e0'
    };

    var EXPLORER_CATEGORIES = {
        accommodation: {
            label: 'Accommodation and Hospitality', legacy: ['Hotels'],
            subcategories: 'Hotels|Motels|Guest houses|Lodges|Resorts|Hostels|Serviced apartments|Short-let apartments|Bed and breakfast|Camping grounds|Conference hotels'
        },
        healthcare: {
            label: 'Healthcare and Medical Services', legacy: ['Health', 'Laboratories'],
            subcategories: 'General hospitals|Specialist hospitals|Teaching hospitals|Primary healthcare centres|Clinics|Medical laboratories|Pharmacies and chemists|Dental clinics|Eye clinics|Maternity centres|Diagnostic centres|Rehabilitation centres|Ambulance stations|Veterinary hospitals|Blood banks|Mental health centres'
        },
        shopping: {
            label: 'Commercial Centres and Shopping', legacy: ['Commercial_centers'],
            subcategories: 'Shopping malls|Commercial centres|Markets|Supermarkets|Departmental stores|Grocery stores|Wholesale markets|Retail shops|Boutiques|Electronics stores|Furniture stores|Building material stores|Agricultural supply stores|Shopping plazas|Business districts|Trade centres|Warehouses'
        },
        recreation: {
            label: 'Recreation, Entertainment and Leisure', legacy: ['Parks', 'Event centers', 'Sports'],
            subcategories: 'Recreation centres|Parks|Gardens|Amusement parks|Cinemas|Sports complexes|Stadiums|Football fields|Swimming pools|Fitness centres|Gyms|Nightclubs|Event centres|Playgrounds|Tourist attractions|Museums|Art galleries|Zoos|Resorts|Waterfront areas|Cultural centres'
        },
        education: {
            label: 'Educational Institutions', legacy: ['Educational'],
            subcategories: 'Universities|Colleges of education|Polytechnics|Colleges of technology|Secondary schools|Primary schools|Nursery and kindergarten schools|Technical and vocational schools|Islamic schools|Qur\'anic schools|Madrasas|Libraries|Research institutes|Training centres|Computer schools|Language schools|Examination centres|Tutorial centres|Special education schools'
        },
        religion: {
            label: 'Religious Institutions', legacy: ['Religious centers'],
            subcategories: 'Mosques|Churches|Cathedrals|Islamic centres|Qur\'anic learning centres|Religious schools|Monasteries|Convents|Religious headquarters|Prayer grounds|Cemeteries|Graveyards|Shrines'
        },
        transportation: {
            label: 'Transportation and Mobility', legacy: ['Agents', 'Flights', 'Filling_Stations'],
            subcategories: 'Airports|Airstrips|Bus stations|Motor parks|Taxi stands|Train stations|Railway terminals|Ferry terminals|Boat stations|Car rental services|Motorcycle parks|Tricycle stands|Fuel stations|EV charging stations|Vehicle inspection centres|Driving schools|Vehicle repair workshops|Car washes|Parking lots|Highway rest stops|Transport company offices'
        },
        government: {
            label: 'Government and Public Institutions', legacy: ['Government', 'Judiciary'],
            subcategories: 'Government ministries|Government offices|Local government secretariats|State secretariats|Federal government offices|Courts|Police stations|Fire stations|Civil defence offices|Immigration offices|Customs offices|Correctional facilities|INEC offices|Public service centres|Post offices|Embassies|Consulates|National agencies|Public utility offices'
        },
        finance: {
            label: 'Financial Institutions', legacy: ['Banks'],
            subcategories: 'Commercial banks|Microfinance banks|ATM locations|POS service points|Credit unions|Insurance companies|Investment companies|Financial service offices|Bureau de Change|Loan offices|Cooperative societies'
        },
        food: {
            label: 'Food, Restaurants and Dining', legacy: ['Hotels'],
            subcategories: 'Restaurants|Fast-food outlets|Cafeterias|Local food restaurants|Hotels with restaurants|Food courts|Bakeries|Cafes|Coffee shops|Tea shops|Bars|Pubs|Ice cream shops|Juice bars|Street food vendors|Catering services'
        },
        professional: {
            label: 'Professional and Business Services', legacy: ['Judiciary', 'Commercial_centers'],
            subcategories: 'Law firms|Accounting firms|Consulting firms|IT companies|Software development companies|Marketing agencies|Advertising agencies|Printing centres|Photocopy centres|Internet cafes|Coworking spaces|Business centres|Recruitment agencies|Real estate agencies|Architects|Engineering firms|Surveyors|Secretarial services'
        },
        'real-estate': {
            label: 'Residential and Real Estate', legacy: ['Commercial_centers', 'Others'],
            subcategories: 'Residential estates|Housing estates|Apartments|Residential buildings|Gated communities|Land and property listings|Real estate developments|Student accommodation|Staff quarters|Property management offices'
        },
        agriculture: {
            label: 'Agriculture and Livestock', legacy: ['Commercial_centers'],
            subcategories: 'Agricultural markets|Livestock markets|Cattle markets|Poultry farms|Fish farms|Crop farms|Dairy farms|Agricultural cooperatives|Seed stores|Fertilizer shops|Agrochemical stores|Farm equipment dealers|Grain warehouses|Abattoirs|Slaughterhouses|Agricultural processing centres'
        },
        industrial: {
            label: 'Industrial and Manufacturing', legacy: ['Commercial_centers'],
            subcategories: 'Factories|Manufacturing plants|Industrial estates|Industrial parks|Cement plants|Textile factories|Food processing plants|Oil depots|Gas plants|Mining sites|Quarry sites|Workshops|Production facilities'
        },
        utilities: {
            label: 'Utilities and Infrastructure', legacy: ['Government', 'Others'],
            subcategories: 'Water treatment plants|Water supply facilities|Electricity substations|Power plants|Waste management centres|Recycling centres|Sewage treatment plants|Telecom towers|Internet service facilities|Public water points|Public toilets|Streetlight infrastructure'
        },
        emergency: {
            label: 'Emergency and Security Services', legacy: ['Health', 'Government'],
            subcategories: 'Police stations|Fire stations|Emergency response centres|Ambulance stations|Security company offices|Civil defence stations|Disaster management offices|Rescue centres'
        },
        personal: {
            label: 'Personal and Domestic Services', legacy: ['Others'],
            subcategories: 'Barber shops|Hair salons|Beauty salons|Spas|Tailoring shops|Laundry services|Dry cleaners|Shoe repair shops|Locksmiths|Domestic cleaning services|Photographers|Event decorators|Wedding service providers'
        },
        tourism: {
            label: 'Tourism and Cultural Heritage', legacy: ['Parks', 'Others'],
            subcategories: 'Historical monuments|Heritage sites|Tourist information centres|Cultural landmarks|Museums|Traditional palaces|Archaeological sites|National parks|Nature reserves|Waterfalls|Scenic viewpoints|Cultural villages|Historical buildings'
        },
        technology: {
            label: 'Communication and Technology', legacy: ['Others', 'Commercial_centers'],
            subcategories: 'Telecom service centres|Mobile phone shops|Computer shops|Electronics repair centres|Internet service providers|Data centres|Radio stations|Television stations|Newspaper offices|Media houses'
        },
        other: {
            label: 'Other Useful Map Categories', legacy: ['Others', 'Agents'],
            subcategories: 'Public landmarks|Street intersections|Roundabouts|Bridges|Tunnels|Bus stops|Towns and villages|Districts and neighbourhoods|Roads and highways|Rivers and lakes|Mountains and hills|Forests|Borders|Public squares|Community centres'
        }
    };

    var PLACE_TYPES = {
        'Hotels': 'hotel', 'Motels': 'motel', 'Guest houses': 'guest_house',
        'Resorts': 'resort_hotel', 'Hostels': 'hostel', 'Bed and breakfast': 'bed_and_breakfast',
        'Camping grounds': 'campground', 'General hospitals': 'hospital',
        'Specialist hospitals': 'hospital', 'Teaching hospitals': 'hospital',
        'Primary healthcare centres': 'doctor', 'Clinics': 'doctor',
        'Pharmacies and chemists': 'pharmacy', 'Dental clinics': 'dentist',
        'Eye clinics': 'doctor', 'Maternity centres': 'hospital',
        'Veterinary hospitals': 'veterinary_care', 'Shopping malls': 'shopping_mall',
        'Commercial centres': 'shopping_mall', 'Supermarkets': 'supermarket',
        'Departmental stores': 'department_store', 'Grocery stores': 'grocery_store',
        'Retail shops': 'store', 'Boutiques': 'clothing_store',
        'Electronics stores': 'electronics_store', 'Furniture stores': 'furniture_store',
        'Building material stores': 'hardware_store', 'Parks': 'park', 'Gardens': 'park',
        'Amusement parks': 'amusement_park', 'Cinemas': 'movie_theater',
        'Sports complexes': 'stadium', 'Stadiums': 'stadium', 'Fitness centres': 'gym',
        'Gyms': 'gym', 'Nightclubs': 'night_club', 'Event centres': 'event_venue',
        'Tourist attractions': 'tourist_attraction', 'Museums': 'museum',
        'Art galleries': 'art_gallery', 'Zoos': 'zoo', 'Universities': 'university',
        'Colleges of education': 'university', 'Polytechnics': 'university',
        'Secondary schools': 'secondary_school', 'Primary schools': 'primary_school',
        'Nursery and kindergarten schools': 'preschool', 'Technical and vocational schools': 'school',
        'Islamic schools': 'school', 'Qur\'anic schools': 'school', 'Madrasas': 'school',
        'Libraries': 'library', 'Mosques': 'mosque', 'Churches': 'church',
        'Cathedrals': 'church', 'Prayer grounds': 'mosque', 'Cemeteries': 'cemetery',
        'Graveyards': 'cemetery', 'Airports': 'airport', 'Airstrips': 'airport',
        'Bus stations': 'bus_station', 'Motor parks': 'bus_station',
        'Taxi stands': 'taxi_stand', 'Train stations': 'train_station',
        'Railway terminals': 'train_station', 'Car rental services': 'car_rental',
        'Fuel stations': 'gas_station', 'EV charging stations': 'electric_vehicle_charging_station',
        'Vehicle repair workshops': 'car_repair', 'Car washes': 'car_wash',
        'Parking lots': 'parking', 'Government ministries': 'government_office',
        'Government offices': 'government_office', 'Local government secretariats': 'local_government_office',
        'Courts': 'courthouse', 'Police stations': 'police', 'Fire stations': 'fire_station',
        'Post offices': 'post_office', 'Embassies': 'embassy', 'Consulates': 'embassy',
        'Commercial banks': 'bank', 'Microfinance banks': 'bank', 'ATM locations': 'atm',
        'Insurance companies': 'insurance_agency', 'Restaurants': 'restaurant',
        'Fast-food outlets': 'fast_food_restaurant', 'Cafeterias': 'cafeteria',
        'Local food restaurants': 'restaurant', 'Hotels with restaurants': 'restaurant',
        'Food courts': 'food_court', 'Bakeries': 'bakery', 'Cafes': 'cafe',
        'Coffee shops': 'coffee_shop', 'Tea shops': 'cafe', 'Bars': 'bar', 'Pubs': 'bar',
        'Ice cream shops': 'ice_cream_shop', 'Juice bars': 'juice_shop',
        'Law firms': 'lawyer', 'Accounting firms': 'accounting',
        'Real estate agencies': 'real_estate_agency', 'Residential estates': 'apartment_building',
        'Housing estates': 'apartment_building', 'Apartments': 'apartment_building',
        'Residential buildings': 'apartment_building', 'Crop farms': 'farm', 'Dairy farms': 'farm',
        'Warehouses': 'warehouse', 'Grain warehouses': 'warehouse',
        'Barber shops': 'barber_shop', 'Hair salons': 'hair_care', 'Beauty salons': 'beauty_salon',
        'Spas': 'spa', 'Tailoring shops': 'clothing_store', 'Laundry services': 'laundry',
        'Dry cleaners': 'laundry', 'Shoe repair shops': 'shoe_store', 'Locksmiths': 'locksmith',
        'Photographers': 'photographer', 'Historical monuments': 'historical_landmark',
        'Heritage sites': 'historical_landmark', 'Cultural landmarks': 'historical_landmark',
        'Traditional palaces': 'historical_landmark', 'Archaeological sites': 'museum',
        'National parks': 'park', 'Nature reserves': 'park', 'Scenic viewpoints': 'tourist_attraction',
        'Historical buildings': 'historical_landmark', 'Mobile phone shops': 'electronics_store',
        'Computer shops': 'electronics_store', 'Electronics repair centres': 'electronics_store',
        'Bus stops': 'bus_station', 'Forests': 'park', 'Public squares': 'park'
    };

    window.naviLegacyCategoryMap = {};
    Object.keys(EXPLORER_CATEGORIES).forEach(function (key) {
        window.naviLegacyCategoryMap[key] = EXPLORER_CATEGORIES[key].legacy;
    });

    /* --------------------------------------------------------
       State
       -------------------------------------------------------- */
    var map = null;
    var placeApi = null;
    var placesLibrary = null;
    var routeApi = null;
    var AdvancedMarkerElement = null;
    var routePolylines = [];
    var resultMarkers = [];
    var userLocationMarker = null;
    var infoWindow = null;

    var PLACES_PAGE_SIZE = 12;
    var travelMode = 'DRIVING';
    var selectedExplorerCategory = 'all';
    var selectedExplorerSubcategory = null;
    var explorerSearchMode = 'nearby';
    var openNowOnly = false;
    var explorerRequestId = 0;
    var allPlaceResults = [];
    var localPlaceRecords = new Map();
    var localDirectoryPromise = null;
    var activeExplorerPlace = null;
    var routeRequestId = 0;
    var origin = null;      // { lat, lng, label }
    var destination = null; // { lat, lng, label }
    var lastResults = [];
    var toastTimer = null;
    var sessionToken = null;

    /* --------------------------------------------------------
       Tiny DOM helpers
       -------------------------------------------------------- */
    function $(id) { return document.getElementById(id); }
    function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }
    function show(el) { if (el) el.hidden = false; }
    function hide(el) { if (el) el.hidden = true; }

    function toast(message) {
        var el = $('mapToast');
        if (!el) return;
        el.textContent = message;
        show(el);
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { hide(el); }, 3600);
    }

    function showToast(message) {
      toast(message);
    }

    function debounce(fn, wait) {
        var t;
        return function () {
            var args = arguments, ctx = this;
            clearTimeout(t);
            t = setTimeout(function () { fn.apply(ctx, args); }, wait);
        };
    }

    /* --------------------------------------------------------
       Bootstrapping the Maps JS API
       -------------------------------------------------------- */
    function showOverlay(title, text) {
        var overlay = $('mapOverlay');
        if (!overlay) return;
        if (title) $('overlayTitle').textContent = title;
        if (text) $('overlayText').textContent = text;
        show(overlay);
        hide($('mapLoader'));
    }

    function loadMapsApi() {
        if (!window.YolaGoogleMaps || typeof window.YolaGoogleMaps.load !== 'function') {
            showOverlay('Map failed to load', 'The shared Google Maps loader is unavailable.');
            return;
        }
        window.YolaGoogleMaps.load()
            .then(initMap)
            .catch(function (error) {
                showOverlay('Map failed to load', error.message || 'Google Maps is unavailable.');
            });
    }

    /* --------------------------------------------------------
       Map init
       -------------------------------------------------------- */
    async function initMap() {
        var el = $('map');
        if (!el) return;

        var libraries = await Promise.all([
            google.maps.importLibrary('maps'),
            google.maps.importLibrary('places'),
            google.maps.importLibrary('routes'),
            google.maps.importLibrary('marker')
        ]);
        var mapsLibrary = libraries[0];
        placesLibrary = libraries[1];
        routeApi = libraries[2].Route;
        AdvancedMarkerElement = libraries[3].AdvancedMarkerElement;
        placeApi = placesLibrary.Place;

        map = new mapsLibrary.Map(el, {
            center: DEFAULT_CENTER,
            zoom: DEFAULT_ZOOM,
            minZoom: MIN_ZOOM,
            maxZoom: MAX_ZOOM,
            mapTypeId: 'hybrid',
            mapId: 'DEMO_MAP_ID',
            disableDefaultUI: false,
            mapTypeControl: true,
            zoomControl: true,
            streetViewControl: true,
            fullscreenControl: true,
            scaleControl: true,
            gestureHandling: 'greedy',
            clickableIcons: true
        });

        infoWindow = new mapsLibrary.InfoWindow({
            headerDisabled: true
        });

        hide($('mapLoader'));

        // Click anywhere -> reverse geocode and set destination
        map.addListener('click', function (e) {
            if (e.placeId) {
                e.stop();
                fetchPlaceDetails(e.placeId);
                return;
            }
            handleMapClick(e.latLng);
        });

        toast('Google map ready. Search or choose a Google Maps category.');
        applyPendingAiRoute();
    }

    /* --------------------------------------------------------
       Autocomplete (Places API New with legacy fallback)
       -------------------------------------------------------- */
    function newSessionToken() {
        try {
            if (placesLibrary && placesLibrary.AutocompleteSessionToken) {
                sessionToken = new placesLibrary.AutocompleteSessionToken();
            }
        } catch (err) { sessionToken = null; }
        return sessionToken;
    }

    function fetchSuggestions(text, callback) {
        if (!text || text.length < 2 || !placesLibrary || !placesLibrary.AutocompleteSuggestion) {
            callback([]);
            return;
        }

        var request = {
            input: text,
            sessionToken: sessionToken || newSessionToken(),
            region: 'ng',
            locationBias: {
                center: map ? map.getCenter() : DEFAULT_CENTER,
                radius: 40000
            }
        };
        placesLibrary.AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
            .then(function (res) {
                var list = (res && res.suggestions ? res.suggestions : []).map(function (suggestion) {
                    var prediction = suggestion.placePrediction;
                    if (!prediction) return null;
                    return {
                        id: prediction.placeId,
                        main: prediction.mainText ? prediction.mainText.text : (prediction.text ? prediction.text.text : ''),
                        sub: prediction.secondaryText ? prediction.secondaryText.text : '',
                        raw: prediction
                    };
                }).filter(Boolean);
                callback(list);
            })
            .catch(function (error) {
                console.error('Google Places autocomplete failed:', safeGoogleMapsError(error));
                callback([]);
            });
    }

    function renderSuggestions(listEl, inputEl, items, onPick, isNipost) {
        listEl.innerHTML = '';
        if (!items.length) {
            hide(listEl);
            inputEl.setAttribute('aria-expanded', 'false');
            return;
        }

        items.forEach(function (item) {
            var li = document.createElement('li');
            li.className = 'suggestion-item';
            li.setAttribute('role', 'option');
            li.innerHTML = '<i class="fas fa-location-dot" aria-hidden="true"></i>' +
                '<span><span class="suggestion-main"></span>' +
                (item.sub ? '<span class="suggestion-sub"></span>' : '') + '</span>';
            li.querySelector('.suggestion-main').textContent = isNipost ? item.label : item.main;
            if (item.sub) li.querySelector('.suggestion-sub').textContent = item.sub;
            li.addEventListener('click', function () {
                hide(listEl);
                inputEl.setAttribute('aria-expanded', 'false');
                onPick(item);
            });
            listEl.appendChild(li);
        });

        show(listEl);
        inputEl.setAttribute('aria-expanded', 'true');
    }

    function attachAutocomplete(inputEl, listEl, onPick, isNipost = false, onSubmit) {
        if (!inputEl || !listEl) return;

        var handler = debounce(function () {
            if (isNipost) return; // NIPOST autocomplete is handled separately
            fetchSuggestions(inputEl.value.trim(), function (items) {
                renderSuggestions(listEl, inputEl, items, onPick);
            });
        }, 260);

        on(inputEl, 'input', handler);
        on(inputEl, 'focus', function () {
            if (listEl.children.length) show(listEl);
        });
        on(inputEl, 'keydown', function (e) {
            if (e.key === 'Escape') { hide(listEl); }
            if (e.key === 'Enter') {
                e.preventDefault();
                var first = listEl.querySelector('.suggestion-item');
                if (first) { first.click(); }
                else if (onSubmit) { onSubmit(inputEl.value.trim()); }
                else if (inputEl.id === 'mapSearchInput') { textSearch(inputEl.value.trim()); }
                else { textSearch(inputEl.value.trim()); }
            }
        });

        document.addEventListener('click', function (e) {
            if (!listEl.contains(e.target) && e.target !== inputEl) hide(listEl);
        });
    }

    /* --------------------------------------------------------
       Place details
       -------------------------------------------------------- */
    function fetchPlaceDetails(placeId, fallbackPlace, selectedPlace) {
        if (!placeApi || !placeId) return;
        var place = selectedPlace || new placeApi({ id: placeId });
        place.fetchFields({ fields: placeFields() })
            .then(function () { focusPlace(place); })
            .catch(function (error) {
                console.error('Google Places details failed:', safeGoogleMapsError(error));
                if (fallbackPlace) focusPlace(fallbackPlace);
                else toast('Could not load details for that place.');
            });
    }

    function placeFields() {
        return ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount',
            'currentOpeningHours', 'regularOpeningHours', 'nationalPhoneNumber',
            'websiteURI', 'googleMapsURI', 'types'];
    }

    function placeName(place) {
        if (!place) return 'Selected place';
        if (place.displayName) {
            if (typeof place.displayName === 'string') return place.displayName;
            if (place.displayName.text) return place.displayName.text;
        }
        if (place.name) return place.name;
        if (place.address_components && place.address_components.length) {
            var preferred = ['establishment', 'point_of_interest', 'premise', 'street_number', 'route', 'locality'];
            for (var i = 0; i < preferred.length; i++) {
                for (var j = 0; j < place.address_components.length; j++) {
                    var component = place.address_components[j];
                    if (component.types && component.types.indexOf(preferred[i]) !== -1) {
                        return component.long_name;
                    }
                }
            }
        }
        if (place.formatted_address || place.formattedAddress) {
            return (place.formatted_address || place.formattedAddress).split(',')[0];
        }
        return 'Selected place';
    }

    function placeAddress(place) {
        return place && (place.formattedAddress || place.formatted_address || place.vicinity) || '';
    }

    function placeLocation(place) {
        return place && (place.location || place.geometry && place.geometry.location) || null;
    }

    function placeMapUrl(place) {
        if (place && place.googleMapsURI) return place.googleMapsURI;
        var loc = placeLocation(place);
        if (!loc) return '';
        return 'https://www.google.com/maps/search/?api=1&query=' +
            encodeURIComponent(locationLat(loc) + ',' + locationLng(loc));
    }

    function googlePlaceId(place) {
        return place && String(place.id || place.place_id || '');
    }

    function localRecordFor(place) {
        if (place && place._yolaLocalRecord) return place._yolaLocalRecord;
        var id = googlePlaceId(place);
        return id ? localPlaceRecords.get(id) || null : null;
    }

    function restoreDuplicateDirectoryCards() {
        Array.prototype.forEach.call(
            document.querySelectorAll('.section3[data-category] article[data-google-explorer-duplicate="true"]'),
            function (card) {
                card.hidden = card.dataset.googleExplorerOriginalHidden === 'true';
                delete card.dataset.googleExplorerDuplicate;
                delete card.dataset.googleExplorerOriginalHidden;
            }
        );
    }

    function hideDuplicateDirectoryCards(records) {
        restoreDuplicateDirectoryCards();
        var slugs = new Set((records || []).map(function (record) { return record.slug; }).filter(Boolean));
        if (!slugs.size) return;
        Array.prototype.forEach.call(
            document.querySelectorAll('.section3[data-category] article[data-place-id]'),
            function (card) {
                if (!slugs.has(card.dataset.placeId)) return;
                card.dataset.googleExplorerOriginalHidden = String(card.hidden);
                card.dataset.googleExplorerDuplicate = 'true';
                card.hidden = true;
            }
        );
    }

    function apiBases() {
        if (Array.isArray(window.API_BASE_CANDIDATES) && window.API_BASE_CANDIDATES.length) {
            return window.API_BASE_CANDIDATES.slice();
        }
        return [typeof window.getApiBase === 'function' ? window.getApiBase() : (window.API_BASE || '')].filter(Boolean);
    }

    function fetchPublishedLocalRecords() {
        if (localDirectoryPromise) return localDirectoryPromise;
        var candidates = apiBases();
        var index = 0;

        function fetchFromBase(base) {
            function fetchPage(page) {
                var query = '?limit=200&page=' + page + '&view=cards';
                return fetch(base + '/api/content/navigation-places' + query, { credentials: 'include' })
                    .then(function (response) {
                        if (!response.ok) throw new Error('Local NaviInfo directory request failed');
                        return response.json();
                    })
                    .then(function (payload) {
                        if (!payload || !Array.isArray(payload.items) || !Number.isFinite(Number(payload.total))) {
                            throw new Error('Local NaviInfo directory returned an invalid response');
                        }
                        return payload;
                    });
            }

            return fetchPage(1).then(function (firstPage) {
                var records = firstPage.items.slice();
                var pageCount = Math.max(1, Math.ceil(Number(firstPage.total) / (Number(firstPage.limit) || 200)));
                function loadNext(page) {
                    if (page > pageCount) return Promise.resolve(records);
                    return fetchPage(page).then(function (result) {
                        records = records.concat(result.items);
                        return loadNext(page + 1);
                    });
                }
                return loadNext(2);
            });
        }

        function tryNext(lastError) {
            if (index >= candidates.length) {
                return Promise.reject(lastError || new Error('Navigation API unavailable'));
            }
            var base = candidates[index++];
            return fetchFromBase(base).then(function (records) {
                if (base) window.API_BASE = base;
                return records;
            }).catch(tryNext);
        }

        localDirectoryPromise = tryNext().catch(function (error) {
            localDirectoryPromise = null;
            throw error;
        });
        return localDirectoryPromise;
    }

    function localDetailHref(record) {
        if (typeof window.getNaviDetailHref === 'function') return window.getNaviDetailHref(record);
        return '/navi/' + encodeURIComponent(record.slug);
    }

    function appendLocalRecordDetails(container, record, renderedFields) {
        if (!container) return;
        renderedFields = renderedFields || {};
        if (!record) {
            container.innerHTML = '';
            container.hidden = true;
            return;
        }

        container.innerHTML = '';
        var heading = document.createElement('h4');
        heading.textContent = 'Yola AI Info Hub details';
        container.appendChild(heading);

        var category = [record.category, record.subcategory].filter(Boolean).join(' · ');
        var summary = document.createElement('p');
        summary.textContent = category ? 'Local listing · ' + category : 'Local NaviInfo listing';
        container.appendChild(summary);

        [
            renderedFields.description ? '' : record.description,
            renderedFields.address ? '' : [record.address, record.area].filter(Boolean).join(' · '),
            renderedFields.openingHours || !record.openingHours ? '' : 'Local hours: ' + record.openingHours,
            record.contact && record.contact.phone ? 'Phone: ' + record.contact.phone : '',
            record.contact && record.contact.email ? 'Email: ' + record.contact.email : '',
            record.services && record.services.length ? 'Services: ' + record.services.slice(0, 4).join(', ') : '',
            record.highlights && record.highlights.length ? 'Highlights: ' + record.highlights.slice(0, 4).join(', ') : ''
        ].filter(Boolean).forEach(function (text) {
            var detail = document.createElement('p');
            detail.textContent = text;
            container.appendChild(detail);
        });

        var website = record.contact && record.contact.website;
        if (website && /^https?:\/\//i.test(website)) {
            var websiteLink = document.createElement('a');
            websiteLink.href = website;
            websiteLink.target = '_blank';
            websiteLink.rel = 'noopener noreferrer';
            websiteLink.textContent = 'Local website';
            container.appendChild(websiteLink);
        }

        var href = localDetailHref(record);
        if (href) {
            var link = document.createElement('a');
            link.href = href;
            link.textContent = 'View full local details';
            container.appendChild(link);
        }
        container.hidden = false;
    }

    function placeType(place) {
        return place && place.types && place.types.length
            ? place.types[0].replace(/_/g, ' ')
            : '';
    }

    function geocoderResultToPlace(result, fallbackLocation) {
        var location = result && result.geometry && result.geometry.location || fallbackLocation;
        return {
            place_id: result && result.place_id,
            name: placeName(result),
            formatted_address: result && result.formatted_address || '',
            geometry: location ? { location: location } : null,
            types: result && result.types || []
        };
    }

    function placeHoursLabel(place) {
        var currentHours = place && place.currentOpeningHours;
        if (!currentHours || typeof currentHours.openNow !== 'boolean') return 'Hours unavailable';
        return currentHours.openNow ? 'Open now' : 'Closed';
    }

    function markerPreviewContent(place) {
        var rating = typeof place.rating === 'number'
            ? '<span class="map-place-rating">★ ' + place.rating.toFixed(1) +
                (place.userRatingCount ? ' (' + escapeHtml(place.userRatingCount) + ')' : '') + '</span>'
            : '';
        var hours = placeHoursLabel(place);
        var type = placeType(place);
        var loc = placeLocation(place);
        var mapUrl = placeMapUrl(place);
        var phone = place.nationalPhoneNumber || place.formatted_phone_number || '';
        var website = place.websiteURI || place.website || '';
        var content = '<div class="map-infowindow map-place-details">';

        content += '<strong>' + escapeHtml(placeName(place)) + '</strong>' +
            '<span class="map-place-address">' + escapeHtml(placeAddress(place)) + '</span>';
        if (rating || hours || type) {
            content += '<div class="map-place-meta">' + rating +
                (hours ? '<span class="map-place-hours">' + escapeHtml(hours) + '</span>' : '') +
                (type ? '<span>' + escapeHtml(type) + '</span>' : '') + '</div>';
        }
        if (phone) content += '<a class="map-place-link" href="tel:' + escapeHtml(phone.replace(/\s/g, '')) + '">' + escapeHtml(phone) + '</a>';
        content += '<div class="map-place-actions">';
        if (loc) content += '<a href="https://www.google.com/maps/dir/?api=1&destination=' +
            encodeURIComponent(locationLat(loc) + ',' + locationLng(loc)) + '" target="_blank" rel="noopener">Directions</a>';
        if (website) content += '<a href="' + escapeHtml(website) + '" target="_blank" rel="noopener">Website</a>';
        if (mapUrl) content += '<a href="' + escapeHtml(mapUrl) + '" target="_blank" rel="noopener">View on Google Maps</a>';
        var localRecord = localRecordFor(place);
        if (localRecord) {
            content += '<div class="map-place-local-details"><strong>Yola AI Info Hub details</strong>' +
                (localRecord.description ? '<p>' + escapeHtml(localRecord.description) + '</p>' : '') +
                (localRecord.address || localRecord.area
                    ? '<p>' + escapeHtml([localRecord.address, localRecord.area].filter(Boolean).join(' · ')) + '</p>'
                    : '') +
                '<a href="' + escapeHtml(localDetailHref(localRecord)) + '">View full local details</a></div>';
        }
        content += '</div></div>';
        return content;
    }

    function showMarkerPreview(position, place) {
        if (!infoWindow || !position) return;
        infoWindow.setContent(markerPreviewContent(place));
        infoWindow.setPosition(position);
        infoWindow.open(map);
    }

    function placeToLegacyShape(place) {
        var loc = placeLocation(place);
        return {
            place_id: place.id || place.place_id,
            name: placeName(place),
            formatted_address: placeAddress(place),
            geometry: loc ? { location: loc } : null,
            rating: place.rating,
            user_ratings_total: place.userRatingCount,
            currentOpeningHours: place.currentOpeningHours,
            regularOpeningHours: place.regularOpeningHours,
            opening_hours: place.currentOpeningHours,
            formatted_phone_number: place.nationalPhoneNumber,
            website: place.websiteURI,
            googleMapsURI: place.googleMapsURI,
            types: place.types,
            _place: place
        };
    }

    function focusPlace(place) {
        var loc = placeLocation(place);
        if (!loc) return;

        destination = {
            lat: locationLat(loc),
            lng: locationLng(loc),
            label: placeName(place) || placeAddress(place)
        };
        if ($('destInput')) $('destInput').value = destination.label;

        map.panTo(loc);
        map.setZoom(Math.max(map.getZoom(), 16));

        showMarkerPreview(loc, place);
        renderPlaceCard(place);
        newSessionToken();
    }

    function renderPlaceCard(place) {
        var card = $('placeCard');
        if (!card) return;
        activeExplorerPlace = place;

        $('placeName').textContent = placeName(place);
        $('placeAddress').textContent = placeAddress(place);
        var location = placeLocation(place);
        $('placeCoordinates').textContent = location
            ? 'Coordinates: ' + locationLat(location).toFixed(5) + ', ' + locationLng(location).toFixed(5)
            : 'Coordinates unavailable';

        hide($('placePhoto'));

        // meta pills
        var meta = $('placeMeta');
        meta.innerHTML = '';

        if (typeof place.rating === 'number') {
            meta.appendChild(pill('fa-star', place.rating.toFixed(1) +
                (place.userRatingCount ? ' (' + place.userRatingCount + ')' : '')));
        }

        var openState = place.currentOpeningHours && place.currentOpeningHours.openNow;
        var openPill = pill(
            openState === true ? 'fa-door-open' : (openState === false ? 'fa-door-closed' : 'fa-circle-question'),
            openState === true ? 'Open now' : (openState === false ? 'Closed' : 'Hours unavailable')
        );
        if (openState === true || openState === false) openPill.classList.add(openState ? 'is-open' : 'is-closed');
        meta.appendChild(openPill);

        if (place.types && place.types.length) {
            meta.appendChild(pill('fa-tag', place.types[0].replace(/_/g, ' ')));
        }

        var hoursEl = $('placeHoursDetails');
        var openingHours = place.currentOpeningHours || place.regularOpeningHours;
        var weekdayDescriptions = openingHours && openingHours.weekdayDescriptions;
        var localRecord = localRecordFor(place);
        var openingHoursText = weekdayDescriptions && weekdayDescriptions.length
            ? weekdayDescriptions.join(' · ')
            : localRecord && localRecord.openingHours
                ? 'Local hours: ' + localRecord.openingHours
                : 'Opening hours are not available.';
        hoursEl.textContent = openingHoursText;
        appendLocalRecordDetails($('localPlaceDetails'), localRecord, place._yolaLocalOnly
            ? { address: true, openingHours: true }
            : undefined);

        // links
        var site = $('placeWebsite');
        var websiteUrl = place.websiteURI || place.website;
        if (websiteUrl && /^https?:\/\//i.test(websiteUrl)) { site.href = websiteUrl; show(site); } else { hide(site); }

        var phone = $('placePhone');
        var phoneNumber = place.nationalPhoneNumber || place.formatted_phone_number;
        if (phoneNumber) {
            phone.href = 'tel:' + phoneNumber.replace(/[^\d+]/g, '');
            show(phone);
        } else { hide(phone); }

        // directions button
        $('placeDirections').onclick = function () {
            if (!location) {
                toast('Coordinates are unavailable for this place.');
                return;
            }
            destination = { lat: locationLat(location), lng: locationLng(location), label: placeName(place) || placeAddress(place) };
            $('destInput').value = destination.label;
            switchTab('route');
            if (!origin) useMyLocation(true);
            else calculateRoute();
        };

        show(card);
    }

    function pill(icon, text) {
        var el = document.createElement('span');
        el.className = 'meta-pill';
        el.innerHTML = '<i class="fas ' + icon + '" aria-hidden="true"></i>';
        el.appendChild(document.createTextNode(' ' + text));
        return el;
    }

    /* --------------------------------------------------------
       Text search and nearby categories
       -------------------------------------------------------- */
    function setExplorerStatus(message, state) {
        var status = $('explorerStatus');
        if (!status) return;
        status.textContent = message;
        status.classList.toggle('is-error', state === 'error');
        status.classList.toggle('is-loading', state === 'loading');
        var explorer = $('naviExplorer');
        if (explorer) explorer.setAttribute('aria-busy', String(state === 'loading'));
    }

    function openNowValue(place) {
        var current = place && place.currentOpeningHours;
        return current && typeof current.openNow === 'boolean' ? current.openNow : null;
    }

    function setPlaceResults(places, label, searchNote, searchFailed, requestId, localScope) {
        allPlaceResults = places || [];
        localPlaceRecords = new Map();
        restoreDuplicateDirectoryCards();
        appendLocalRecordDetails($('localPlaceDetails'), null);
        var filtered = allPlaceResults.filter(function (place) {
            return !openNowOnly || openNowValue(place) === true;
        });
        var results = filtered.map(placeToLegacyShape);
        renderResults(results, label);
        renderExplorerCards(filtered, label);
        drawResultMarkers(filtered);
        if (filtered.length) fitToResults(results);
        var message = !filtered.length && openNowOnly
            ? 'No places with confirmed open-now status matched this search. Unknown hours are not treated as open.'
            : !filtered.length
                ? 'No Google Places matched. Try text search or another subcategory.'
                : filtered.length + ' Google place' + (filtered.length === 1 ? '' : 's') + ' found.';
        if (searchNote) message += ' ' + searchNote;
        setExplorerStatus(message, searchFailed ? 'error' : undefined);

        fetchPublishedLocalRecords().then(function (records) {
            if (requestId !== explorerRequestId) return;
            var combined = window.NaviGooglePlaceMatching.composeExplorerPlaces(
                filtered,
                records,
                localScope,
                openNowOnly
            );
            combined.matches.forEach(function (match) {
                if (match.localRecord) {
                    localPlaceRecords.set(match.googlePlace.id || match.googlePlace.place_id, match.localRecord);
                }
            });
            var matchedRecords = combined.matches.filter(function (match) {
                return match.localRecord;
            }).map(function (match) { return match.localRecord; });
            hideDuplicateDirectoryCards(matchedRecords.concat(combined.localOnlyRecords));
            var displayResults = combined.places.map(placeToLegacyShape);
            renderResults(displayResults, label);
            renderExplorerCards(combined.places, label);
            drawResultMarkers(combined.places);
            if (displayResults.length) fitToResults(displayResults);
            var selectedCard = $('placeCard');
            if (activeExplorerPlace && selectedCard && !selectedCard.hidden) {
                renderPlaceCard(activeExplorerPlace);
            }
            var matchCount = matchedRecords.length;
            var localOnlyCount = combined.localOnlyRecords.length;
            var statusMessage = message;
            if (matchCount) statusMessage += ' ' + matchCount + ' matching local listing' + (matchCount === 1 ? '' : 's') + ' combined.';
            if (localOnlyCount) statusMessage += ' ' + localOnlyCount + ' additional local listing' + (localOnlyCount === 1 ? '' : 's') + ' shown.';
            setExplorerStatus(statusMessage, searchFailed ? 'error' : undefined);
        }).catch(function (error) {
            if (requestId !== explorerRequestId) return;
            console.error('Unable to match Google Places with local NaviInfo records:', error);
            setExplorerStatus(message + ' Local NaviInfo details could not be checked; Google results are still shown.', 'error');
        });
    }

    function placeResultKey(place) {
        if (place && place.id) return 'id:' + place.id;
        var location = placeLocation(place);
        if (location) {
            return 'location:' + locationLat(location).toFixed(6) + ',' + locationLng(location).toFixed(6);
        }
        return 'name:' + (placeName(place) + '|' + placeAddress(place)).toLowerCase();
    }

    function createTextSearchJob(query, nearbyBias) {
        return {
            label: query,
            method: 'text',
            run: function () {
                var request = {
                    textQuery: query,
                    fields: placeFields(),
                    locationBias: { center: map.getCenter(), radius: nearbyBias ? 15000 : 30000 },
                    maxResultCount: 20,
                    region: 'ng'
                };
                if (openNowOnly) request.isOpenNow = true;
                return placeApi.searchByText(request);
            }
        };
    }

    function createNearbySearchJob(type, label) {
        return {
            label: label,
            method: 'nearby',
            fallbackQuery: label + ' in Yola, Adamawa State, Nigeria',
            run: function () {
                return placeApi.searchNearby({
                    fields: placeFields(),
                    locationRestriction: {
                        center: map.getCenter(),
                        radius: 15000
                    },
                    includedPrimaryTypes: [type],
                    maxResultCount: 20,
                    rankPreference: 'DISTANCE'
                });
            }
        };
    }

    function runPlaceSearchBatch(jobs, label, localScope) {
        if (!jobs.length || !placeApi || !map) return;
        var requestId = ++explorerRequestId;
        var nextJob = 0;
        var failed = 0;
        var fallbacks = 0;
        var completed = 0;
        var found = [];
        var seen = Object.create(null);
        setExplorerStatus('Searching Google Places across ' + jobs.length + ' category search' +
            (jobs.length === 1 ? '' : 'es') + '…', 'loading');

        function addPlaces(places) {
            (places || []).forEach(function (place) {
                var key = placeResultKey(place);
                if (seen[key]) return;
                seen[key] = true;
                found.push(place);
            });
        }

        function runNext() {
            if (requestId !== explorerRequestId) return Promise.resolve();
            var job = jobs[nextJob++];
            if (!job) return Promise.resolve();

            var request = Promise.resolve().then(job.run).catch(function (error) {
                if (requestId !== explorerRequestId) return { places: [] };
                if (job.method !== 'nearby' || !job.fallbackQuery) throw error;
                console.warn('Google Places nearby search failed for "' + job.label + '"; trying text search.', safeGoogleMapsError(error));
                fallbacks++;
                return createTextSearchJob(job.fallbackQuery, true).run();
            });

            return request.then(function (response) {
                completed++;
                addPlaces(response && response.places);
            }).catch(function (error) {
                failed++;
                console.error('Google Places search failed for "' + job.label + '":', safeGoogleMapsError(error));
            }).then(runNext);
        }

        var workers = [];
        for (var i = 0; i < Math.min(3, jobs.length); i++) {
            workers.push(runNext());
        }
        Promise.all(workers).then(function () {
            if (requestId !== explorerRequestId) return;
            var notes = [completed + ' of ' + jobs.length + ' Google searches completed.'];
            if (fallbacks) notes.push(fallbacks + ' nearby type search' + (fallbacks === 1 ? '' : 'es') + ' used text search instead.');
            if (failed) notes.push(failed + ' search' + (failed === 1 ? '' : 'es') + ' failed.');
            setPlaceResults(found, label, notes.join(' '), failed === jobs.length, requestId, localScope);
            if (failed === jobs.length) {
                toast('Google Places search failed. Check access and try another filter.');
            }
        });
    }

    function textSearch(query) {
        if (!query || !placeApi || !map) return;
        runPlaceSearchBatch([createTextSearchJob(query, false)], query, { query: query });
    }

    function textSearchMany(queries, label, localScope) {
        var uniqueQueries = [];
        var seen = Object.create(null);
        (queries || []).forEach(function (query) {
            var normalized = String(query || '').trim();
            var key = normalized.toLowerCase();
            if (!normalized || seen[key]) return;
            seen[key] = true;
            uniqueQueries.push(normalized);
        });
        runPlaceSearchBatch(uniqueQueries.map(function (query) {
            return createTextSearchJob(query, true);
        }), label, localScope || { query: label });
    }

    function locationLat(location) {
        return typeof location.lat === 'function' ? location.lat() : location.lat;
    }

    function locationLng(location) {
        return typeof location.lng === 'function' ? location.lng() : location.lng;
    }

    function clearResultMarkers() {
        resultMarkers.forEach(function (marker) { marker.map = null; });
        resultMarkers = [];
    }

    function drawResultMarkers(places) {
        clearResultMarkers();
        if (!map || !AdvancedMarkerElement) return;
        (places || []).forEach(function (place) {
            var position = placeLocation(place);
            if (!position) return;
            var marker = new AdvancedMarkerElement({
                map: map,
                position: position,
                title: placeName(place),
                gmpClickable: true
            });
            marker.addEventListener('gmp-click', function () {
                showMarkerPreview(position, place);
                renderPlaceCard(place);
                destination = {
                    lat: locationLat(position),
                    lng: locationLng(position),
                    label: placeName(place)
                };
            });
            resultMarkers.push(marker);
        });
    }

    function renderResults(results, label) {
        lastResults = results || [];
        clearResultMarkers();

        var block = $('resultsBlock');
        var list = $('resultsList');
        var listResults = lastResults.filter(function (place) {
            return place.geometry && place.geometry.location;
        });
        list.innerHTML = '';
        $('resultsTitle').textContent = label ? (label.charAt(0).toUpperCase() + label.slice(1)) : 'Results';

        if (!listResults.length) {
            var empty = document.createElement('li');
            empty.className = 'results-empty';
            empty.textContent = 'No results found. Try a different search or move the map.';
            list.appendChild(empty);
            show(block);
            return;
        }

        var visibleCount = Math.min(PLACES_PAGE_SIZE, listResults.length);
        var moreItem = null;
        function appendResults(start, end) {
            listResults.slice(start, end).forEach(function (place, pageOffset) {
                var i = start + pageOffset;
                var loc = place.geometry.location;

                var li = document.createElement('li');
                li.className = 'result-item';
                li.innerHTML = '<span class="result-index">' + (i + 1) + '</span>' +
                    '<span><span class="result-name"></span><span class="result-sub"></span></span>';
                li.querySelector('.result-name').textContent = place.name || 'Unnamed place';
                var sub = [];
                if (typeof place.rating === 'number') sub.push('★ ' + place.rating.toFixed(1));
                if (place.vicinity || place.formatted_address) sub.push(place.vicinity || place.formatted_address);
                var localRecord = localRecordFor(place._place || place);
                if (localRecord) sub.push('Local listing: ' + (localRecord.category || localRecord.subcategory || 'NaviInfo'));
                li.querySelector('.result-sub').textContent = sub.join(' · ');
                if (localRecord) {
                    var localLink = document.createElement('a');
                    localLink.className = 'result-local-detail';
                    localLink.href = localDetailHref(localRecord);
                    localLink.textContent = 'View local details';
                    li.appendChild(localLink);
                }

                li.addEventListener('click', function (event) {
                    if (event.target.closest && event.target.closest('a')) return;
                    Array.prototype.forEach.call(list.children, function (c) { c.classList.remove('is-active'); });
                    li.classList.add('is-active');
                    map.panTo(loc);
                    map.setZoom(Math.max(map.getZoom(), 16));
                    var googlePlace = place._place || place;
                    showMarkerPreview(loc, googlePlace);
                    renderPlaceCard(googlePlace);
                    if (place.place_id && !place._place) fetchPlaceDetails(place.place_id);
                });

                if (moreItem) list.insertBefore(li, moreItem);
                else list.appendChild(li);
            });
        }

        appendResults(0, visibleCount);
        if (visibleCount < listResults.length) {
            moreItem = document.createElement('li');
            moreItem.className = 'results-more';
            var moreButton = document.createElement('button');
            moreButton.type = 'button';
            moreButton.className = 'link-btn';
            moreButton.addEventListener('click', function () {
                var nextCount = Math.min(visibleCount + PLACES_PAGE_SIZE, listResults.length);
                appendResults(visibleCount, nextCount);
                visibleCount = nextCount;
                if (visibleCount >= listResults.length) moreItem.remove();
                else moreButton.textContent = 'Show more places (' + (listResults.length - visibleCount) + ' remaining)';
            });
            moreItem.appendChild(moreButton);
            list.appendChild(moreItem);
            moreButton.textContent = 'Show more places (' + (listResults.length - visibleCount) + ' remaining)';
        }

        show(block);
    }

    function renderExplorerCards(places, label) {
        var container = $('explorerResults');
        if (!container) return;
        container.innerHTML = '';
        if (!places || !places.length) return;

        var visibleCount = Math.min(PLACES_PAGE_SIZE, places.length);
        var showMoreButton = null;
        function appendCards(start, end) {
            places.slice(start, end).forEach(renderCard);
        }

        function renderCard(place) {
            var location = placeLocation(place);
            var lat = location ? locationLat(location) : null;
            var lng = location ? locationLng(location) : null;
            var card = document.createElement('article');
            card.className = 'explorer-place-card';
            card.setAttribute('aria-label', placeName(place));

            var header = document.createElement('div');
            header.className = 'explorer-place-header';
            var title = document.createElement('h3');
            title.textContent = placeName(place);
            header.appendChild(title);
            var localRecord = localRecordFor(place);
            var typeLabel = document.createElement('span');
            typeLabel.className = 'explorer-place-type';
            typeLabel.textContent = placeType(place) || (localRecord && (localRecord.subcategory || localRecord.category)) || label || 'Place';
            header.appendChild(typeLabel);
            card.appendChild(header);

            var address = document.createElement('p');
            address.className = 'explorer-place-address';
            address.textContent = placeAddress(place) || 'Address not provided.';
            card.appendChild(address);
            var details = document.createElement('div');
            details.className = 'explorer-place-details';
            var status = openNowValue(place);
            var open = document.createElement('span');
            open.className = 'explorer-detail-pill ' + (status === true ? 'is-open' : status === false ? 'is-closed' : 'is-unknown');
            open.innerHTML = '<i class="fas ' + (status === true ? 'fa-door-open' : status === false ? 'fa-door-closed' : 'fa-circle-question') + '" aria-hidden="true"></i>';
            open.appendChild(document.createTextNode(' ' + (status === true ? 'Open now' : status === false ? 'Closed' : 'Hours unavailable')));
            details.appendChild(open);

            if (typeof place.rating === 'number') {
                var rating = document.createElement('span');
                rating.className = 'explorer-detail-pill';
                rating.textContent = '★ ' + place.rating.toFixed(1) +
                    (place.userRatingCount ? ' (' + place.userRatingCount + ')' : '');
                details.appendChild(rating);
            }
            if (Number.isFinite(lat) && Number.isFinite(lng)) {
                var coordinates = document.createElement('span');
                coordinates.className = 'explorer-detail-pill';
                coordinates.textContent = lat.toFixed(5) + ', ' + lng.toFixed(5);
                details.appendChild(coordinates);
            }
            card.appendChild(details);

            var hours = place.currentOpeningHours || place.regularOpeningHours;
            var hourLines = hours && hours.weekdayDescriptions;
            var hoursText = document.createElement('p');
            hoursText.className = 'explorer-place-hours';
            hoursText.textContent = hourLines && hourLines.length
                ? hourLines.join(' · ')
                : localRecord && localRecord.openingHours
                    ? 'Local hours: ' + localRecord.openingHours
                    : 'Opening hours are not available.';
            card.appendChild(hoursText);
            if (localRecord) {
                var localDetails = document.createElement('div');
                localDetails.className = 'local-place-details';
                appendLocalRecordDetails(localDetails, localRecord, place._yolaLocalOnly
                    ? { address: true, openingHours: true }
                    : undefined);
                card.appendChild(localDetails);
            }

            var actions = document.createElement('div');
            actions.className = 'explorer-place-actions';
            if (location) {
                var mapButton = document.createElement('button');
                mapButton.type = 'button';
                mapButton.className = 'btn btn-ghost btn-sm';
                mapButton.innerHTML = '<i class="fas fa-map-marker-alt" aria-hidden="true"></i> Show on map';
                mapButton.addEventListener('click', function () { showPlaceOnMap(place); });
                actions.appendChild(mapButton);

                var directionsButton = document.createElement('button');
                directionsButton.type = 'button';
                directionsButton.className = 'btn btn-primary btn-sm';
                directionsButton.innerHTML = '<i class="fas fa-route" aria-hidden="true"></i> Directions';
                directionsButton.addEventListener('click', function () { startDirectionsToPlace(place); });
                actions.appendChild(directionsButton);
            }
            var phoneNumber = place.nationalPhoneNumber || localRecord && localRecord.contact && localRecord.contact.phone;
            if (phoneNumber) {
                var phone = document.createElement('a');
                phone.className = 'btn btn-ghost btn-sm';
                phone.href = 'tel:' + phoneNumber.replace(/[^\d+]/g, '');
                phone.textContent = 'Call';
                actions.appendChild(phone);
            }
            var websiteUrl = place.websiteURI || localRecord && localRecord.contact && localRecord.contact.website;
            if (websiteUrl && /^https?:\/\//i.test(websiteUrl)) {
                var website = document.createElement('a');
                website.className = 'btn btn-ghost btn-sm';
                website.href = websiteUrl;
                website.target = '_blank';
                website.rel = 'noopener noreferrer';
                website.textContent = 'Website';
                actions.appendChild(website);
            }
            var mapsLink = document.createElement('a');
            mapsLink.className = 'btn btn-ghost btn-sm';
            mapsLink.href = placeMapUrl(place) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(placeName(place) + ', Yola');
            mapsLink.target = '_blank';
            mapsLink.rel = 'noopener noreferrer';
            mapsLink.textContent = 'Google Maps';
            actions.appendChild(mapsLink);
            card.appendChild(actions);

            if (!place._yolaLocalOnly) {
                var attribution = document.createElement('small');
                attribution.className = 'explorer-attribution';
                attribution.textContent = 'Place information provided by Google Maps.';
                card.appendChild(attribution);
            }
            container.insertBefore(card, showMoreButton);
        }

        appendCards(0, visibleCount);
        if (visibleCount < places.length) {
            showMoreButton = document.createElement('button');
            showMoreButton.type = 'button';
            showMoreButton.className = 'btn btn-ghost btn-sm explorer-show-more';
            showMoreButton.addEventListener('click', function () {
                var nextCount = Math.min(visibleCount + PLACES_PAGE_SIZE, places.length);
                appendCards(visibleCount, nextCount);
                visibleCount = nextCount;
                if (visibleCount >= places.length) showMoreButton.remove();
                else showMoreButton.textContent = 'Show more places (' + (places.length - visibleCount) + ' remaining)';
            });
            container.appendChild(showMoreButton);
            showMoreButton.textContent = 'Show more places (' + (places.length - visibleCount) + ' remaining)';
        }
    }

    function showPlaceOnMap(place) {
        var location = placeLocation(place);
        if (!location) return;
        if (typeof window.showNavigationMap === 'function') window.showNavigationMap();
        map.panTo(location);
        map.setZoom(Math.max(map.getZoom(), 16));
        showMarkerPreview(location, place);
        renderPlaceCard(place);
    }

    function startDirectionsToPlace(place) {
        var location = placeLocation(place);
        if (!location) return;
        destination = {
            lat: locationLat(location),
            lng: locationLng(location),
            label: placeName(place)
        };
        if (typeof window.showNavigationMap === 'function') window.showNavigationMap();
        if ($('destInput')) $('destInput').value = destination.label;
        switchTab('route');
        if (!origin) {
            toast('Destination selected. Choose your starting point or use your location.');
            return;
        }
        calculateRoute();
    }

    function fitToResults(results) {
        var bounds = new google.maps.LatLngBounds();
        var count = 0;
        results.forEach(function (p) {
            if (p.geometry && p.geometry.location) { bounds.extend(p.geometry.location); count++; }
        });
        if (count) map.fitBounds(bounds, 100);
    }

    function explorerSubcategories(category) {
        return category.subcategories.split('|').map(function (label) {
            return { label: label, type: PLACE_TYPES[label] || '' };
        });
    }

    function renderSubcategoryFilters(categoryKey) {
        var container = $('subcategoryFilters');
        if (!container) return;
        container.innerHTML = '';
        if (categoryKey === 'all' || !EXPLORER_CATEGORIES[categoryKey]) {
            hide(container);
            return;
        }

        var category = EXPLORER_CATEGORIES[categoryKey];
        var options = explorerSubcategories(category);
        options.forEach(function (subcategory, index) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'subcategory-chip';
            button.textContent = subcategory.label;
            button.dataset.subcategoryIndex = String(index);
            button.setAttribute('aria-pressed', 'false');
            button.addEventListener('click', function () {
                selectedExplorerSubcategory = subcategory;
                container.querySelectorAll('.subcategory-chip').forEach(function (chip) {
                    var active = chip === button;
                    chip.classList.toggle('is-active', active);
                    chip.setAttribute('aria-pressed', String(active));
                });
                runExplorerSearch();
            });
            container.appendChild(button);
        });
        show(container);
    }

    function runExplorerSearch() {
        var locality = ' in Yola, Adamawa State, Nigeria';
        if (selectedExplorerCategory === 'all') {
            textSearchMany(Object.keys(EXPLORER_CATEGORIES).map(function (key) {
                return EXPLORER_CATEGORIES[key].label + locality;
            }), 'All Places', { all: true });
            return;
        }

        var category = EXPLORER_CATEGORIES[selectedExplorerCategory];
        if (!category) return;
        var subcategory = selectedExplorerSubcategory;
        var queryLabel = subcategory ? subcategory.label : category.label;
        var localScope = {
            categories: category.legacy,
            categoryLabel: category.label,
            subcategory: subcategory && subcategory.label
        };
        var subcategories = subcategory ? [subcategory] : explorerSubcategories(category);
        if (explorerSearchMode === 'text') {
            textSearchMany(subcategories.map(function (item) {
                return item.label + locality;
            }), queryLabel, localScope);
            return;
        }

        var seenTypes = Object.create(null);
        var jobs = [];
        subcategories.forEach(function (item) {
            if (item.type) {
                if (seenTypes[item.type]) return;
                seenTypes[item.type] = true;
                jobs.push(createNearbySearchJob(item.type, item.label));
                return;
            }
            jobs.push(createTextSearchJob(item.label + locality, true));
        });
        if (!jobs.length) jobs.push(createTextSearchJob(queryLabel + locality, true));
        runPlaceSearchBatch(jobs, queryLabel, localScope);
    }

    window.selectNaviCategory = function (categoryKey) {
        selectedExplorerCategory = EXPLORER_CATEGORIES[categoryKey] ? categoryKey : 'all';
        selectedExplorerSubcategory = null;
        show($('naviExplorer'));
        renderSubcategoryFilters(selectedExplorerCategory);
        runExplorerSearch();
    };

    window.onNavigationMapActivated = function () {
        hide($('naviExplorer'));
        window.requestAnimationFrame(function () {
            if (map && google.maps && google.maps.event) google.maps.event.trigger(map, 'resize');
        });
    };

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    /* --------------------------------------------------------
       Map click -> reverse geocode
       -------------------------------------------------------- */
    function geocodeV4(endpoint, query) {
        if (!window.YolaGoogleMaps || typeof window.YolaGoogleMaps.geocodeV4 !== 'function') {
            return Promise.reject(new Error('Google Maps key loader is unavailable.'));
        }
        return window.YolaGoogleMaps.geocodeV4(endpoint, query);
    }

    function geocodeResultToPlace(result, fallbackLocation) {
        var geocodedLocation = result && result.location;
        var location = geocodedLocation
            ? { lat: geocodedLocation.latitude, lng: geocodedLocation.longitude }
            : fallbackLocation;
        return {
            id: result && result.placeId,
            name: result && result.formattedAddress ? result.formattedAddress.split(',')[0] : 'Selected location',
            displayName: result && result.formattedAddress ? { text: result.formattedAddress.split(',')[0] } : null,
            formattedAddress: result && result.formattedAddress || '',
            location: location,
            types: result && result.types || []
        };
    }

    function handleMapClick(latLng) {
        var lat = latLng.lat();
        var lng = latLng.lng();
        var label = lat.toFixed(5) + ', ' + lng.toFixed(5);
        infoWindow.setContent('<div class="map-infowindow map-place-details"><strong>Looking up this location…</strong><span class="map-place-address">' +
            escapeHtml(label) + '</span></div>');
        infoWindow.setPosition(latLng);
        infoWindow.open(map);
        setExplorerStatus('Resolving map location with Google Geocoding API v4…', 'loading');

        Promise.all([
            geocodeV4('location/' + encodeURIComponent(lat + ',' + lng)),
            reverseGeocodeNipost(latLng)
        ]).then(function (responses) {
            var result = responses[0].results && responses[0].results[0];
            var postcode = responses[1];
            if (postcode && $('postcodeInput')) $('postcodeInput').value = postcode;
            var place = geocodeResultToPlace(result, { lat: lat, lng: lng });
            if (!place.formattedAddress) place.formattedAddress = label;
            focusPlace(place);
            setExplorerStatus('Map point resolved with Google Geocoding API v4.');
        }).catch(function (error) {
            console.error('Google Geocoding API v4 reverse lookup failed:', safeGoogleMapsError(error));
            var fallback = geocodeResultToPlace(null, { lat: lat, lng: lng });
            fallback.formattedAddress = label;
            focusPlace(fallback);
            setExplorerStatus('Google could not resolve an address here. The selected coordinates are still available.');
            toast('Address lookup unavailable. Using the selected coordinates.');
        });
    }

    async function reverseGeocodeNipost(latLng) {
        try {
            const response = await fetch(`${window.API_BASE}/api/nipost/search/reverse?lat=${latLng.lat()}&lng=${latLng.lng()}&max_distance_m=100`);
            if (!response.ok) {
                throw new Error(`NIPOST API error: ${response.statusText}`);
            }
            const result = await response.json();
            if (result.data && result.data.found && result.data.unit && result.data.unit.postcode) {
                return result.data.unit.postcode;
            }
            return null;
        } catch (error) {
            console.error('Error during NIPOST reverse geocoding:', error);
            return null;
        }
    }

    /* --------------------------------------------------------
       Geolocation
       -------------------------------------------------------- */
    function currentLocationErrorMessage(error) {
        if (!navigator.geolocation) return 'Your browser does not support location sharing.';
        if (error && error.code === 1) return 'Location permission was denied. Allow location access and try again.';
        if (error && error.code === 2) return 'Your current location is unavailable. Try again shortly.';
        if (error && error.code === 3) return 'The location request timed out. Try again.';
        return 'Unable to determine your current location.';
    }

    function focusMapOnCurrentLocation() {
        if (!map) {
            toast('The map is still loading. Try again shortly.');
            return;
        }
        if (!navigator.geolocation) {
            toast(currentLocationErrorMessage());
            return;
        }

        var button = $('focusMapLocation');
        if (button) {
            button.disabled = true;
            button.setAttribute('aria-busy', 'true');
        }
        toast('Getting your location…');

        navigator.geolocation.getCurrentPosition(function (position) {
            var coordinates = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };
            if (!Number.isFinite(coordinates.lat) || !Number.isFinite(coordinates.lng) ||
                coordinates.lat < -90 || coordinates.lat > 90 ||
                coordinates.lng < -180 || coordinates.lng > 180) {
                console.error('Browser geolocation returned invalid coordinates.');
                toast('Your browser returned an invalid location. Try again.');
                if (button) {
                    button.disabled = false;
                    button.setAttribute('aria-busy', 'false');
                }
                return;
            }

            map.panTo(coordinates);
            map.setZoom(Math.max(map.getZoom(), 16));
            if (AdvancedMarkerElement) {
                if (!userLocationMarker) {
                    var dot = document.createElement('div');
                    dot.className = 'map-user-location-dot';
                    dot.setAttribute('aria-hidden', 'true');
                    userLocationMarker = new AdvancedMarkerElement({
                        map: map,
                        position: coordinates,
                        title: 'Your current location',
                        anchorLeft: '-50%',
                        anchorTop: '-50%'
                    });
                    userLocationMarker.append(dot);
                } else {
                    userLocationMarker.position = coordinates;
                    userLocationMarker.map = map;
                }
            }
            if (button) {
                button.disabled = false;
                button.setAttribute('aria-busy', 'false');
            }
            toast('Map centered on your current location.');
        }, function (error) {
            console.error('Could not access the current location:', error);
            if (button) {
                button.disabled = false;
                button.setAttribute('aria-busy', 'false');
            }
            toast(currentLocationErrorMessage(error));
        }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    }

    function useMyLocation(thenRoute) {
        if (!navigator.geolocation) {
            toast('Your browser does not support location sharing.');
            return;
        }
        toast('Getting your location…');
        navigator.geolocation.getCurrentPosition(function (pos) {
            var latLng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            origin = { lat: latLng.lat, lng: latLng.lng, label: 'My location' };
            $('originInput').value = 'My location';

            map.panTo(latLng);
            map.setZoom(Math.max(map.getZoom(), 15));
            toast('Location found.');

            if (thenRoute && destination) calculateRoute();
        }, function () {
            toast('Location permission denied. Type a starting point instead.');
        }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
    }

    function applyPendingAiRoute() {
        var route = window.__yolaPendingMapRoute;
        if (!route) return;
        delete window.__yolaPendingMapRoute;

        var supportedModes = ['DRIVING', 'WALKING', 'BICYCLING'];
        if (!route.origin || !route.destination || supportedModes.indexOf(route.travelMode) === -1) {
            console.error('AI route hand-off was invalid; the native map route was not loaded.');
            toast('This route could not be opened. Please try asking for directions again.');
            return;
        }

        origin = route.origin;
        destination = route.destination;
        $('originInput').value = typeof origin === 'string' ? origin : origin.label || 'My current location';
        $('destInput').value = typeof destination === 'string' ? destination : destination.label || 'Destination';
        travelMode = route.travelMode;
        Array.prototype.forEach.call(document.querySelectorAll('.mode-btn'), function (button) {
            var active = button.getAttribute('data-mode') === travelMode;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', String(active));
        });
        switchTab('route');
        calculateRoute();
    }

    /* --------------------------------------------------------
       Directions
       -------------------------------------------------------- */
    async function calculateRoute() {
        var originValue = origin || $('originInput').value.trim();
        var destValue = destination || $('destInput').value.trim();

        if (!originValue || !destValue) {
            $('routeStatus').textContent = 'Enter both a starting point and a destination.';
            return;
        }

        var requestId = ++routeRequestId;
        var routeStatus = $('routeStatus');
        routeStatus.textContent = 'Resolving locations and calculating a Google route…';
        routeStatus.classList.remove('is-error');
        $('routeBtn').disabled = true;
        hide($('liveNavigationLink'));
        try {
            var start = await resolveRoutePoint(originValue);
            var end = await resolveRoutePoint(destValue);
            if (requestId !== routeRequestId) return;
            var request = {
                origin: { lat: start.lat, lng: start.lng },
                destination: { lat: end.lat, lng: end.lng },
                travelMode: travelMode,
                fields: ['path', 'distanceMeters', 'durationMillis', 'legs', 'warnings']
            };
            if (travelMode === 'DRIVING') {
                request.routingPreference = 'TRAFFIC_AWARE';
                request.extraComputations = ['TRAFFIC_ON_POLYLINE'];
                request.fields.push('travelAdvisory', 'speedPaths');
            }

            var response;
            var trafficAware = travelMode === 'DRIVING';
            try {
                response = await routeApi.computeRoutes(request);
            } catch (trafficError) {
                if (!trafficAware) throw trafficError;
                console.warn('Traffic-aware route unavailable; retrying standard Google routing:', safeGoogleMapsError(trafficError));
                delete request.routingPreference;
                delete request.extraComputations;
                request.fields = ['path', 'distanceMeters', 'durationMillis', 'legs', 'warnings'];
                response = await routeApi.computeRoutes(request);
                trafficAware = false;
            }

            if (requestId !== routeRequestId) return;
            var route = response.routes && response.routes[0];
            if (!route) throw new Error('Google Routes API returned no route for those locations.');
            clearResultMarkers();
            drawRoute(route);
            renderSteps(route);
            setGoogleMapsNavigationLink(originValue, destValue);
            routeStatus.textContent = trafficAware
                ? 'Google road route calculated with traffic-aware driving duration. For turn-by-turn guidance, continue in Google Maps.'
                : 'Google road route calculated. Live turn-by-turn guidance is available in Google Maps.';
        } catch (error) {
            if (requestId !== routeRequestId) return;
            console.error('Google Routes API request failed:', safeGoogleMapsError(error));
            routeStatus.textContent = 'Google could not calculate this route. Check Maps Demo Key access, quota, and the selected locations.';
            routeStatus.classList.add('is-error');
            setGoogleMapsNavigationLink(originValue, destValue);
            toast('Google Routes could not calculate this trip.');
        } finally {
            if (requestId === routeRequestId) $('routeBtn').disabled = false;
        }
    }

    async function resolveRoutePoint(value) {
        if (value && typeof value.lat === 'number' && typeof value.lng === 'number') return value;
        var address = String(value || '').trim();
        if (!address) throw new Error('A route location is empty.');
        var response = await geocodeV4('address/' + encodeURIComponent(address), 'regionCode=NG');
        var result = response.results && response.results[0];
        if (!result || !result.location) {
            throw new Error('Google Geocoding API v4 could not resolve "' + address + '".');
        }
        return {
            lat: result.location.latitude,
            lng: result.location.longitude,
            label: result.formattedAddress || address
        };
    }

    function setGoogleMapsNavigationLink(originValue, destinationValue) {
        var link = $('liveNavigationLink');
        if (!link) return;
        function urlValue(value) {
            if (value && typeof value.lat === 'number' && typeof value.lng === 'number') {
                return value.lat + ',' + value.lng;
            }
            return value && value.label || String(value || '');
        }
        var mode = { DRIVING: 'driving', WALKING: 'walking', BICYCLING: 'bicycling' }[travelMode] || 'driving';
        link.href = 'https://www.google.com/maps/dir/?api=1&origin=' +
            encodeURIComponent(urlValue(originValue)) + '&destination=' +
            encodeURIComponent(urlValue(destinationValue)) + '&travelmode=' + mode;
        show(link);
    }

    function clearRoutePolylines() {
        routePolylines.forEach(function (polyline) { polyline.setMap(null); });
        routePolylines = [];
    }

    function drawRoute(route) {
        clearRoutePolylines();
        routePolylines = route.createPolylines();
        routePolylines.forEach(function (polyline) {
            polyline.setMap(map);
        });
        if (route.path && route.path.length) {
            var bounds = new google.maps.LatLngBounds();
            route.path.forEach(function (point) {
                bounds.extend({ lat: locationLat(point), lng: locationLng(point) });
            });
            map.fitBounds(bounds, 80);
        }
    }

    function renderSteps(route) {
        var leg = route.legs && route.legs[0];
        $('routeDuration').textContent = formatDuration(route.durationMillis);
        $('routeDistance').textContent = formatDistance(route.distanceMeters);
        show($('routeSummary'));

        var list = $('stepsList');
        list.innerHTML = '';

        (leg && leg.steps || []).forEach(function (step) {
            var li = document.createElement('li');
            li.className = 'step-item';
            var text = document.createElement('span');
            text.textContent = step.navigationInstruction && step.navigationInstruction.instructions || 'Continue';
            li.appendChild(text);

            var meta = document.createElement('span');
            meta.className = 'step-meta';
            meta.textContent = [formatDistance(step.distanceMeters), formatDuration(step.staticDurationMillis)]
                .filter(Boolean).join(' · ');
            li.appendChild(meta);
            list.appendChild(li);
        });
        if (!list.children.length) {
            var summary = document.createElement('li');
            summary.className = 'step-item';
            summary.textContent = 'Follow the Google route drawn on the map.';
            list.appendChild(summary);
        }

        toast('Route ready — ' + formatDistance(route.distanceMeters) +
            ', about ' + formatDuration(route.durationMillis) + '.');
    }

    function formatDistance(meters) {
        return Number.isFinite(Number(meters)) ? (Number(meters) / 1000).toFixed(1) + ' km' : '—';
    }

    function formatDuration(milliseconds) {
        return Number.isFinite(Number(milliseconds)) ? Math.round(Number(milliseconds) / 60000) + ' min' : '—';
    }

    function clearRoute() {
        routeRequestId++;
        clearRoutePolylines();
        $('stepsList').innerHTML = '';
        hide($('routeSummary'));
        hide($('liveNavigationLink'));
        $('routeStatus').textContent = '';
        $('routeStatus').classList.remove('is-error');
        $('routeBtn').disabled = false;
        origin = null;
        destination = null;
        $('originInput').value = '';
        $('destInput').value = '';
        toast('Route cleared.');
    }

    /* --------------------------------------------------------
       Tabs and bottom sheet
       -------------------------------------------------------- */
    function switchTab(which) {
        var isSearch = which === 'search';
        $('tabSearch').classList.toggle('is-active', isSearch);
        $('tabRoute').classList.toggle('is-active', !isSearch);
        $('tabSearch').setAttribute('aria-selected', String(isSearch));
        $('tabRoute').setAttribute('aria-selected', String(!isSearch));
        $('paneSearch').classList.toggle('is-active', isSearch);
        $('paneRoute').classList.toggle('is-active', !isSearch);
        $('paneSearch').hidden = !isSearch;
        $('paneRoute').hidden = isSearch;
        openSheet(true);
    }

    function openSheet(force) {
        var panel = $('mapPanel');
        var handle = $('sheetHandle');
        if (!panel) return;
        var open = force === undefined ? !panel.classList.contains('is-open') : force;
        panel.classList.toggle('is-open', open);
        if (handle) handle.setAttribute('aria-expanded', String(open));
    }

    /* --------------------------------------------------------
       Wiring
       -------------------------------------------------------- */
    function wireUp() {
        // Footer year
        var y = $('year');
        if (y) y.textContent = new Date().getFullYear();

        // Tabs
        on($('tabSearch'), 'click', function () { switchTab('search'); });
        on($('tabRoute'), 'click', function () { switchTab('route'); });
        on($('sheetHandle'), 'click', function () { openSheet(); });

        // Search field
        var mapSearchInput = $('mapSearchInput');
        var globalSearchInput = $('searchInput');
        var globalSearchClear = $('clearBtn');
        var clearBtn = $('searchClear');
        var postcodeInput = $('postcodeInput');
        var postcodeClearBtn = $('postcodeClear');
        var postcodeSuggestions = $('postcodeSuggestions');

        on(mapSearchInput, 'input', function () {
            if (mapSearchInput.value) show(clearBtn); else hide(clearBtn);
            if (mapSearchInput.value && postcodeSuggestions.hasAttribute('data-populating')) {
                hide(postcodeSuggestions);
            }
        });
        on(clearBtn, 'click', function () {
            mapSearchInput.value = '';
            hide(clearBtn);
            hide($('searchSuggestions'));
            mapSearchInput.focus();
        });

        on(globalSearchInput, 'input', function () {
            if (globalSearchInput.value) show(globalSearchClear); else hide(globalSearchClear);
            if (globalSearchInput.value.trim().length < 2) hide($('globalSearchSuggestions'));
        });
        on(globalSearchClear, 'click', function () {
            globalSearchInput.value = '';
            hide(globalSearchClear);
            hide($('globalSearchSuggestions'));
            if (typeof window.clearSearch === 'function') window.clearSearch();
            globalSearchInput.focus();
        });
        on($('searchPlacesBtn'), 'click', function () {
            var query = globalSearchInput.value.trim();
            if (query) textSearch(query);
        });

        on(postcodeInput, 'input', function () {
            if (postcodeInput.value) show(postcodeClearBtn); else hide(postcodeClearBtn);
        });
        on(postcodeClearBtn, 'click', function () {
            postcodeInput.value = '';
            hide(postcodeClearBtn);
            hide(postcodeSuggestions);
            postcodeInput.focus();
        });

        function attachPostcodeLookup() {
            if (!postcodeInput || !postcodeSuggestions || !window.NipostPostcode) return;
            window.NipostPostcode.attach(postcodeInput, postcodeSuggestions, {
                onStatus: toast,
                onApply: function (location) {
                    var query = [location.address, location.locality, location.lga, location.state]
                        .filter(Boolean).join(', ');
                    if (!query) {
                        toast('Postcode confirmed, but NIPOST returned no address details to locate.');
                        return;
                    }
                    globalSearchInput.value = query;
                    mapSearchInput.value = query;
                    textSearch(query);
                    resolveRoutePoint(query).then(function (point) {
                        destination = { lat: point.lat, lng: point.lng, label: point.label || query };
                        $('destInput').value = destination.label;
                        map.panTo({ lat: point.lat, lng: point.lng });
                        map.setZoom(Math.max(map.getZoom(), 15));
                        toast('Postcode location confirmed. Choose Directions to use it as a destination.');
                    }).catch(function (error) {
                        console.error('Google Geocoding API v4 could not resolve the postcode address:', safeGoogleMapsError(error));
                        toast('Postcode was confirmed, but Google could not resolve its address.');
                    });
                }
            });
        }

        if (window.NipostPostcode) {
            attachPostcodeLookup();
        } else if (postcodeInput && postcodeSuggestions) {
            var postcodeScript = document.createElement('script');
            postcodeScript.src = '/scripts/nipostPostcode.js';
            postcodeScript.onload = attachPostcodeLookup;
            postcodeScript.onerror = function () { toast('Postcode search could not be loaded.'); };
            document.head.appendChild(postcodeScript);
        }

        attachAutocomplete(mapSearchInput, $('searchSuggestions'), function (item) {
            mapSearchInput.value = item.main + (item.sub ? ', ' + item.sub : '');
            show(clearBtn);
            fetchPlaceDetails(item.id, null, item.raw && item.raw.toPlace ? item.raw.toPlace() : null);
        });

        attachAutocomplete(globalSearchInput, $('globalSearchSuggestions'), function (item) {
            var value = item.main + (item.sub ? ', ' + item.sub : '');
            globalSearchInput.value = value;
            mapSearchInput.value = value;
            show(globalSearchClear);
            window.showNavigationMap();
            fetchPlaceDetails(item.id, null, item.raw && item.raw.toPlace ? item.raw.toPlace() : null);
        });

        attachAutocomplete($('originInput'), $('originSuggestions'), function (item) {
            $('originInput').value = item.main + (item.sub ? ', ' + item.sub : '');
            resolvePlaceLatLng(item.id, function (loc, label) {
                origin = { lat: loc.lat(), lng: loc.lng(), label: label };
            });
        }, false, function (value) {
            resolveRoutePoint(value).then(function (point) {
                origin = point;
                $('originInput').value = point.label || value;
            }).catch(function (error) {
                console.error('Could not resolve route origin:', safeGoogleMapsError(error));
                toast('Google could not resolve the starting point.');
            });
        });

        attachAutocomplete($('destInput'), $('destSuggestions'), function (item) {
            $('destInput').value = item.main + (item.sub ? ', ' + item.sub : '');
            resolvePlaceLatLng(item.id, function (loc, label) {
                destination = { lat: loc.lat(), lng: loc.lng(), label: label };
            });
        }, false, function (value) {
            resolveRoutePoint(value).then(function (point) {
                destination = point;
                $('destInput').value = point.label || value;
            }).catch(function (error) {
                console.error('Could not resolve route destination:', safeGoogleMapsError(error));
                toast('Google could not resolve the destination.');
            });
        });

        Array.prototype.forEach.call(document.querySelectorAll('.explorer-mode'), function (button) {
            button.addEventListener('click', function () {
                explorerSearchMode = button.dataset.searchMode;
                document.querySelectorAll('.explorer-mode').forEach(function (modeButton) {
                    var active = modeButton === button;
                    modeButton.classList.toggle('is-active', active);
                    modeButton.setAttribute('aria-pressed', String(active));
                });
                if (selectedExplorerCategory) runExplorerSearch();
            });
        });
        on($('openNowFilter'), 'change', function (event) {
            openNowOnly = event.target.checked;
            runExplorerSearch();
        });

        // Place card
        on($('placeClose'), 'click', function () {
            hide($('placeCard'));
            if (infoWindow) infoWindow.close();
        });

        on($('resultsClear'), 'click', function () {
            clearResultMarkers();
            hide($('resultsBlock'));
        });

        // Route controls
        on($('focusMapLocation'), 'click', focusMapOnCurrentLocation);
        on($('useLocation'), 'click', function () { useMyLocation(false); });
        on($('routeBtn'), 'click', calculateRoute);
        on($('routeClear'), 'click', clearRoute);

        on($('swapBtn'), 'click', function () {
            var o = origin, d = destination;
            origin = d; destination = o;
            var oi = $('originInput'), di = $('destInput');
            var tmp = oi.value; oi.value = di.value; di.value = tmp;
            if (origin || destination) toast('Start and destination swapped.');
        });

        Array.prototype.forEach.call(document.querySelectorAll('.mode-btn'), function (btn) {
            btn.addEventListener('click', function () {
                Array.prototype.forEach.call(document.querySelectorAll('.mode-btn'), function (b) {
                    b.classList.remove('is-active');
                    b.setAttribute('aria-pressed', 'false');
                });
                btn.classList.add('is-active');
                btn.setAttribute('aria-pressed', 'true');
                travelMode = btn.getAttribute('data-mode');
                if ((origin || $('originInput').value) && (destination || $('destInput').value)) {
                    calculateRoute();
                }
            });
        });

    }

    function resolvePlaceLatLng(placeId, cb) {
        if (!placeApi) return;
        var place = new placeApi({ id: placeId });
        place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] })
            .then(function () {
                var loc = placeLocation(place);
                if (!loc) return;
                cb(loc, placeName(place) || placeAddress(place));
                newSessionToken();
            });
    }

    /* --------------------------------------------------------
       Go
       -------------------------------------------------------- */
    window.initYolaGoogleMap = function () {
        var mapElement = $('map');
        if (!mapElement) return;
        wireUp();
        loadMapsApi();
    };
})();
