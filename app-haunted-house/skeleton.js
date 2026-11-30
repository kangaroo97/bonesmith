/**
 * Bonesmith Skeleton — Component Behavior and Content Loading
 *
 * Zero-dependency JavaScript for:
 * - Content loading (embedded JSON + HTTP fetch fallback)
 * - Component rendering (nav, hero, cards, chart, pricing, faq, form, footer)
 * - FAQ accordion with keyboard accessibility
 * - Form validation with aria-live error announcements
 * - localStorage persistence with graceful fallback
 */

(function () {
  'use strict';

  // Storage namespace for this app
  var STORAGE_KEY = 'bonesmith:skeleton:form';

  // ============================================================================
  // Storage utilities (with try/catch for unavailable localStorage)
  // ============================================================================

  function storageGet(key, fallback) {
    fallback = arguments.length > 1 ? fallback : null;
    try {
      var stored = localStorage.getItem(key);
      if (stored === null) {
        return fallback;
      }
      return JSON.parse(stored);
    } catch {
      // localStorage unavailable or JSON malformed
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      // localStorage unavailable or quota exceeded
      return false;
    }
  }

  // ============================================================================
  // Content loading (dual-source strategy: embedded JSON + fetch fallback)
  // ============================================================================

  function loadContent() {
    // 1. Parse embedded JSON (always works, even on file://)
    var embedded = document.getElementById('bs-content');
    var content = {};

    if (embedded) {
      try {
        content = JSON.parse(embedded.textContent);
      } catch (e) {
        console.error('Bonesmith: Failed to parse embedded JSON', e);
        return {};
      }
    }

    // 2. Try to fetch content.json over HTTP(S) only
    var protocol = window.location.protocol;
    if (protocol === 'http:' || protocol === 'https:') {
      fetch('./content.json')
        .then(function (response) {
          if (!response.ok) {
            throw new Error('Network response not ok');
          }
          return response.json();
        })
        .then(function (fetched) {
          // 3. Override embedded with fetched (supports live editing)
          window.__bonesmithContent = fetched;
          renderAll(fetched);
        })
        .catch(function (err) {
          // 4. On fetch failure, keep embedded content
          console.warn('Bonesmith: fetch failed, using embedded content', err);
          window.__bonesmithContent = content;
          renderAll(content);
        });
    } else {
      // file:// protocol — use embedded only
      window.__bonesmithContent = content;
      renderAll(content);
    }

    return content;
  }

  // ============================================================================
  // Render functions for each component
  // ============================================================================

  function renderNav(data) {
    if (!data) return;

    var nav = document.querySelector('.bs-nav');
    if (!nav) return;

    // Render logo
    var logo = nav.querySelector('.bs-nav__logo');
    if (logo && data.logo) {
      logo.textContent = data.logo;
    }

    // Render menu links
    var menu = nav.querySelector('.bs-nav__menu');
    if (menu && data.links && Array.isArray(data.links)) {
      menu.innerHTML = data.links
        .map(function (link) {
          return (
            '<li><a class="bs-nav__link" href="' +
            escapeHtml(safeHref(link.href)) +
            '">' +
            escapeHtml(link.label) +
            '</a></li>'
          );
        })
        .join('');
    }
  }

  function renderHero(data) {
    if (!data) return;

    var hero = document.querySelector('.bs-hero');
    if (!hero) return;

    // Render heading
    var heading = hero.querySelector('#hero-heading');
    if (heading && data.heading) {
      heading.textContent = data.heading;
    }

    // Render body
    var body = hero.querySelector('.bs-hero__body');
    if (body && data.body) {
      body.textContent = data.body;
    }

    // Render CTA
    var cta = hero.querySelector('.bs-hero__cta');
    if (cta && data.cta) {
      cta.textContent = data.cta.label || '';
      if (data.cta.href) {
        cta.setAttribute('href', safeHref(data.cta.href));
      }
    }
  }

  function renderCards(data) {
    if (!data) return;

    var cards = document.querySelector('.bs-cards');
    if (!cards) return;

    // Render heading
    var heading = cards.querySelector('#cards-heading');
    if (heading && data.heading) {
      heading.textContent = data.heading;
    }

    // Render card items
    var grid = cards.querySelector('.bs-cards__grid');
    if (grid && data.items && Array.isArray(data.items)) {
      grid.innerHTML = data.items
        .map(function (item) {
          var iconSvg = '';
          if (item.icon) {
            iconSvg =
              '<svg class="bs-card__icon" aria-hidden="true"><use href="#icon-' +
              escapeHtml(item.icon) +
              '"></use></svg>';
          }
          return (
            '<li class="bs-card">' +
            iconSvg +
            '<h3 class="bs-card__title">' +
            escapeHtml(item.title) +
            '</h3>' +
            '<p class="bs-card__text">' +
            escapeHtml(item.text) +
            '</p>' +
            '</li>'
          );
        })
        .join('');
    }
  }

  function renderChart(data) {
    if (!data) return;

    var chart = document.querySelector('.bs-chart');
    if (!chart) return;

    // Render heading
    var heading = chart.querySelector('#chart-heading');
    if (heading && data.heading) {
      heading.textContent = data.heading;
    }

    // Render chart container with SVG
    var container = chart.querySelector('.bs-chart__container');
    if (container && data.bars && Array.isArray(data.bars)) {
      // Set aria-label from summary
      if (data.summary) {
        container.setAttribute('aria-label', data.summary);
      }

      // Calculate max value for scaling. Values are sanitized to finite,
      // non-negative numbers so malformed content can never produce NaN
      // geometry or inject markup through the value/unit text.
      function barValue(bar) {
        var v = Number(bar && bar.value);
        return isFinite(v) && v > 0 ? v : 0;
      }
      var maxVal = 0;
      data.bars.forEach(function (bar) {
        var v = barValue(bar);
        if (v > maxVal) maxVal = v;
      });
      if (maxVal <= 0) maxVal = 1;

      // Bar chart dimensions
      var chartWidth = 400;
      var chartHeight = 200;
      var barPadding = 20;
      var barWidth = Math.max(1, (chartWidth - (data.bars.length + 1) * barPadding) / data.bars.length);
      var unit = escapeHtml(typeof data.unit === 'string' ? data.unit : '');

      // Generate SVG bars
      var svgContent =
        '<svg viewBox="0 0 ' +
        chartWidth +
        ' ' +
        chartHeight +
        '" width="' +
        chartWidth +
        '" height="' +
        chartHeight +
        '" aria-hidden="true">';

      data.bars.forEach(function (bar, index) {
        var value = barValue(bar);
        var barHeight = Math.max(1, (value / maxVal) * (chartHeight - 40));
        var x = barPadding + index * (barWidth + barPadding);
        var y = chartHeight - barHeight - 20;

        svgContent +=
          '<rect x="' +
          x +
          '" y="' +
          y +
          '" width="' +
          barWidth +
          '" height="' +
          barHeight +
          '" style="fill:var(--color-accent)" rx="4"></rect>';
        svgContent +=
          '<text x="' +
          (x + barWidth / 2) +
          '" y="' +
          (chartHeight - 5) +
          '" text-anchor="middle" style="fill:var(--color-text)" font-size="10">' +
          escapeHtml(bar.label) +
          '</text>';
        svgContent +=
          '<text x="' +
          (x + barWidth / 2) +
          '" y="' +
          (y - 5) +
          '" text-anchor="middle" style="fill:var(--color-muted)" font-size="10">' +
          value +
          unit +
          '</text>';
      });

      svgContent += '</svg>';
      container.innerHTML = svgContent;
    }

    // Update data table
    var table = chart.querySelector('.bs-chart__data');
    if (table && data.bars && Array.isArray(data.bars)) {
      var caption = table.querySelector('caption');
      if (caption && data.heading) {
        caption.textContent = data.heading + (data.unit ? ' (' + data.unit + ')' : '');
      }

      var tbody = table.querySelector('tbody');
      if (tbody) {
        tbody.innerHTML = data.bars
          .map(function (bar) {
            var v = Number(bar && bar.value);
            var shown = isFinite(v) ? v : 0;
            return '<tr><td>' + escapeHtml(bar.label) + '</td><td>' + shown + '</td></tr>';
          })
          .join('');
      }
    }
  }

  function renderPricing(data) {
    if (!data) return;

    var pricing = document.querySelector('.bs-pricing');
    if (!pricing) return;

    // Render heading
    var heading = pricing.querySelector('#pricing-heading');
    if (heading && data.heading) {
      heading.textContent = data.heading;
    }

    // Render pricing tiers
    var grid = pricing.querySelector('.bs-pricing__grid');
    if (grid && data.tiers && Array.isArray(data.tiers)) {
      grid.innerHTML = data.tiers
        .map(function (tier) {
          var featuredClass = tier.featured ? ' bs-pricing__tier--featured' : '';
          var featuresHtml = '';
          if (tier.features && Array.isArray(tier.features)) {
            featuresHtml =
              '<ul class="bs-pricing__features" role="list">' +
              tier.features
                .map(function (f) {
                  return '<li>' + escapeHtml(f) + '</li>';
                })
                .join('') +
              '</ul>';
          }
          return (
            '<li class="bs-pricing__tier' +
            featuredClass +
            '">' +
            '<h3 class="bs-pricing__name">' +
            escapeHtml(tier.name) +
            '</h3>' +
            '<p class="bs-pricing__price">' +
            escapeHtml(tier.price) +
            '</p>' +
            '<p class="bs-pricing__period">' +
            escapeHtml(tier.period) +
            '</p>' +
            featuresHtml +
            '<a class="bs-pricing__cta" href="' +
            escapeHtml(safeHref(tier.ctaHref || '#')) +
            '">' +
            escapeHtml(tier.cta) +
            '</a>' +
            '</li>'
          );
        })
        .join('');
    }
  }

  function renderFaq(data) {
    if (!data) return;

    var faq = document.querySelector('.bs-faq');
    if (!faq) return;

    // Render heading
    var heading = faq.querySelector('#faq-heading');
    if (heading && data.heading) {
      heading.textContent = data.heading;
    }

    // Render FAQ items
    var list = faq.querySelector('.bs-faq__list');
    if (list && data.items && Array.isArray(data.items)) {
      list.innerHTML = data.items
        .map(function (item, index) {
          var triggerId = 'faq-trigger-' + (index + 1);
          var answerId = 'faq-answer-' + (index + 1);
          return (
            '<div class="bs-faq__item">' +
            '<dt>' +
            '<button class="bs-faq__trigger" type="button" aria-expanded="false" aria-controls="' +
            answerId +
            '" id="' +
            triggerId +
            '">' +
            escapeHtml(item.q) +
            '</button>' +
            '</dt>' +
            '<dd class="bs-faq__panel" id="' +
            answerId +
            '" role="region" aria-labelledby="' +
            triggerId +
            '" hidden>' +
            escapeHtml(item.a) +
            '</dd>' +
            '</div>'
          );
        })
        .join('');
    }

    // Re-attach event listeners after re-render
    initFaqAccordion();
  }

  function renderForm(data) {
    if (!data) return;

    var formSection = document.querySelector('.bs-form');
    if (!formSection) return;

    // Render heading
    var heading = formSection.querySelector('#form-heading');
    if (heading && data.heading) {
      heading.textContent = data.heading;
    }

    // Render form fields
    var form = formSection.querySelector('.bs-form__form');
    if (form && data.fields && Array.isArray(data.fields)) {
      var submitText = data.submit || 'Submit';
      var fieldsHtml = data.fields
        .map(function (field) {
          var requiredAttr = field.required ? ' required' : '';
          var requiredLabel = field.required ? ' (required)' : '';
          // The id/for slug is sanitized to a safe charset so a hostile
          // field name can never break out of the attribute.
          var fieldId = 'form-' + String(field.name || 'field').replace(/[^a-zA-Z0-9_-]/g, '-');
          var inputHtml;

          if (field.type === 'textarea') {
            inputHtml =
              '<textarea id="' +
              fieldId +
              '" name="' +
              escapeHtml(field.name) +
              '"' +
              requiredAttr +
              ' aria-invalid="false"></textarea>';
          } else {
            inputHtml =
              '<input type="' +
              escapeHtml(field.type) +
              '" id="' +
              fieldId +
              '" name="' +
              escapeHtml(field.name) +
              '"' +
              requiredAttr +
              ' aria-invalid="false">';
          }

          return (
            '<div class="bs-form__field">' +
            '<label for="' +
            fieldId +
            '">' +
            escapeHtml(field.label) +
            requiredLabel +
            '</label>' +
            inputHtml +
            '</div>'
          );
        })
        .join('');

      form.innerHTML =
        fieldsHtml +
        '<div class="bs-form__errors" aria-live="polite" aria-atomic="true"></div>' +
        '<button class="bs-form__submit" type="submit">' +
        escapeHtml(submitText) +
        '</button>';
    }

    // Store success message for later use
    if (data.success) {
      formSection.dataset.successMessage = data.success;
    }
  }

  function renderFooter(data) {
    if (!data) return;

    var footer = document.querySelector('.bs-footer');
    if (!footer) return;

    // Render footer text
    var text = footer.querySelector('.bs-footer__text');
    if (text && data.text) {
      text.textContent = data.text;
    }

    // Render footer links
    var links = footer.querySelector('.bs-footer__links');
    if (links && data.links && Array.isArray(data.links)) {
      links.innerHTML = data.links
        .map(function (link) {
          return '<li><a href="' + escapeHtml(safeHref(link.href)) + '">' + escapeHtml(link.label) + '</a></li>';
        })
        .join('');
    }
  }

  // ============================================================================
  // Render all components from content object
  // ============================================================================

  function renderAll(content) {
    if (!content || typeof content !== 'object') return;

    renderNav(content.nav);
    renderHero(content.hero);
    renderCards(content.cards);
    renderChart(content.chart);
    renderPricing(content.pricing);
    renderFaq(content.faq);
    renderForm(content.form);
    renderFooter(content.footer);

    // Update page title if site data present
    if (content.site && content.site.title) {
      document.title = content.site.title;
    }
  }

  // ============================================================================
  // FAQ Accordion behavior
  // ============================================================================

  function initFaqAccordion() {
    var triggers = document.querySelectorAll('.bs-faq__trigger');

    triggers.forEach(function (trigger) {
      // Remove any existing listener by cloning (simple approach)
      var newTrigger = trigger.cloneNode(true);
      trigger.parentNode.replaceChild(newTrigger, trigger);

      // Native <button> activation (Enter/Space) fires click, so a single
      // click listener is the complete keyboard+pointer pattern.
      newTrigger.addEventListener('click', function (e) {
        e.preventDefault();
        toggleFaqItem(this);
      });
    });
  }

  function toggleFaqItem(trigger) {
    var controlsId = trigger.getAttribute('aria-controls');
    var panel = document.getElementById(controlsId);
    if (!panel) return;

    var isExpanded = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', String(!isExpanded));
    panel.hidden = isExpanded;
  }

  // ============================================================================
  // Navigation mobile toggle
  // ============================================================================

  function initNavToggle() {
    var toggle = document.querySelector('.bs-nav__toggle');
    var menu = document.querySelector('.bs-nav__menu');

    if (!toggle || !menu) return;

    // The menu ships visible so navigation works without JavaScript.
    // With JavaScript, the .js class (set in <head> before first paint)
    // keeps it collapsed on small screens until toggled open here; the
    // desktop stylesheet always shows the menu.
    var mobileQuery = window.matchMedia('(max-width: 39.9375rem)');
    function syncMenuForViewport() {
      toggle.setAttribute('aria-expanded', 'false');
      menu.removeAttribute('data-open');
    }
    syncMenuForViewport();
    if (typeof mobileQuery.addEventListener === 'function') {
      mobileQuery.addEventListener('change', syncMenuForViewport);
    }

    toggle.addEventListener('click', function () {
      var isExpanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isExpanded));
      if (isExpanded) {
        menu.removeAttribute('data-open');
      } else {
        menu.setAttribute('data-open', 'true');
      }
    });

    // Close menu on Escape, wherever focus is
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        toggle.setAttribute('aria-expanded', 'false');
        menu.removeAttribute('data-open');
        toggle.focus();
      }
    });
  }

  // ============================================================================
  // Form validation and submission
  // ============================================================================

  function initForm() {
    var form = document.querySelector('.bs-form__form');
    if (!form) return;

    // Apps may own their form handling (data-app-form); the skeleton
    // handler must not double-handle those submissions.
    if (form.hasAttribute('data-app-form')) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var errors = [];
      var errorContainer = form.querySelector('.bs-form__errors');
      if (errorContainer && !errorContainer.id) {
        errorContainer.id = 'form-errors';
      }
      var formSection = document.querySelector('.bs-form');
      var successMessage = formSection ? formSection.dataset.successMessage : 'Thanks! Your submission was saved.';

      // Clear previous errors
      if (errorContainer) {
        errorContainer.innerHTML = '';
      }

      // Reset aria-invalid on all fields
      var inputs = form.querySelectorAll('input, textarea');
      inputs.forEach(function (input) {
        input.setAttribute('aria-invalid', 'false');
        input.removeAttribute('aria-describedby');
      });

      // Validate required fields
      var isValid = true;
      inputs.forEach(function (input) {
        if (input.hasAttribute('required')) {
          var value = input.value.trim();
          if (!value) {
            isValid = false;
            var label = form.querySelector('label[for="' + input.id + '"]');
            var labelText = label ? label.textContent.replace(/\s*\(required\)\s*/i, '') : input.name;
            errors.push(labelText + ' is required.');
            input.setAttribute('aria-invalid', 'true');
            if (errorContainer) input.setAttribute('aria-describedby', errorContainer.id);
          } else if (input.type === 'email' && !isValidEmail(value)) {
            isValid = false;
            errors.push('Please enter a valid email address.');
            input.setAttribute('aria-invalid', 'true');
            if (errorContainer) input.setAttribute('aria-describedby', errorContainer.id);
          }
        }
      });

      if (!isValid) {
        // Display errors in aria-live region
        if (errorContainer) {
          errorContainer.innerHTML = errors
            .map(function (err) {
              return '<p class="bs-form__error">' + escapeHtml(err) + '</p>';
            })
            .join('');
        }
        return;
      }

      // Collect form data
      var formData = {};
      inputs.forEach(function (input) {
        formData[input.name] = input.value.trim();
      });
      formData.timestamp = Date.now();

      // Persist to localStorage
      var existing = storageGet(STORAGE_KEY, { entries: [] });
      if (!existing.entries) {
        existing.entries = [];
      }
      existing.entries.push(formData);
      storageSet(STORAGE_KEY, existing);

      // Show success message
      form.innerHTML =
        '<div class="bs-form__success" role="status" aria-live="polite">' +
        '<p>' +
        escapeHtml(successMessage) +
        '</p>' +
        '</div>';
    });
  }

  function isValidEmail(email) {
    // Simple email validation
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // ============================================================================
  // HTML escaping utility
  // ============================================================================

  function escapeHtml(str) {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Only allow safe link targets from content data: in-page anchors,
  // relative paths, and http(s)/mailto/tel. Anything else (javascript:,
  // data:, vbscript:, ...) becomes a harmless '#'.
  function safeHref(href) {
    if (typeof href !== 'string') return '#';
    var trimmed = href.trim();
    if (
      trimmed.charAt(0) === '#' ||
      trimmed.charAt(0) === '/' ||
      trimmed.indexOf('./') === 0 ||
      trimmed.indexOf('../') === 0 ||
      /^https?:\/\//i.test(trimmed) ||
      /^mailto:/i.test(trimmed) ||
      /^tel:/i.test(trimmed) ||
      /^[a-z0-9._~/-]+$/i.test(trimmed)
    ) {
      return trimmed;
    }
    return '#';
  }

  // ============================================================================
  // Initialize on DOM ready
  // ============================================================================

  function init() {
    loadContent();
    initNavToggle();
    initFaqAccordion();
    initForm();
  }

  // Run init when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ============================================================================
  // Public API
  // ============================================================================

  window.Bonesmith = {
    loadContent: loadContent,
    renderAll: renderAll,
    storage: {
      get: storageGet,
      set: storageSet,
    },
  };
})();
