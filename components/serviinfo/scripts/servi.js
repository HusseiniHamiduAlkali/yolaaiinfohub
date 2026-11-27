(function () {
    "use strict";

    async function populateCategoryAndAreaDropdowns() {
        var apiBase = typeof window.getApiBase === "function" ? window.getApiBase() : (window.API_BASE || window.location.origin);
        try {
            var response = await fetch(apiBase + "/api/content/professionals");
            if (!response.ok) throw new Error("Could not fetch categories and areas.");
            var data = await response.json();
            if (!Array.isArray(data.categories) || !data.categories.length ||
                !Array.isArray(data.areas) || !data.areas.length) {
                throw new Error("The server returned an invalid category or area list.");
            }

            function updateOptions(select, values, placeholder) {
                if (!select) return;
                var previousValue = select.value;
                select.replaceChildren(new Option(placeholder, ""));
                values.forEach(function (value) {
                    select.add(new Option(value, value));
                });
                if (values.includes(previousValue)) select.value = previousValue;
            }

            updateOptions(document.getElementById("category"), data.categories, "Select a category");
            updateOptions(document.getElementById("area"), data.areas, "Select an area");
        } catch (error) {
            console.error("Unable to refresh ServiInfo categories and areas; using the page defaults.", error);
        }
    }

    function initializeServiPage() {
        var yearEl = document.getElementById("year");
        if (yearEl) yearEl.textContent = new Date().getFullYear();

        document.querySelectorAll(".avatar img").forEach(function (img) {
            if (img.dataset.fallbackBound === "true") return;
            img.dataset.fallbackBound = "true";
            img.addEventListener("error", function () {
                var holder = img.parentElement;
                var name = holder && holder.getAttribute("data-initials") || (img.alt || "?");
                if (!holder) return;
                holder.textContent = name
                    .split(/\s+/).filter(Boolean).slice(0, 2)
                    .map(function (w) { return w[0].toUpperCase(); }).join("");
            });
        });

        var joinForm = document.getElementById("joinForm");
        if (joinForm) {
            populateCategoryAndAreaDropdowns();
            var success = document.getElementById("joinSuccess");
            var isSubmitting = false;

            function showJoinMessage(titleText, messageText, isError) {
                if (!success) return;
                var icon = success.querySelector("i");
                var content = success.querySelector("div");
                if (icon) {
                    icon.className = isError
                        ? "fas fa-circle-exclamation"
                        : "fas fa-circle-check";
                }
                if (content) {
                    var title = document.createElement("strong");
                    title.textContent = titleText;
                    var detail = document.createElement("div");
                    detail.textContent = messageText;
                    content.replaceChildren(title, detail);
                }
                success.classList.toggle("form-error-state", isError);
                success.setAttribute("role", isError ? "alert" : "status");
                success.setAttribute("aria-live", isError ? "assertive" : "polite");
                success.hidden = false;
                success.scrollIntoView({ behavior: "smooth", block: "center" });
            }

            joinForm.addEventListener("submit", async function (e) {
                e.preventDefault();
                var valid = true;
                var firstInvalidField = null;

                joinForm.querySelectorAll("input, select, textarea").forEach(function (field) {
                    var wrap = field.closest(".form-field");
                    var err = wrap ? wrap.querySelector(".form-error") : null;
                    var ok = field.checkValidity() && (!field.required || field.value.trim() !== "");
                    if (wrap) wrap.classList.toggle("invalid", !ok);
                    field.setAttribute("aria-invalid", ok ? "false" : "true");
                    if (err) err.textContent = ok ? "" : (field.validationMessage || "Please check this field.");
                    if (!ok && !firstInvalidField) firstInvalidField = field;
                    if (!ok) valid = false;
                });

                if (!valid) {
                    if (success) success.hidden = true;
                    if (firstInvalidField) firstInvalidField.focus();
                    return;
                }
                if (isSubmitting) return;

                var submitButton = joinForm.querySelector('button[type="submit"]');
                var apiBase = typeof window.getApiBase === "function" ? window.getApiBase() : (window.API_BASE || window.location.origin);
                var formData = new FormData(joinForm);
                function fieldValue(name) {
                    return String(formData.get(name) || "").trim();
                }
                var payload = {
                    displayName: fieldValue("fullName"),
                    profession: fieldValue("profession"),
                    category: fieldValue("category"),
                    area: fieldValue("area"),
                    postcode: fieldValue("postcode"),
                    yearsExperience: Number(fieldValue("experience")),
                    phone: fieldValue("phone"),
                    email: fieldValue("email"),
                    price: fieldValue("price"),
                    serviceTags: fieldValue("skills").split(",").map(function (skill) {
                        return skill.trim();
                    }).filter(Boolean),
                    bio: fieldValue("bio")
                };
                isSubmitting = true;
                if (submitButton) {
                    submitButton.disabled = true;
                    submitButton.setAttribute("aria-busy", "true");
                }
                try {
                    var response = await fetch(apiBase + "/api/content/professionals/submissions", {
                        method: "POST",
                        credentials: "include",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    var result = await response.json().catch(function () { return {}; });
                    if (!response.ok) throw new Error(result.error || "Unable to submit your listing.");
                    showJoinMessage(
                        "Listing submitted for review.",
                        result.message || "Our team will review your details and reach out on the number you provided.",
                        false
                    );
                    joinForm.reset();
                } catch (error) {
                    showJoinMessage(
                        "Submission could not be sent.",
                        error.message || "Unable to submit your listing. Please try again.",
                        true
                    );
                } finally {
                    isSubmitting = false;
                    if (submitButton) {
                        submitButton.disabled = false;
                        submitButton.removeAttribute("aria-busy");
                    }
                }
            });

            var postcodeInput = document.getElementById("join-postcode");
            if (postcodeInput && window.NipostPostcode) {
                window.NipostPostcode.attach(postcodeInput, document.getElementById("join-postcode-suggestions"), {
                    onApply: function (location) {
                        postcodeInput.value = location.postcode;
                        var area = document.getElementById("area");
                        var option = Array.prototype.find.call(area.options, function (candidate) {
                            return candidate.text.trim().toLowerCase() === location.locality.toLowerCase() ||
                                candidate.value.trim().toLowerCase() === location.locality.toLowerCase();
                        });
                        if (option) area.value = option.value;
                    }
                });
            }

            joinForm.querySelectorAll("input, select, textarea").forEach(function (field) {
                function updateFieldValidation() {
                    var wrap = field.closest(".form-field");
                    if (wrap && wrap.classList.contains("invalid")) {
                        var ok = field.checkValidity() && (!field.required || field.value.trim() !== "");
                        wrap.classList.toggle("invalid", !ok);
                        field.setAttribute("aria-invalid", ok ? "false" : "true");
                        var err = wrap.querySelector(".form-error");
                        if (err) err.textContent = ok ? "" : (field.validationMessage || "Please check this field.");
                    }
                }
                field.addEventListener("input", updateFieldValidation);
                field.addEventListener("change", updateFieldValidation);
            });
        }

        var grid = document.getElementById("proGrid");
        if (!grid) return false;
        if (grid.dataset.initialized === "true") return true;

        var cards = Array.prototype.slice.call(grid.querySelectorAll(".pro-card"));
        var searchInputs = [document.getElementById("qInput"), document.getElementById("qInputM")].filter(Boolean);
        var areaSelects = [document.getElementById("areaSelect"), document.getElementById("areaSelectM")].filter(Boolean);
        var searchInput = searchInputs[0];
        var areaSelect = areaSelects[0];
        var sortSelect = document.getElementById("sortSelect");
        var ratingSelect = document.getElementById("ratingSelect");
        var openOnly = document.getElementById("openOnly");
        var verifiedOnly = document.getElementById("verifiedOnly");
        var noResults = document.getElementById("noResults");
        var countEl = document.getElementById("resultCount");
        var searchForms = [document.getElementById("searchForm"), document.getElementById("searchFormM")].filter(Boolean);
        var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
        var currentCategory = "All";

        function setQuery(value) {
            searchInputs.forEach(function (el) { el.value = value; });
        }

        function setArea(value) {
            areaSelects.forEach(function (el) { el.value = value; });
        }

        function text(card) {
            return (card.dataset.name + " " + card.dataset.role + " " + card.dataset.tags + " " + card.dataset.area).toLowerCase();
        }

        function sortCards(list) {
            var mode = sortSelect ? sortSelect.value : "rating";
            var sorted = list.slice();
            sorted.sort(function (a, b) {
                if (mode === "reviews") return +b.dataset.reviews - +a.dataset.reviews;
                if (mode === "experience") return +b.dataset.exp - +a.dataset.exp;
                if (mode === "newest") return +b.dataset.added - +a.dataset.added;
                if (mode === "name") return a.dataset.name.localeCompare(b.dataset.name);
                return +b.dataset.rating - +a.dataset.rating;
            });
            sorted.forEach(function (c) { grid.appendChild(c); });
        }

        function apply() {
            var q = (searchInput && searchInput.value ? searchInput.value : "").trim().toLowerCase();
            var area = areaSelect ? areaSelect.value : "All";
            var minRating = ratingSelect ? parseFloat(ratingSelect.value) : 0;
            var visible = [];

            cards.forEach(function (card) {
                var ok =
                    (currentCategory === "All" || card.dataset.category === currentCategory) &&
                    (area === "All" || card.dataset.area === area) &&
                    (!q || text(card).indexOf(q) !== -1) &&
                    (parseFloat(card.dataset.rating) >= minRating) &&
                    (!openOnly || !openOnly.checked || card.dataset.open === "true") &&
                    (!verifiedOnly || !verifiedOnly.checked || card.dataset.verified === "true");

                card.hidden = !ok;
                if (ok) visible.push(card);
            });

            sortCards(visible);
            if (noResults) noResults.hidden = visible.length > 0;
            if (countEl) countEl.innerHTML = "<strong>" + visible.length + "</strong> professional" + (visible.length === 1 ? "" : "s") + " found";
        }

        chips.forEach(function (chip) {
            chip.addEventListener("click", function () {
                chips.forEach(function (c) { c.setAttribute("aria-selected", "false"); });
                chip.setAttribute("aria-selected", "true");
                currentCategory = chip.dataset.filter;
                apply();
            });
        });

        document.querySelectorAll(".hint-tag").forEach(function (tag) {
            tag.addEventListener("click", function () {
                setQuery(tag.dataset.term || tag.textContent.trim());
                apply();
                var section = document.getElementById("directory");
                if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
            });
        });

        searchInputs.forEach(function (el) {
            el.addEventListener("input", function () { setQuery(el.value); apply(); });
        });

        areaSelects.forEach(function (el) {
            el.addEventListener("change", function () { setArea(el.value); apply(); });
        });

        [sortSelect, ratingSelect, openOnly, verifiedOnly].forEach(function (el) {
            if (el) el.addEventListener("change", apply);
        });

        searchForms.forEach(function (form) {
            form.addEventListener("submit", function (e) {
                e.preventDefault();
                apply();
                var section = document.getElementById("directory");
                if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
            });
        });

        grid.dataset.initialized = "true";
        apply();

        var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce || !("IntersectionObserver" in window)) {
            cards.forEach(function (c) { c.classList.add("in"); });
        } else {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("in");
                        io.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
            cards.forEach(function (c) { io.observe(c); });
        }

        return true;
    }

    // Only register as fallback — serviinfo.js takes precedence if already loaded.
    if (!window.initServiDirectory) {
      window.initServiDirectory = initializeServiPage;
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeServiPage);
    } else {
        initializeServiPage();
    }
})();
