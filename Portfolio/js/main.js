'use strict';

/*
 * ==========================================================================
 * EASY EDIT: TYPING LINE PHRASES
 * Add, remove, or reorder phrases in this list.
 * Each phrase appears right after the fixed text "I'm ".
 * ==========================================================================
 */
const TYPING_PHRASES = [
  'a software developer',
  'an AI enthusiast'
];

/* Typing animation timing (in milliseconds) */
const TYPING_SETTINGS = {
  typeSpeed: 85,
  deleteSpeed: 45,
  pauseAfterType: 1500,
  pauseAfterDelete: 400
};

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initTypingEffect();
  initMediaPlaceholders();
  initCarousels();
  initCenteredProjectCard();
  initProjectDetailsToggle();
  initCertificateLightbox();
  initConnectReveal();
});

/* ==========================================================================
   STEP 2: MOBILE NAVIGATION MENU
   Handles opening/closing the phone menu button, keyboard Escape support,
   closing after clicking a link, and closing when clicking outside.
   ========================================================================== */
function initMobileMenu() {
  const toggleBtn = document.querySelector('.menu-toggle');
  const nav = document.getElementById('primary-nav');
  if (!toggleBtn || !nav) return;

  const navLinks = nav.querySelectorAll('a');

  function setMenuOpen(isOpen) {
    nav.classList.toggle('is-open', isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  }

  toggleBtn.addEventListener('click', () => {
    const isCurrentlyOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isCurrentlyOpen);
  });

  /* Close menu after choosing a section link or Download Resume */
  navLinks.forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  /* Close menu with the Escape key for keyboard users */
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenuOpen(false);
      toggleBtn.focus();
    }
  });

  /* Close menu when clicking anywhere outside the header */
  document.addEventListener('click', (event) => {
    const header = toggleBtn.closest('.site-header');
    if (nav.classList.contains('is-open') && header && !header.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  /* Reset menu state if the window is resized back to desktop width */
  window.addEventListener('resize', () => {
    if (window.innerWidth > 960 && nav.classList.contains('is-open')) {
      setMenuOpen(false);
    }
  });
}

/* ==========================================================================
   STEP 3: HOME TYPING LINE
   Types each phrase from TYPING_PHRASES after "I'm ", deletes it, and loops.
   Shows the first phrase statically if the user prefers reduced motion.
   ========================================================================== */
function initTypingEffect() {
  const wordEl = document.getElementById('typing-word');
  if (!wordEl || TYPING_PHRASES.length === 0) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let phraseIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let timerId = null;

  function clearTimer() {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
  }

  function step() {
    if (reducedMotionQuery.matches) {
      wordEl.textContent = TYPING_PHRASES[0];
      return;
    }

    const currentPhrase = TYPING_PHRASES[phraseIndex];

    if (!isDeleting) {
      charIndex++;
      wordEl.textContent = currentPhrase.slice(0, charIndex);

      if (charIndex === currentPhrase.length) {
        isDeleting = true;
        timerId = window.setTimeout(step, TYPING_SETTINGS.pauseAfterType);
        return;
      }

      timerId = window.setTimeout(step, TYPING_SETTINGS.typeSpeed);
    } else {
      charIndex--;
      wordEl.textContent = currentPhrase.slice(0, charIndex);

      if (charIndex === 0) {
        isDeleting = false;
        phraseIndex = (phraseIndex + 1) % TYPING_PHRASES.length;
        timerId = window.setTimeout(step, TYPING_SETTINGS.pauseAfterDelete);
        return;
      }

      timerId = window.setTimeout(step, TYPING_SETTINGS.deleteSpeed);
    }
  }

  function startOrReset() {
    clearTimer();
    if (reducedMotionQuery.matches) {
      wordEl.textContent = TYPING_PHRASES[0];
    } else {
      phraseIndex = 0;
      charIndex = 0;
      isDeleting = false;
      wordEl.textContent = '';
      /* Start typing slightly after the slide-in begins */
      timerId = window.setTimeout(step, 500);
    }
  }

  startOrReset();

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', startOrReset);
  } else if (typeof reducedMotionQuery.addListener === 'function') {
    reducedMotionQuery.addListener(startOrReset);
  }
}

/* ==========================================================================
   SHARED MEDIA PLACEHOLDER CHECK
   Checks every project/certificate image box:
   - Empty src or failed image load -> shows the placeholder box (no broken icon)
   - Valid loaded image -> hides the placeholder and shows the image cleanly
   Works automatically for any card copied from the HTML templates!
   ========================================================================== */
function initMediaPlaceholders() {
  const mediaBoxes = document.querySelectorAll('.project-card__media, .cert-media');

  mediaBoxes.forEach((box) => {
    const img = box.querySelector('img');
    if (!img) return;

    const rawSrc = img.getAttribute('src');
    if (!rawSrc || rawSrc.trim() === '') {
      box.classList.remove('has-image');
      if (box.tagName === 'BUTTON') {
        box.setAttribute('aria-disabled', 'true');
        box.setAttribute('tabindex', '-1');
      }
      return;
    }

    function markLoaded() {
      box.classList.add('has-image');
      if (box.tagName === 'BUTTON') {
        box.removeAttribute('aria-disabled');
        box.removeAttribute('tabindex');
      }
    }

    function markMissing() {
      box.classList.remove('has-image');
      if (box.tagName === 'BUTTON') {
        box.setAttribute('aria-disabled', 'true');
        box.setAttribute('tabindex', '-1');
      }
    }

    if (img.complete) {
      if (img.naturalWidth > 0) {
        markLoaded();
      } else {
        markMissing();
      }
    } else {
      img.addEventListener('load', markLoaded);
      img.addEventListener('error', markMissing);
    }
  });
}

/* ==========================================================================
   STEP 5: DRAG / SWIPE / TRACKPAD CAROUSELS
   Adds smooth mouse dragging to every .carousel-track (Projects, Hackathons,
   and Certificates) while preventing accidental link clicks after a drag.
   ========================================================================== */
function initCarousels() {
  const carousels = document.querySelectorAll('.carousel-track');

  carousels.forEach((track) => {
    let isPointerDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let didDrag = false;
    const DRAG_THRESHOLD = 6; /* Pixels moved before a click counts as a drag */

    /* Stop the browser's built-in drag ghost on links and images while dragging */
    track.addEventListener('dragstart', (event) => {
      event.preventDefault();
    });

    track.addEventListener('pointerdown', (event) => {
      /* Only use custom drag for mouse; touch screens get smooth native swiping */
      if (event.pointerType !== 'mouse' || event.button !== 0) return;

      isPointerDown = true;
      didDrag = false;
      startX = event.pageX;
      startScrollLeft = track.scrollLeft;
      track.classList.add('is-dragging');
    });

    track.addEventListener('pointermove', (event) => {
      if (!isPointerDown) return;

      const deltaX = event.pageX - startX;
      if (Math.abs(deltaX) > DRAG_THRESHOLD) {
        didDrag = true;
      }

      if (didDrag) {
        event.preventDefault();
        track.scrollLeft = startScrollLeft - deltaX;
      }
    });

    function endDrag() {
      if (!isPointerDown) return;
      isPointerDown = false;
      track.classList.remove('is-dragging');
    }

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointerleave', endDrag);
    track.addEventListener('pointercancel', endDrag);

    /* Block link/button clicks that happen right at the end of a drag */
    track.addEventListener(
      'click',
      (event) => {
        if (didDrag) {
          event.preventDefault();
          event.stopPropagation();
          didDrag = false;
        }
      },
      true
    );

    /* Let horizontal-friendly mouse wheel / Shift+wheel scroll smoothly too */
    track.addEventListener(
      'wheel',
      (event) => {
        /* If user already swipes horizontally on a trackpad, let browser handle it */
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

        const canScroll = track.scrollWidth > track.clientWidth + 1;
        if (!canScroll) return;

        /* Only hijack vertical wheel while Shift is held so normal page scrolling stays easy */
        if (event.shiftKey) {
          event.preventDefault();
          track.scrollLeft += event.deltaY;
        }
      },
      { passive: false }
    );
  });
}

/* ==========================================================================
   STEP 5: ENLARGE CENTERED PROJECT CARD ON PHONES / TOUCH DEVICES
   Watches horizontal scroll and marks the card closest to the center
   with .is-centered so it grows smoothly.
   ========================================================================== */
function initCenteredProjectCard() {
  const track = document.getElementById('projects-carousel');
  if (!track) return;

  const cards = Array.from(track.querySelectorAll('.project-card'));
  if (cards.length === 0) return;

  let rafId = null;

  function updateCenteredCard() {
    rafId = null;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;

    let closestCard = cards[0];
    let smallestDistance = Infinity;

    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const distance = Math.abs(cardCenter - trackCenter);

      if (distance < smallestDistance) {
        smallestDistance = distance;
        closestCard = card;
      }
    });

    cards.forEach((card) => {
      card.classList.toggle('is-centered', card === closestCard);
    });
  }

  function scheduleUpdate() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(updateCenteredCard);
  }

  track.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  updateCenteredCard();
}

/* ==========================================================================
   STEP 5: PROJECT "MORE DETAILS" EXPAND / COLLAPSE
   Uses event delegation so any new card copied from the HTML template works
   automatically without touching this script.
   ========================================================================== */
function initProjectDetailsToggle() {
  const track = document.getElementById('projects-carousel');
  if (!track) return;

  track.addEventListener('click', (event) => {
    const btn = event.target.closest('.card-details-btn');
    if (!btn) return;

    const card = btn.closest('.project-card');
    if (!card) return;

    const extra = card.querySelector('.project-card__extra');
    const isExpanded = card.classList.toggle('is-expanded');

    btn.setAttribute('aria-expanded', String(isExpanded));
    btn.textContent = isExpanded ? 'Less Details' : 'More Details';

    if (extra) {
      extra.hidden = !isExpanded;
    }
  });
}

/* ==========================================================================
   STEP 6: CERTIFICATE & HACKATHON IMAGE LIGHTBOX
   Opens any loaded certificate image in a larger uncropped overlay with
   its original colors. Closes with the button, backdrop click, or Escape key.
   Works automatically for any card copied from the HTML templates!
   ========================================================================== */
function initCertificateLightbox() {
  const lightbox = document.getElementById('cert-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close');
  const section = document.getElementById('other-details');
  if (!lightbox || !lightboxImg || !lightboxCaption || !closeBtn || !section) return;

  let lastTrigger = null;

  function openLightbox(triggerBtn) {
    const img = triggerBtn.querySelector('.cert-media__img');
    if (!img || !triggerBtn.classList.contains('has-image')) return;

    const card = triggerBtn.closest('.detail-card');
    const titleEl = card ? card.querySelector('.detail-card__title') : null;
    const metaEl = card ? card.querySelector('.detail-card__meta') : null;

    lastTrigger = triggerBtn;
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = titleEl
      ? `${titleEl.textContent.trim()}${metaEl ? ` — ${metaEl.textContent.trim()}` : ''}`
      : img.alt;

    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxImg.src = '';
    document.body.style.overflow = '';
    if (lastTrigger) {
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  section.addEventListener('click', (event) => {
    const triggerBtn = event.target.closest('.cert-media.has-image');
    if (!triggerBtn) return;
    openLightbox(triggerBtn);
  });

  closeBtn.addEventListener('click', closeLightbox);

  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !lightbox.hidden) {
      closeLightbox();
    }
  });
}

/* ==========================================================================
   STEP 7: LET'S CONNECT SCROLL SLIDE-IN
   Triggers the slide-in transition when the Connect panel enters the screen.
   ========================================================================== */
function initConnectReveal() {
  const panel = document.querySelector('.connect-panel');
  if (!panel) return;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotionQuery.matches || !('IntersectionObserver' in window)) {
    panel.classList.add('is-visible');
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          panel.classList.add('is-visible');
          observer.unobserve(panel);
        }
      });
    },
    { threshold: 0.2 }
  );

  observer.observe(panel);
}
