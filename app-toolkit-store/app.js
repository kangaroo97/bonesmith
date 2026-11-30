/**
 * Toolkit Store — App-specific interactivity
 *
 * Features:
 * - Sample download: generates a sample cash-flow CSV client-side via Blob
 * - Download tracking with localStorage (bonesmith:toolkit-store:downloads)
 * - Pricing CTA behavior: scroll to sample for free tier, aria-live note for paid tiers
 * - All storage access guarded with try/catch
 */

(function () {
  'use strict';

  // Storage key for download tracking
  var STORAGE_KEY = 'bonesmith:toolkit-store:downloads';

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
  // Download counter
  // ============================================================================

  function getDownloadCount() {
    var data = storageGet(STORAGE_KEY, { samples: 0, lastDownload: null });
    return data.samples || 0;
  }

  function incrementDownloadCount() {
    var data = storageGet(STORAGE_KEY, { samples: 0, lastDownload: null });
    data.samples = (data.samples || 0) + 1;
    data.lastDownload = Date.now();
    storageSet(STORAGE_KEY, data);
    return data.samples;
  }

  function updateDownloadDisplay() {
    var countEl = document.getElementById('download-count');
    if (countEl) {
      countEl.textContent = getDownloadCount();
    }
  }

  // ============================================================================
  // CSV generation and download
  // ============================================================================

  function generateSampleCsv() {
    // Sample cash flow data - 8 weeks
    var rows = [
      'Week,Starting Cash,Inflow,Outflow,Ending Cash,Notes',
      'Week 1,1000,500,350,1150,Initial week',
      'Week 2,1150,600,400,1350,Client payment received',
      'Week 3,1350,450,500,1300,Software subscription due',
      'Week 4,1300,700,300,1700,Good month!',
      'Week 5,1700,550,450,1800,Steady progress',
      'Week 6,1800,400,600,1600,Equipment purchase',
      'Week 7,1600,650,350,1900,Project milestone',
      'Week 8,1900,500,400,2000,Target reached',
    ];
    return rows.join('\n');
  }

  function downloadSample() {
    var csvContent = generateSampleCsv();
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);

    // Create temporary download link
    var link = document.createElement('a');
    link.href = url;
    link.download = 'toolkit-store-sample-cash-flow.csv';

    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up object URL
    URL.revokeObjectURL(url);

    // Update counter
    var newCount = incrementDownloadCount();
    var countEl = document.getElementById('download-count');
    if (countEl) {
      countEl.textContent = newCount;
    }
  }

  // ============================================================================
  // Pricing CTA behavior
  // ============================================================================

  function handlePricingCta(event) {
    var target = event.target;
    if (!target.classList.contains('bs-pricing__cta')) {
      return;
    }

    var href = target.getAttribute('href');

    // Free tier: scroll to sample section
    if (href === '#sample') {
      event.preventDefault();
      var sampleSection = document.getElementById('sample');
      if (sampleSection) {
        sampleSection.scrollIntoView({ behavior: 'smooth' });
        // Focus the download button for keyboard users
        var downloadBtn = sampleSection.querySelector('.bs-sample__cta');
        if (downloadBtn) {
          setTimeout(function () {
            downloadBtn.focus();
          }, 500);
        }
      }
      return;
    }

    // Paid tiers: show aria-live announcement (demo checkout)
    if (href === '#checkout-complete' || href === '#checkout-review') {
      event.preventDefault();
      var announcer = document.getElementById('checkout-announcer');
      if (announcer) {
        var tierName = target.closest('.bs-pricing__tier').querySelector('.bs-pricing__name').textContent;
        announcer.textContent =
          'Demo checkout: "' +
          tierName +
          '" would open a payment page. This is a demonstration — no actual purchase will be made.';
      }
      return;
    }
  }

  // ============================================================================
  // Sample section button handler
  // ============================================================================

  function handleSampleButton(event) {
    var target = event.target;
    if (target.classList.contains('bs-sample__cta')) {
      downloadSample();
    }
  }

  // ============================================================================
  // Initialize
  // ============================================================================

  // Render the sample section text from content data (sample.heading /
  // sample.body / sample.cta). Static HTML is the no-JS fallback.
  function renderSample() {
    var block = document.querySelector('script[type="application/json"]');
    if (!block) return;
    var content;
    try {
      content = JSON.parse(block.textContent);
    } catch (e) {
      return;
    }
    var data = content && content.sample;
    if (!data) return;
    var heading = document.getElementById('sample-heading');
    if (heading && data.heading) heading.textContent = data.heading;
    var body = document.querySelector('.bs-sample__body');
    if (body && data.body) body.textContent = data.body;
    var cta = document.querySelector('.bs-sample__cta');
    if (cta && data.cta) cta.textContent = data.cta;
  }

  function init() {
    renderSample();

    // Update download count display on load
    updateDownloadDisplay();

    // Attach event listeners
    var pricing = document.querySelector('.bs-pricing');
    if (pricing) {
      pricing.addEventListener('click', handlePricingCta);
    }

    var sample = document.querySelector('.bs-sample');
    if (sample) {
      sample.addEventListener('click', handleSampleButton);
    }
  }

  // Run init when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
