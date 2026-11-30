/**
 * Haunted House Party — App-specific interactivity
 *
 * Features:
 * - Costume contest voting with localStorage persistence
 * - RSVP form submission with guest count tracking
 * - Uses window.Bonesmith.storage API for all persistence
 */

(function () {
  'use strict';

  // Storage keys
  var VOTES_KEY = 'bonesmith:haunted-house:votes';
  var RSVP_KEY = 'bonesmith:haunted-house:rsvp';

  // ============================================================================
  // Costume Contest Voting
  // ============================================================================

  var contestForm = document.getElementById('contest-form');
  var voteStatus = document.getElementById('vote-status');

  // Contestants come from content.json (contest.options); the static HTML
  // is the no-JS fallback and these defaults mirror it.
  var contestantIds = ['vampire', 'ghost', 'witch', 'skeleton'];
  var contestantNames = {
    vampire: 'Countess Midnight',
    ghost: 'The Sheet Ghost',
    witch: 'Morgana Hex',
    skeleton: 'Sir Bones',
  };

  function getEmbeddedContent() {
    var block = document.querySelector('script[type="application/json"]');
    if (!block) return null;
    try {
      return JSON.parse(block.textContent);
    } catch (e) {
      return null;
    }
  }

  function slugifyId(value) {
    return String(value || 'option').replace(/[^a-zA-Z0-9_-]/g, '-');
  }

  // Render the contest section from content data (heading, intro, options,
  // results list). Falls back to the static HTML when data is absent.
  function renderContest() {
    var content = getEmbeddedContent();
    var data = content && content.contest;
    if (!data || !Array.isArray(data.options) || data.options.length === 0) return;

    var heading = document.getElementById('contest-heading');
    if (heading && data.heading) heading.textContent = data.heading;
    var intro = document.querySelector('.bs-contest__intro');
    if (intro && data.intro) intro.textContent = data.intro;

    contestantIds = [];
    contestantNames = {};
    data.options.forEach(function (opt) {
      var id = slugifyId(opt.id);
      contestantIds.push(id);
      contestantNames[id] = opt.name || id;
    });

    var fieldset = contestForm ? contestForm.querySelector('.bs-contest__fieldset') : null;
    if (fieldset) {
      var optionsHtml = data.options
        .map(function (opt) {
          var id = slugifyId(opt.id);
          return (
            '<div class="bs-contest__option">' +
            '<input type="radio" id="contest-' +
            id +
            '" name="contestant" value="' +
            escapeHtml(id) +
            '" required>' +
            '<label for="contest-' +
            id +
            '">' +
            '<span class="bs-contest__name">' +
            escapeHtml(opt.name) +
            '</span>' +
            '<span class="bs-contest__costume">' +
            escapeHtml(opt.costume) +
            '</span>' +
            '</label>' +
            '</div>'
          );
        })
        .join('');
      fieldset.innerHTML = '<legend class="visually-hidden">Choose a contestant to vote for</legend>' + optionsHtml;
    }

    var resultsList = document.querySelector('.bs-contest__results-list');
    if (resultsList) {
      resultsList.innerHTML = data.options
        .map(function (opt) {
          var id = slugifyId(opt.id);
          return (
            '<li class="bs-contest__result-item">' +
            '<span class="bs-contest__result-name">' +
            escapeHtml(opt.name) +
            '</span>' +
            '<span class="bs-contest__result-votes" data-contestant="' +
            escapeHtml(id) +
            '">0 votes</span>' +
            '</li>'
          );
        })
        .join('');
    }
  }

  // Initialize vote counts from storage
  function initContest() {
    var votes = getVotes();
    updateResultsDisplay(votes);

    // Check if user has already voted and pre-select their choice
    var userVote = getUserVote();
    if (userVote) {
      var radio = document.getElementById('contest-' + userVote);
      if (radio) {
        radio.checked = true;
      }
      showVoteStatus(userVote);
    }
  }

  // Get all votes from storage
  function getVotes() {
    var data = window.Bonesmith.storage.get(VOTES_KEY, { counts: {}, userVote: null });
    return data.counts || {};
  }

  // Get current user's vote
  function getUserVote() {
    var data = window.Bonesmith.storage.get(VOTES_KEY, { counts: {}, userVote: null });
    return data.userVote || null;
  }

  // Save a vote (one vote per guest: re-submitting the same choice is a
  // no-op, changing choice moves the vote)
  function saveVote(contestantId) {
    var data = window.Bonesmith.storage.get(VOTES_KEY, { counts: {}, userVote: null });
    var counts = data.counts || {};
    var previousVote = data.userVote;

    if (previousVote === contestantId) {
      return counts;
    }

    // If changing vote, decrement previous choice
    if (previousVote) {
      if (counts[previousVote] && counts[previousVote] > 0) {
        counts[previousVote]--;
      }
    }

    // Increment new choice
    if (!counts[contestantId]) {
      counts[contestantId] = 0;
    }
    counts[contestantId]++;

    // Save with user's vote
    window.Bonesmith.storage.set(VOTES_KEY, { counts: counts, userVote: contestantId });

    return counts;
  }

  // Update the results display
  function updateResultsDisplay(votes) {
    contestantIds.forEach(function (id) {
      var voteEl = document.querySelector('[data-contestant="' + id + '"]');
      if (voteEl) {
        var count = votes[id] || 0;
        voteEl.textContent = count + (count === 1 ? ' vote' : ' votes');
      }
    });
  }

  // Show vote status message
  function showVoteStatus(contestantId) {
    if (!voteStatus) return;

    voteStatus.textContent =
      'You voted for ' + (contestantNames[contestantId] || contestantId) + '. Change your vote anytime.';
  }

  // Handle contest form submission
  if (contestForm) {
    contestForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var errorContainer = contestForm.querySelector('.bs-contest__errors');
      if (errorContainer) {
        errorContainer.innerHTML = '';
      }

      // Get selected contestant
      var selected = contestForm.querySelector('input[name="contestant"]:checked');

      if (!selected) {
        if (errorContainer) {
          errorContainer.innerHTML = '<p class="bs-contest__error">Please select a contestant to vote for.</p>';
        }
        return;
      }

      // Save the vote
      var updatedVotes = saveVote(selected.value);

      // Update display
      updateResultsDisplay(updatedVotes);
      showVoteStatus(selected.value);
    });
  }

  // ============================================================================
  // RSVP Form with Guest Count
  // ============================================================================

  var rsvpForm = document.getElementById('rsvp-form');
  var guestCountEl = document.getElementById('guest-count');

  // Initialize guest count display
  function initRsvp() {
    updateGuestCount();
  }

  // Get all RSVP entries
  function getRsvpEntries() {
    var data = window.Bonesmith.storage.get(RSVP_KEY, { entries: [] });
    return data.entries || [];
  }

  // Save an RSVP entry
  function saveRsvpEntry(entry) {
    var data = window.Bonesmith.storage.get(RSVP_KEY, { entries: [] });
    if (!data.entries) {
      data.entries = [];
    }
    entry.timestamp = Date.now();
    data.entries.push(entry);
    window.Bonesmith.storage.set(RSVP_KEY, data);
    return data.entries;
  }

  // Calculate total guest count
  function calculateTotalGuests(entries) {
    return entries.reduce(function (total, entry) {
      return total + (parseInt(entry.guests, 10) || 0);
    }, 0);
  }

  // Update guest count display
  function updateGuestCount() {
    if (!guestCountEl) return;

    var entries = getRsvpEntries();
    var total = calculateTotalGuests(entries);
    var entryCount = entries.length;

    if (total > 0) {
      guestCountEl.innerHTML =
        '<p class="bs-form__guest-count-text">' +
        total +
        (total === 1 ? ' guest' : ' guests') +
        ' from ' +
        entryCount +
        (entryCount === 1 ? ' RSVP' : ' RSVPs') +
        ' so far.</p>';
    }
  }

  // Handle RSVP form submission
  if (rsvpForm) {
    rsvpForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var errors = [];
      var errorContainer = rsvpForm.querySelector('.bs-form__errors');
      if (errorContainer && !errorContainer.id) {
        errorContainer.id = 'form-errors';
      }
      var successMessage = 'You are on the list. See you at sundown — if you dare.';

      // Clear previous errors
      if (errorContainer) {
        errorContainer.innerHTML = '';
      }

      // Reset aria-invalid on all fields
      var inputs = rsvpForm.querySelectorAll('input');
      inputs.forEach(function (input) {
        input.setAttribute('aria-invalid', 'false');
        input.removeAttribute('aria-describedby');
      });

      // Validate required fields
      var isValid = true;

      var nameInput = rsvpForm.querySelector('#form-name');
      var guestsInput = rsvpForm.querySelector('#form-guests');
      var costumeInput = rsvpForm.querySelector('#form-costume');

      // Validate name
      if (nameInput && nameInput.hasAttribute('required')) {
        var nameValue = nameInput.value.trim();
        if (!nameValue) {
          isValid = false;
          errors.push('Your name is required.');
          nameInput.setAttribute('aria-invalid', 'true');
          if (errorContainer) nameInput.setAttribute('aria-describedby', errorContainer.id);
        }
      }

      // Validate guests
      if (guestsInput && guestsInput.hasAttribute('required')) {
        var guestsValue = guestsInput.value.trim();
        if (!guestsValue) {
          isValid = false;
          errors.push('Number of guests is required.');
          guestsInput.setAttribute('aria-invalid', 'true');
          if (errorContainer) guestsInput.setAttribute('aria-describedby', errorContainer.id);
        } else {
          var guestNum = parseInt(guestsValue, 10);
          if (Number.isNaN(guestNum) || guestNum < 1) {
            isValid = false;
            errors.push('Please enter at least 1 guest.');
            guestsInput.setAttribute('aria-invalid', 'true');
            if (errorContainer) guestsInput.setAttribute('aria-describedby', errorContainer.id);
          }
        }
      }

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
      var formData = {
        name: nameInput ? nameInput.value.trim() : '',
        guests: guestsInput ? parseInt(guestsInput.value.trim(), 10) : 1,
        costume: costumeInput ? costumeInput.value.trim() : '',
      };

      // Save to localStorage
      saveRsvpEntry(formData);

      // Show success message
      rsvpForm.innerHTML =
        '<div class="bs-form__success" role="status" aria-live="polite">' +
        '<p>' +
        escapeHtml(successMessage) +
        '</p>' +
        '</div>';

      // Update guest count
      updateGuestCount();
    });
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

  // ============================================================================
  // Initialize on DOM ready
  // ============================================================================

  function init() {
    renderContest();
    initContest();
    initRsvp();
  }

  // Run init when DOM is ready (after skeleton.js has loaded)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
