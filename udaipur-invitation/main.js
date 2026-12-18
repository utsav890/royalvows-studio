/**
 * ============================================================================
 * UDAIPUR LAKE PALACE — DYNAMIC INVITATION & CUSTOMIZER STUDIO
 * ============================================================================
 * Single source of truth: `inviteData` (persisted in localStorage).
 * When exported as Guest HTML (`window.GUEST_MODE = true`), edit controls are
 * removed and `window.DEFAULT_INVITE` is baked directly into the page.
 */

const STORAGE_KEY = 'udaipur_wedding_invite_v1';

const clone = (obj) => JSON.parse(JSON.stringify(obj));

function loadInviteState() {
  const fallback = clone(window.DEFAULT_INVITE);
  if (window.GUEST_MODE) return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return mergeInviteData(fallback, parsed);
  } catch {
    return fallback;
  }
}

function mergeInviteData(base, incoming) {
  if (!incoming || typeof incoming !== 'object') return base;
  return {
    theme: incoming.theme === 'pastel-floral' ? 'pastel-floral' : 'royal-palace',
    opening: { ...base.opening, ...(incoming.opening || {}) },
    music: { ...base.music, ...(incoming.music || {}) },
    hero: { ...base.hero, ...(incoming.hero || {}) },
    moments: Array.isArray(incoming.moments) ? incoming.moments : base.moments,
    festivities: {
      ...base.festivities,
      ...(incoming.festivities || {}),
      events: Array.isArray(incoming.festivities?.events)
        ? incoming.festivities.events
        : base.festivities.events,
    },
    venueSection: { ...base.venueSection, ...(incoming.venueSection || {}) },
    rsvp: { ...base.rsvp, ...(incoming.rsvp || {}) },
    sharing: { ...base.sharing, ...(incoming.sharing || {}) },
    footer: { ...base.footer, ...(incoming.footer || {}) },
  };
}

let inviteData = loadInviteState();
let revealObserver = null;
let audioEngine = null;

function saveInviteState() {
  if (window.GUEST_MODE) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(inviteData));
  } catch (err) {
    console.warn('Could not save invite state to localStorage:', err);
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Resize & compress local uploaded images via <canvas> to keep localStorage fast
 * and exported standalone HTML lightweight.
 */
function optimizeImageFile(file, maxWidth = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  audioEngine = createAmbientAudio(inviteData.music);

  renderAll();

  initCurtainReveal();
  initMusicPlayer();
  initThemeToggle();
  initHamburgerMenu();
  initCountdown();
  initRsvpModal();

  if (!window.GUEST_MODE) {
    initEditorDrawer();
  } else {
    document.getElementById('edit-toggle-btn')?.remove();
    document.getElementById('guest-preview-exit-btn')?.remove();
    document.getElementById('editor-backdrop')?.remove();
    document.getElementById('editor-drawer')?.remove();
  }
});

/* ==========================================================================
   RENDERERS (READ FROM `inviteData`)
   ========================================================================== */
function renderAll() {
  renderTheme();
  renderOpening();
  renderHero();
  renderMoments();
  renderEvents();
  renderVenue();
  renderRsvpSection();
  renderSharingMeta();
  renderFooter();
  updateCountdownTick();
}

function renderTheme() {
  const theme = inviteData.theme === 'pastel-floral' ? 'pastel-floral' : 'royal-palace';
  document.body.setAttribute('data-theme', theme);
  const label = document.getElementById('theme-toggle-label');
  if (label) {
    label.textContent = theme === 'pastel-floral' ? 'Royal Palace' : 'Pastel Floral';
  }
}

function renderOpening() {
  const skipBtn = document.getElementById('skip-opening-btn');
  if (skipBtn) {
    skipBtn.textContent = inviteData.opening?.skipLabel || 'Skip opening';
  }
}

function renderHero() {
  const { hero, footer } = inviteData;
  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value || '';
  };

  setText('gate-monogram', footer.monogram);
  setText('drawer-monogram', footer.monogram);
  setText('hero-together', hero.tagline);
  setText('hero-date', hero.displayDate);
  setText('hero-venue', hero.venue);

  const noteEl = document.getElementById('hero-note');
  if (noteEl) {
    const hasNote = Boolean(hero.inviteText && hero.inviteText.trim());
    noteEl.textContent = hero.inviteText || '';
    noteEl.hidden = !hasNote;
  }

  const namesEl = document.getElementById('hero-names');
  if (namesEl) {
    const sym = (hero.symbol || '&').trim();
    const parts = sym ? hero.coupleNames.split(sym) : [hero.coupleNames];
    if (parts.length >= 2) {
      const first = parts[0].trim();
      const rest = parts.slice(1).join(sym).trim();
      namesEl.innerHTML = `<span>${escapeHtml(first)}</span><span class="hero-amp">${escapeHtml(sym)}</span><span>${escapeHtml(rest)}</span>`;
    } else {
      namesEl.innerHTML = `<span>${escapeHtml(hero.coupleNames)}</span>`;
    }
  }
}

function renderMoments() {
  const grid = document.getElementById('polaroid-grid');
  if (!grid) return;

  const tilts = ['-5deg', '3.5deg', '-3deg', '4.5deg', '-4deg'];
  const delays = ['0s', '0.6s', '1.1s', '0.3s', '0.9s'];
  const fallbackSvg =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
        <rect width="400" height="500" fill="#4a1520"/>
        <text x="50%" y="50%" fill="#f3e0a3" font-family="Georgia,serif" font-size="24" text-anchor="middle">Royal Moment</text>
      </svg>`
    );

  grid.innerHTML = inviteData.moments
    .map((item, idx) => {
      const tilt = tilts[idx % tilts.length];
      const delay = delays[idx % delays.length];
      return `
        <figure class="polaroid-card" style="--tilt: ${tilt}; --delay: ${delay};">
          <span class="polaroid-clip" aria-hidden="true"></span>
          <div class="polaroid-photo-wrap">
            <img src="${escapeHtml(item.imageUrl || fallbackSvg)}" alt="${escapeHtml(item.caption)}" loading="lazy" />
          </div>
          ${item.caption ? `<figcaption class="polaroid-caption">${escapeHtml(item.caption)}</figcaption>` : ''}
        </figure>
      `;
    })
    .join('');

  grid.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      if (img.src !== fallbackSvg) img.src = fallbackSvg;
    });
  });
}

function renderEvents() {
  const { festivities } = inviteData;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  };

  setText('events-eyebrow', festivities.eyebrow);
  setText('events-heading', festivities.heading);
  setText('events-description', festivities.description);

  const grid = document.getElementById('events-grid');
  if (!grid) return;

  const icons = {
    sun: '☀',
    leaf: '❦',
    music: '♫',
    crown: '♛',
    sparkles: '✦',
  };

  grid.innerHTML = festivities.events
    .map((ev) => {
      const hasDress = Boolean(ev.dressCode && ev.dressCode.trim());
      const hasMap = Boolean(ev.mapUrl && ev.mapUrl.trim());
      return `
        <article class="event-card reveal is-visible">
          <div class="event-icon" aria-hidden="true">${icons[ev.icon] || '✦'}</div>
          <h3 class="event-name">${escapeHtml(ev.title)}</h3>
          ${ev.subtitle ? `<p class="event-tagline">${escapeHtml(ev.subtitle)}</p>` : ''}
          <ul class="event-details">
            ${ev.date ? `<li><strong>Date:</strong> ${escapeHtml(ev.date)}</li>` : ''}
            ${ev.time ? `<li><strong>Time:</strong> ${escapeHtml(ev.time)}</li>` : ''}
            ${ev.venue ? `<li><strong>Venue:</strong> ${escapeHtml(ev.venue)}</li>` : ''}
          </ul>
          ${hasDress ? `<span class="event-dress">Dress Code: ${escapeHtml(ev.dressCode)}</span>` : ''}
          ${hasMap
          ? `<a class="event-map-link" href="${escapeHtml(ev.mapUrl)}" target="_blank" rel="noopener noreferrer">
                  <span>📍</span> View on Map
                </a>`
          : ''
        }
        </article>
      `;
    })
    .join('');
}

function renderVenue() {
  const { venueSection } = inviteData;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  };

  setText('venue-eyebrow', venueSection.eyebrow);
  setText('venue-heading', venueSection.heading);
  setText('venue-map-name', venueSection.primaryVenue);
  setText('venue-map-note', venueSection.note);

  const link = document.getElementById('venue-map-link');
  if (link) {
    const hasMap = Boolean(venueSection.mapUrl && venueSection.mapUrl.trim());
    link.hidden = !hasMap;
    if (hasMap) link.href = venueSection.mapUrl;
  }
}

function renderRsvpSection() {
  const { rsvp } = inviteData;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || '';
  };

  setText('rsvp-eyebrow', rsvp.eyebrow);
  setText('rsvp-heading', rsvp.heading);
  setText('rsvp-deadline-text', rsvp.deadlineText);

  const deadlineEl = document.getElementById('rsvp-deadline-text');
  const btnEl = document.getElementById('open-rsvp-btn');
  if (deadlineEl) deadlineEl.hidden = !rsvp.enabled || !rsvp.deadlineText?.trim();
  if (btnEl) {
    btnEl.hidden = !rsvp.enabled;
    btnEl.textContent = rsvp.buttonLabel || 'RSVP Now';
  }
}

function renderSharingMeta() {
  const { sharing } = inviteData;
  if (!sharing) return;
  if (sharing.ogTitle) {
    document.title = sharing.ogTitle;
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', sharing.ogTitle);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', sharing.ogTitle);
  }
  if (sharing.ogDescription) {
    document.querySelector('meta[name="description"]')?.setAttribute('content', sharing.ogDescription);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', sharing.ogDescription);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', sharing.ogDescription);
  }
}

function renderFooter() {
  const { footer } = inviteData;
  const monoEl = document.getElementById('footer-monogram');
  const textEl = document.getElementById('footer-text');
  if (monoEl) monoEl.textContent = footer.monogram || '';
  if (textEl) textEl.textContent = footer.text || '';
}

/* ==========================================================================
   CURTAIN REVEAL & AUDIO PLAYER
   ========================================================================== */
function initCurtainReveal() {
  const curtain = document.getElementById('curtain-overlay');
  const skipBtn = document.getElementById('skip-opening-btn');
  if (!curtain) return;

  if (inviteData.opening && inviteData.opening.enabled === false) {
    curtain.setAttribute('hidden', '');
    document.body.classList.remove('gate-locked');
    return;
  }

  let hasOpened = false;
  const openCurtains = (instant = false) => {
    if (hasOpened) return;
    hasOpened = true;
    if (instant) curtain.classList.add('is-instant');
    curtain.classList.add('is-open');
    document.body.classList.remove('gate-locked');

    if (inviteData.music.enabled) {
      audioEngine.start();
    }

    setTimeout(() => {
      curtain.setAttribute('hidden', '');
    }, instant ? 300 : 1550);
  };

  const autoTimer = setTimeout(() => openCurtains(false), 1500);

  curtain.addEventListener('click', (e) => {
    if (e.target === skipBtn) return;
    clearTimeout(autoTimer);
    openCurtains(false);
  });

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTimeout(autoTimer);
    openCurtains(true);
  });
}

function initMusicPlayer() {
  const btn = document.getElementById('audio-toggle');
  if (!btn) return;

  const syncUi = (playing) => {
    btn.classList.toggle('is-playing', playing);
    btn.classList.toggle('is-paused', !playing);
    btn.setAttribute('aria-pressed', String(playing));
    btn.setAttribute('aria-label', playing ? 'Pause background music' : 'Play background music');
    btn.title = inviteData.music.title || 'Play / Pause Music';
    btn.hidden = !inviteData.music.enabled;
  };

  audioEngine.onStateChange(syncUi);
  syncUi(false);

  btn.addEventListener('click', () => audioEngine.toggle());
}

function createAmbientAudio(musicConfig) {
  let htmlAudio = null;
  let audioCtx = null;
  let masterGain = null;
  let isPlaying = false;
  let stateListener = null;
  let currentUrl = (musicConfig?.url || '').trim();

  function setupHtmlAudio(url) {
    if (htmlAudio) {
      htmlAudio.pause();
      htmlAudio = null;
    }
    if (url) {
      htmlAudio = new Audio(url);
      htmlAudio.loop = true;
      htmlAudio.volume = 0.35;
    }
  }

  setupHtmlAudio(currentUrl);

  function notify() {
    if (stateListener) stateListener(isPlaying);
  }

  function startSynth() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);

      [130.81, 196.0, 261.63].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.value = freq;
        gain.gain.value = idx === 0 ? 0.24 : 0.13;
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start();
      });

      const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
      setInterval(() => {
        if (!audioCtx || audioCtx.state !== 'running' || !isPlaying) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
        env.gain.setValueAtTime(0.001, now);
        env.gain.exponentialRampToValueAtTime(0.15, now + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
        osc.connect(env);
        env.connect(masterGain);
        osc.start(now);
        osc.stop(now + 2.7);
      }, 3200);
    }

    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => { });
    masterGain.gain.setTargetAtTime(0.12, audioCtx.currentTime, 0.25);
    isPlaying = audioCtx.state === 'running';
    notify();
    return isPlaying;
  }

  return {
    isPlaying: () => isPlaying,
    onStateChange(cb) {
      stateListener = cb;
    },
    updateConfig(nextMusic) {
      const nextUrl = (nextMusic?.url || '').trim();
      if (nextUrl !== currentUrl) {
        currentUrl = nextUrl;
        const wasPlaying = isPlaying;
        isPlaying = false;
        setupHtmlAudio(currentUrl);
        if (wasPlaying && nextMusic.enabled) this.start();
      }
      if (!nextMusic.enabled && isPlaying) {
        this.pause();
      }
      notify();
    },
    start() {
      if (!inviteData.music.enabled) return;
      if (htmlAudio) {
        htmlAudio
          .play()
          .then(() => {
            isPlaying = true;
            notify();
          })
          .catch(() => startSynth());
      } else {
        startSynth();
      }
    },
    pause() {
      if (htmlAudio) htmlAudio.pause();
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.15);
      }
      isPlaying = false;
      notify();
    },
    toggle() {
      if (isPlaying) this.pause();
      else this.start();
    },
  };
}

/* ==========================================================================
   THEME TOGGLE & HAMBURGER MENU
   ========================================================================== */
function initThemeToggle() {
  const btn = document.getElementById('theme-toggle-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    inviteData.theme = inviteData.theme === 'pastel-floral' ? 'royal-palace' : 'pastel-floral';
    renderTheme();
    saveInviteState();
    refreshEditorIfOpen('theme-opening');
  });
}

function initHamburgerMenu() {
  const openBtn = document.getElementById('menu-toggle-btn');
  const closeBtn = document.getElementById('menu-close-btn');
  const drawer = document.getElementById('nav-drawer');
  const backdrop = document.getElementById('nav-drawer-backdrop');
  if (!openBtn || !drawer || !backdrop) return;

  const setOpen = (open) => {
    drawer.hidden = !open;
    backdrop.hidden = !open;
    openBtn.setAttribute('aria-expanded', String(open));
  };

  openBtn.addEventListener('click', () => setOpen(drawer.hidden));
  closeBtn?.addEventListener('click', () => setOpen(false));
  backdrop.addEventListener('click', () => setOpen(false));
  drawer.querySelectorAll('.nav-link').forEach((l) => l.addEventListener('click', () => setOpen(false)));
}

/* ==========================================================================
   LIVE COUNTDOWN (DRIVEN BY `inviteData.hero.dateISO`)
   ========================================================================== */
function updateCountdownTick() {
  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minsEl = document.getElementById('cd-minutes');
  const secsEl = document.getElementById('cd-seconds');
  if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

  const parsed = new Date(inviteData.hero.dateISO).getTime();
  const targetMs = Number.isNaN(parsed) ? Date.now() : parsed;
  const diff = Math.max(0, targetMs - Date.now());
  const pad = (n) => String(Math.max(0, n)).padStart(2, '0');

  daysEl.textContent = pad(Math.floor(diff / (1000 * 60 * 60 * 24)));
  hoursEl.textContent = pad(Math.floor((diff / (1000 * 60 * 60)) % 24));
  minsEl.textContent = pad(Math.floor((diff / (1000 * 60)) % 60));
  secsEl.textContent = pad(Math.floor((diff / 1000) % 60));
}

function initCountdown() {
  updateCountdownTick();
  setInterval(updateCountdownTick, 1000);
}

/* ==========================================================================
   RSVP MODAL
   ========================================================================== */
function initRsvpModal() {
  const modal = document.getElementById('rsvp-modal');
  const openBtn = document.getElementById('open-rsvp-btn');
  const closeBtn = document.getElementById('close-rsvp-btn');
  const doneBtn = document.getElementById('rsvp-done-btn');
  const form = document.getElementById('rsvp-form');
  const formView = document.getElementById('rsvp-form-view');
  const successView = document.getElementById('rsvp-success-view');
  const successMsg = document.getElementById('rsvp-success-message');
  const guestNameInput = document.getElementById('guest-name');
  const guestCountInput = document.getElementById('guest-count');
  const errName = document.getElementById('err-guest-name');
  const errCount = document.getElementById('err-guest-count');

  if (!modal || !openBtn || !form) return;

  const openModal = () => {
    const target = (inviteData.rsvp.targetUrlOrEmail || '').trim();
    if (/^https?:\/\//i.test(target)) {
      window.open(target, '_blank', 'noopener,noreferrer');
      return;
    }
    formView.hidden = false;
    successView.hidden = true;
    modal.hidden = false;
    guestNameInput?.focus();
  };

  const closeModal = () => {
    modal.hidden = true;
  };

  openBtn.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  doneBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errName.textContent = '';
    errCount.textContent = '';

    const name = guestNameInput.value.trim();
    const count = Number(guestCountInput.value);
    const attending = form.querySelector('input[name="attending"]:checked')?.value || 'yes';
    const message = document.getElementById('guest-message')?.value.trim() || '';
    let valid = true;

    if (name.length < 2) {
      errName.textContent = 'Please enter your full name.';
      valid = false;
    }
    if (!Number.isInteger(count) || count < 1 || count > 15) {
      errCount.textContent = 'Please enter a valid number of guests (1–15).';
      valid = false;
    }
    if (!valid) return;

    const submitBtn = form.querySelector('button[type="submit"]');
    const origBtnText = submitBtn ? submitBtn.textContent : 'Confirm RSVP';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    const webhookUrl = (inviteData.rsvp.webhookUrl || '').trim();
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guestName: name,
            guestCount: count,
            attending: attending === 'yes' ? 'Joyfully Accepts' : 'Regretfully Declines',
            message,
            wedding: inviteData.hero.coupleNames,
          }),
        });
      } catch (err) {
        console.warn('RSVP webhook submission error:', err);
      }
    }

    const waNumber = (inviteData.rsvp.whatsappNumber || '').replace(/[^\d]/g, '');
    const waLinkEl = document.getElementById('rsvp-whatsapp-link');
    if (waNumber) {
      const waText = encodeURIComponent(
        `Namaste! RSVP for ${inviteData.hero.coupleNames}:\n` +
        `Name: ${name}\n` +
        `Guests: ${count}\n` +
        `Attending: ${attending === 'yes' ? 'Joyfully Accepts' : 'Regretfully Declines'}` +
        (message ? `\nMessage: ${message}` : '')
      );
      const waUrl = `https://wa.me/${waNumber}?text=${waText}`;
      if (waLinkEl) {
        waLinkEl.href = waUrl;
        waLinkEl.hidden = false;
      }
      if (!webhookUrl) {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }
    } else if (waLinkEl) {
      waLinkEl.hidden = true;
    }

    const target = (inviteData.rsvp.targetUrlOrEmail || '').trim();
    if (target.includes('@') && !target.startsWith('http')) {
      const subject = encodeURIComponent(`Wedding RSVP: ${name}`);
      const body = encodeURIComponent(
        `Guest: ${name}\nGuests: ${count}\nAttending: ${attending === 'yes' ? 'Yes' : 'No'}\nMessage: ${message}`
      );
      window.location.href = `mailto:${target}?subject=${subject}&body=${body}`;
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = origBtnText;
    }

    formView.hidden = true;
    successView.hidden = false;
    successMsg.textContent =
      attending === 'yes'
        ? `Dearest ${name}, we are thrilled to welcome you (${count} ${count === 1 ? 'guest' : 'guests'}) to ${inviteData.venueSection.primaryVenue || 'our celebration'}!`
        : `Dearest ${name}, thank you for letting us know. You will be warmly missed in our celebrations.`;

    form.reset();
    guestCountInput.value = '2';
  });
}

/* ==========================================================================
   SCROLL REVEAL (IntersectionObserver)
   ========================================================================== */
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
  );

  targets.forEach((el) => revealObserver.observe(el));
}

/* ==========================================================================
   SLIDE-OVER CUSTOMIZER DRAWER
   ========================================================================== */
let activeEditorTab = 'basics';

function refreshEditorIfOpen(tabName) {
  const drawer = document.getElementById('editor-drawer');
  if (drawer && !drawer.hidden && (!tabName || activeEditorTab === tabName)) {
    renderEditorTab();
  }
}

function toDatetimeLocalValue(isoStr) {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '2027-02-14T18:30';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function initEditorDrawer() {
  const openBtn = document.getElementById('edit-toggle-btn');
  const closeBtn = document.getElementById('editor-close-btn');
  const drawer = document.getElementById('editor-drawer');
  const backdrop = document.getElementById('editor-backdrop');
  const guestPreviewBtn = document.getElementById('editor-guest-preview-btn');
  const guestExitBtn = document.getElementById('guest-preview-exit-btn');
  const resetBtn = document.getElementById('editor-reset-btn');
  const exportBtn = document.getElementById('editor-export-btn');
  const importInput = document.getElementById('editor-import-input');
  const exportHtmlBtn = document.getElementById('editor-export-html-btn');

  if (!openBtn || !drawer || !backdrop) return;

  const setOpen = (open) => {
    drawer.hidden = !open;
    backdrop.hidden = !open;
    if (open) renderEditorTab();
  };

  openBtn.addEventListener('click', () => setOpen(true));
  closeBtn?.addEventListener('click', () => setOpen(false));
  backdrop.addEventListener('click', () => setOpen(false));

  guestPreviewBtn?.addEventListener('click', () => {
    setOpen(false);
    openBtn.hidden = true;
    if (guestExitBtn) guestExitBtn.hidden = false;
  });

  guestExitBtn?.addEventListener('click', () => {
    guestExitBtn.hidden = true;
    openBtn.hidden = false;
  });

  document.querySelectorAll('.editor-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      activeEditorTab = tabBtn.dataset.tab || 'basics';
      document.querySelectorAll('.editor-tab').forEach((b) => b.classList.toggle('is-active', b === tabBtn));
      renderEditorTab();
    });
  });

  resetBtn?.addEventListener('click', () => {
    if (!confirm('Reset all invitation details back to defaults?')) return;
    inviteData = clone(window.DEFAULT_INVITE);
    saveInviteState();
    audioEngine.updateConfig(inviteData.music);
    renderAll();
    renderEditorTab();
  });

  exportBtn?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(inviteData, null, 2)], { type: 'application/json' });
    triggerDownload(blob, 'wedding-invite-config.json');
  });

  importInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        inviteData = mergeInviteData(clone(window.DEFAULT_INVITE), parsed);
        saveInviteState();
        audioEngine.updateConfig(inviteData.music);
        renderAll();
        renderEditorTab();
      } catch {
        alert('Invalid JSON configuration file.');
      } finally {
        importInput.value = '';
      }
    };
    reader.readAsText(file);
  });

  exportHtmlBtn?.addEventListener('click', async () => {
    const origText = exportHtmlBtn.textContent;
    exportHtmlBtn.disabled = true;
    exportHtmlBtn.textContent = 'Generating Guest HTML...';
    try {
      const html = await buildStandaloneGuestHtml();
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      triggerDownload(blob, 'index.html');
    } catch (err) {
      alert('Failed to generate standalone HTML: ' + (err?.message || err));
    } finally {
      exportHtmlBtn.disabled = false;
      exportHtmlBtn.textContent = origText;
    }
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates a 100% standalone `index.html` with inlined CSS & JS, baked-in
 * `inviteData`, Open Graph tags, `window.GUEST_MODE = true`, and zero editor UI.
 */
async function buildStandaloneGuestHtml() {
  const [cssRes, jsRes] = await Promise.all([fetch('styles.css'), fetch('main.js')]);
  const cssText = await cssRes.text();
  const jsText = await jsRes.text();

  const docClone = document.documentElement.cloneNode(true);
  const bodyEl = docClone.querySelector('body');
  if (bodyEl) {
    bodyEl.className = inviteData.opening?.enabled === false ? '' : 'gate-locked';
    bodyEl.setAttribute('data-theme', inviteData.theme || 'royal-palace');
  }

  // Remove editor UI & external stylesheet/script tags
  ['#edit-toggle-btn', '#guest-preview-exit-btn', '#editor-backdrop', '#editor-drawer'].forEach((sel) => {
    docClone.querySelector(sel)?.remove();
  });
  docClone.querySelectorAll('link[rel="stylesheet"][href="styles.css"], script[src="config.js"], script[src="main.js"]').forEach((el) => {
    el.remove();
  });

  // Reset curtain state so guests see the opening reveal cleanly
  const curtainEl = docClone.querySelector('#curtain-overlay');
  if (curtainEl) {
    curtainEl.classList.remove('is-open', 'is-instant');
    if (inviteData.opening?.enabled === false) {
      curtainEl.setAttribute('hidden', '');
    } else {
      curtainEl.removeAttribute('hidden');
    }
  }

  // Bake Open Graph & title
  const ogTitle = inviteData.sharing?.ogTitle || `${inviteData.hero.coupleNames} — Wedding Invitation`;
  const ogDesc = inviteData.sharing?.ogDescription || inviteData.hero.inviteText || '';
  const titleEl = docClone.querySelector('title');
  if (titleEl) titleEl.textContent = ogTitle;
  docClone.querySelector('meta[property="og:title"]')?.setAttribute('content', ogTitle);
  docClone.querySelector('meta[name="twitter:title"]')?.setAttribute('content', ogTitle);
  docClone.querySelector('meta[property="og:description"]')?.setAttribute('content', ogDesc);
  docClone.querySelector('meta[name="twitter:description"]')?.setAttribute('content', ogDesc);
  docClone.querySelector('meta[name="description"]')?.setAttribute('content', ogDesc);

  // Inject inlined CSS
  const styleEl = document.createElement('style');
  styleEl.textContent = cssText;
  docClone.querySelector('head')?.appendChild(styleEl);

  // Inject baked state + GUEST_MODE + inlined main.js
  const safeJson = JSON.stringify(inviteData).replace(/<\//g, '<\\/');
  const configScript = document.createElement('script');
  configScript.textContent = `window.GUEST_MODE = true;\nwindow.DEFAULT_INVITE = ${safeJson};`;
  const mainScript = document.createElement('script');
  mainScript.textContent = jsText.replace(/<\/script>/gi, '<\\/script>');
  bodyEl?.appendChild(configScript);
  bodyEl?.appendChild(mainScript);

  return '<!DOCTYPE html>\n' + docClone.outerHTML;
}

function renderEditorTab() {
  const body = document.getElementById('editor-body');
  if (!body) return;

  if (activeEditorTab === 'basics') {
    const { hero, venueSection, footer } = inviteData;
    body.innerHTML = `
      <div class="editor-field">
        <label for="ed-couple">Bride &amp; Groom Names</label>
        <input id="ed-couple" type="text" value="${escapeHtml(hero.coupleNames)}" />
      </div>
      <div class="editor-field">
        <label for="ed-symbol">Separator Symbol</label>
        <input id="ed-symbol" type="text" value="${escapeHtml(hero.symbol)}" />
      </div>
      <div class="editor-field">
        <label for="ed-monogram">Monogram Initials (e.g., A &amp; A)</label>
        <input id="ed-monogram" type="text" value="${escapeHtml(footer.monogram)}" />
      </div>
      <div class="editor-field">
        <label for="ed-tagline">Hero Tagline</label>
        <input id="ed-tagline" type="text" value="${escapeHtml(hero.tagline)}" />
      </div>
      <div class="editor-field">
        <label for="ed-invite">Invitation Message</label>
        <textarea id="ed-invite" rows="3">${escapeHtml(hero.inviteText)}</textarea>
      </div>
      <div class="editor-field">
        <label for="ed-date-iso">Wedding Date &amp; Time (Updates Countdown)</label>
        <input id="ed-date-iso" type="datetime-local" value="${toDatetimeLocalValue(hero.dateISO)}" />
      </div>
      <div class="editor-field">
        <label for="ed-display-date">Display Date Text</label>
        <input id="ed-display-date" type="text" value="${escapeHtml(hero.displayDate)}" />
      </div>
      <div class="editor-field">
        <label for="ed-hero-venue">Main Venue Name</label>
        <input id="ed-hero-venue" type="text" value="${escapeHtml(hero.venue)}" />
      </div>
      <div class="editor-field">
        <label for="ed-v-map">Main Venue Google Maps URL</label>
        <input id="ed-v-map" type="url" value="${escapeHtml(venueSection.mapUrl)}" />
      </div>
      <div class="editor-field">
        <label for="ed-v-note">Venue Transfer / Arrival Note</label>
        <textarea id="ed-v-note" rows="2">${escapeHtml(venueSection.note)}</textarea>
      </div>
      <div class="editor-field">
        <label for="ed-footer-text">Footer Text</label>
        <input id="ed-footer-text" type="text" value="${escapeHtml(footer.text)}" />
      </div>
    `;

    const bind = (id, fn) => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        fn(e.target.value);
        saveInviteState();
        renderHero();
        renderVenue();
        renderFooter();
        updateCountdownTick();
      });
    };

    bind('ed-couple', (v) => (inviteData.hero.coupleNames = v));
    bind('ed-symbol', (v) => (inviteData.hero.symbol = v));
    bind('ed-monogram', (v) => (inviteData.footer.monogram = v));
    bind('ed-tagline', (v) => (inviteData.hero.tagline = v));
    bind('ed-invite', (v) => (inviteData.hero.inviteText = v));
    bind('ed-date-iso', (v) => {
      if (v) {
        const d = new Date(v);
        inviteData.hero.dateISO = d.toISOString();
        const formatted = d.toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        inviteData.hero.displayDate = formatted;
        const dispInput = document.getElementById('ed-display-date');
        if (dispInput) dispInput.value = formatted;
      }
    });
    bind('ed-display-date', (v) => (inviteData.hero.displayDate = v));
    bind('ed-hero-venue', (v) => {
      inviteData.hero.venue = v;
      inviteData.venueSection.primaryVenue = v;
    });
    bind('ed-v-map', (v) => (inviteData.venueSection.mapUrl = v));
    bind('ed-v-note', (v) => (inviteData.venueSection.note = v));
    bind('ed-footer-text', (v) => (inviteData.footer.text = v));
    return;
  }

  if (activeEditorTab === 'theme-opening') {
    const { theme, opening } = inviteData;
    body.innerHTML = `
      <div class="editor-card">
        <span class="editor-card__title">Visual Theme</span>
        <div class="editor-field">
          <label for="ed-theme">Select Theme</label>
          <select id="ed-theme">
            <option value="royal-palace" ${theme === 'royal-palace' ? 'selected' : ''}>Royal Udaipur Palace (Maroon &amp; Gold)</option>
            <option value="pastel-floral" ${theme === 'pastel-floral' ? 'selected' : ''}>Pastel Floral Dori (Blush &amp; Lavender)</option>
          </select>
        </div>
      </div>

      <div class="editor-card">
        <span class="editor-card__title">Sheer Curtain Opening</span>
        <label class="editor-switch">
          <span>Enable Curtain Opening Animation</span>
          <input id="ed-open-enabled" type="checkbox" ${opening?.enabled !== false ? 'checked' : ''} />
        </label>
        <div class="editor-field">
          <label for="ed-skip-label">"Skip opening" Button Text</label>
          <input id="ed-skip-label" type="text" value="${escapeHtml(opening?.skipLabel || 'Skip opening')}" />
        </div>
      </div>
    `;

    document.getElementById('ed-theme')?.addEventListener('change', (e) => {
      inviteData.theme = e.target.value;
      saveInviteState();
      renderTheme();
    });
    document.getElementById('ed-open-enabled')?.addEventListener('change', (e) => {
      inviteData.opening.enabled = e.target.checked;
      saveInviteState();
    });
    document.getElementById('ed-skip-label')?.addEventListener('input', (e) => {
      inviteData.opening.skipLabel = e.target.value;
      saveInviteState();
      renderOpening();
    });
    return;
  }

  if (activeEditorTab === 'moments') {
    body.innerHTML = `
      ${inviteData.moments
        .map(
          (m, idx) => `
        <div class="editor-card" data-idx="${idx}">
          <div class="editor-card__head">
            <span class="editor-card__title">Polaroid #${idx + 1}</span>
            <div class="editor-card__actions">
              <button class="editor-icon-btn" type="button" data-action="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="editor-icon-btn" type="button" data-action="down" ${idx === inviteData.moments.length - 1 ? 'disabled' : ''}>↓</button>
              <button class="editor-icon-btn editor-icon-btn--danger" type="button" data-action="delete">Delete</button>
            </div>
          </div>
          <div class="editor-field">
            <label>Caption</label>
            <input type="text" data-field="caption" value="${escapeHtml(m.caption)}" />
          </div>
          <div class="editor-field">
            <label>Image URL</label>
            <input type="url" data-field="imageUrl" value="${escapeHtml(m.imageUrl)}" />
          </div>
          <label class="editor-upload-label">
            <span>Upload Photo (Auto-Optimized)</span>
            <input type="file" accept="image/*" data-field="file" hidden />
          </label>
        </div>
      `
        )
        .join('')}
      <button id="ed-add-moment" class="editor-add-btn" type="button">+ Add Photo Card</button>
    `;

    body.querySelectorAll('.editor-card').forEach((card) => {
      const idx = Number(card.dataset.idx);
      card.querySelector('[data-field="caption"]')?.addEventListener('input', (e) => {
        inviteData.moments[idx].caption = e.target.value;
        saveInviteState();
        renderMoments();
      });
      card.querySelector('[data-field="imageUrl"]')?.addEventListener('input', (e) => {
        inviteData.moments[idx].imageUrl = e.target.value;
        saveInviteState();
        renderMoments();
      });
      card.querySelector('[data-field="file"]')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        inviteData.moments[idx].imageUrl = await optimizeImageFile(file);
        saveInviteState();
        renderMoments();
        renderEditorTab();
      });
      card.querySelector('[data-action="up"]')?.addEventListener('click', () => {
        if (idx === 0) return;
        [inviteData.moments[idx - 1], inviteData.moments[idx]] = [inviteData.moments[idx], inviteData.moments[idx - 1]];
        saveInviteState();
        renderMoments();
        renderEditorTab();
      });
      card.querySelector('[data-action="down"]')?.addEventListener('click', () => {
        if (idx >= inviteData.moments.length - 1) return;
        [inviteData.moments[idx + 1], inviteData.moments[idx]] = [inviteData.moments[idx], inviteData.moments[idx + 1]];
        saveInviteState();
        renderMoments();
        renderEditorTab();
      });
      card.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
        inviteData.moments.splice(idx, 1);
        saveInviteState();
        renderMoments();
        renderEditorTab();
      });
    });

    document.getElementById('ed-add-moment')?.addEventListener('click', () => {
      inviteData.moments.push({
        id: `moment-${Date.now()}`,
        caption: 'New Memory',
        imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=700&q=80',
      });
      saveInviteState();
      renderMoments();
      renderEditorTab();
    });
    return;
  }

  if (activeEditorTab === 'events') {
    const { festivities } = inviteData;
    body.innerHTML = `
      <div class="editor-field">
        <label for="ed-fest-eyebrow">Section Eyebrow</label>
        <input id="ed-fest-eyebrow" type="text" value="${escapeHtml(festivities.eyebrow)}" />
      </div>
      <div class="editor-field">
        <label for="ed-fest-heading">Section Heading</label>
        <input id="ed-fest-heading" type="text" value="${escapeHtml(festivities.heading)}" />
      </div>
      <div class="editor-field">
        <label for="ed-fest-desc">Section Intro</label>
        <textarea id="ed-fest-desc" rows="2">${escapeHtml(festivities.description)}</textarea>
      </div>
      ${festivities.events
        .map(
          (ev, idx) => `
        <div class="editor-card" data-idx="${idx}">
          <div class="editor-card__head">
            <span class="editor-card__title">${escapeHtml(ev.title || `Event #${idx + 1}`)}</span>
            <div class="editor-card__actions">
              <button class="editor-icon-btn" type="button" data-action="up" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="editor-icon-btn" type="button" data-action="down" ${idx === festivities.events.length - 1 ? 'disabled' : ''}>↓</button>
              <button class="editor-icon-btn editor-icon-btn--danger" type="button" data-action="delete">Delete</button>
            </div>
          </div>
          <div class="editor-field">
            <label>Title</label>
            <input type="text" data-field="title" value="${escapeHtml(ev.title)}" />
          </div>
          <div class="editor-field">
            <label>Subtitle</label>
            <input type="text" data-field="subtitle" value="${escapeHtml(ev.subtitle)}" />
          </div>
          <div class="editor-field">
            <label>Icon</label>
            <select data-field="icon">
              <option value="sun" ${ev.icon === 'sun' ? 'selected' : ''}>☀ Sun (Haldi)</option>
              <option value="leaf" ${ev.icon === 'leaf' ? 'selected' : ''}>❦ Leaf (Mehendi)</option>
              <option value="music" ${ev.icon === 'music' ? 'selected' : ''}>♫ Music (Sangeet)</option>
              <option value="crown" ${ev.icon === 'crown' ? 'selected' : ''}>♛ Crown (Wedding)</option>
              <option value="sparkles" ${ev.icon === 'sparkles' ? 'selected' : ''}>✦ Sparkles (Reception)</option>
            </select>
          </div>
          <div class="editor-field">
            <label>Date</label>
            <input type="text" data-field="date" value="${escapeHtml(ev.date)}" />
          </div>
          <div class="editor-field">
            <label>Time</label>
            <input type="text" data-field="time" value="${escapeHtml(ev.time)}" />
          </div>
          <div class="editor-field">
            <label>Venue</label>
            <input type="text" data-field="venue" value="${escapeHtml(ev.venue)}" />
          </div>
          <div class="editor-field">
            <label>Dress Code (leave blank to hide)</label>
            <input type="text" data-field="dressCode" value="${escapeHtml(ev.dressCode)}" />
          </div>
          <div class="editor-field">
            <label>Google Maps Link (leave blank to hide)</label>
            <input type="url" data-field="mapUrl" value="${escapeHtml(ev.mapUrl)}" />
          </div>
        </div>
      `
        )
        .join('')}
      <button id="ed-add-event" class="editor-add-btn" type="button">+ Add Event</button>
    `;

    ['eyebrow', 'heading', 'description'].forEach((key) => {
      const id = key === 'description' ? 'ed-fest-desc' : `ed-fest-${key}`;
      document.getElementById(id)?.addEventListener('input', (e) => {
        inviteData.festivities[key] = e.target.value;
        saveInviteState();
        renderEvents();
      });
    });

    body.querySelectorAll('.editor-card').forEach((card) => {
      const idx = Number(card.dataset.idx);
      card.querySelectorAll('[data-field]').forEach((input) => {
        const eventName = input.tagName === 'SELECT' ? 'change' : 'input';
        input.addEventListener(eventName, (e) => {
          inviteData.festivities.events[idx][input.dataset.field] = e.target.value;
          saveInviteState();
          renderEvents();
          if (input.dataset.field === 'title') {
            const titleEl = card.querySelector('.editor-card__title');
            if (titleEl) titleEl.textContent = e.target.value || `Event #${idx + 1}`;
          }
        });
      });

      card.querySelector('[data-action="up"]')?.addEventListener('click', () => {
        if (idx === 0) return;
        const arr = inviteData.festivities.events;
        [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
        saveInviteState();
        renderEvents();
        renderEditorTab();
      });
      card.querySelector('[data-action="down"]')?.addEventListener('click', () => {
        const arr = inviteData.festivities.events;
        if (idx >= arr.length - 1) return;
        [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
        saveInviteState();
        renderEvents();
        renderEditorTab();
      });
      card.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
        inviteData.festivities.events.splice(idx, 1);
        saveInviteState();
        renderEvents();
        renderEditorTab();
      });
    });

    document.getElementById('ed-add-event')?.addEventListener('click', () => {
      inviteData.festivities.events.push({
        id: `ev-${Date.now()}`,
        icon: 'sparkles',
        title: 'New Celebration',
        subtitle: 'Join us in joy',
        date: 'Sunday, 14 February 2027',
        time: '7:00 PM Onwards',
        venue: 'Taj Lake Palace, Udaipur',
        dressCode: 'Festive Indian',
        mapUrl: 'https://maps.google.com/?q=Taj+Lake+Palace+Udaipur+Rajasthan',
      });
      saveInviteState();
      renderEvents();
      renderEditorTab();
    });
    return;
  }

  if (activeEditorTab === 'music') {
    const { music } = inviteData;
    body.innerHTML = `
      <div class="editor-card">
        <span class="editor-card__title">Background Music &amp; Audio</span>
        <label class="editor-switch">
          <span>Enable Music Player</span>
          <input id="ed-m-enabled" type="checkbox" ${music.enabled ? 'checked' : ''} />
        </label>
        <div class="editor-field">
          <label for="ed-m-title">Track Title</label>
          <input id="ed-m-title" type="text" value="${escapeHtml(music.title)}" />
        </div>
        <div class="editor-field">
          <label for="ed-m-url">Direct Audio URL (MP3 / OGG — leave blank for built-in ambient)</label>
          <input id="ed-m-url" type="url" placeholder="https://example.com/song.mp3" value="${escapeHtml(music.url)}" />
        </div>
        <label class="editor-upload-label">
          <span>Upload MP3 / Audio File from Computer</span>
          <input id="ed-m-file" type="file" accept="audio/*" hidden />
        </label>
        <button id="ed-m-test" class="editor-action-btn editor-action-btn--primary" type="button">
          ${audioEngine.isPlaying() ? '⏸ Pause Test Audio' : '▶ Play / Test Audio'}
        </button>
      </div>
    `;

    document.getElementById('ed-m-enabled')?.addEventListener('change', (e) => {
      inviteData.music.enabled = e.target.checked;
      saveInviteState();
      audioEngine.updateConfig(inviteData.music);
    });
    document.getElementById('ed-m-title')?.addEventListener('input', (e) => {
      inviteData.music.title = e.target.value;
      saveInviteState();
      const btn = document.getElementById('audio-toggle');
      if (btn) btn.title = e.target.value || 'Play / Pause Music';
    });
    document.getElementById('ed-m-url')?.addEventListener('change', (e) => {
      inviteData.music.url = e.target.value;
      saveInviteState();
      audioEngine.updateConfig(inviteData.music);
    });
    document.getElementById('ed-m-file')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        inviteData.music.url = String(reader.result);
        inviteData.music.title = file.name.replace(/\.[^.]+$/, '');
        saveInviteState();
        audioEngine.updateConfig(inviteData.music);
        renderEditorTab();
      };
      reader.readAsDataURL(file);
    });
    document.getElementById('ed-m-test')?.addEventListener('click', (e) => {
      audioEngine.toggle();
      e.target.textContent = audioEngine.isPlaying() ? '⏸ Pause Test Audio' : '▶ Play / Test Audio';
    });
    return;
  }

  if (activeEditorTab === 'rsvp-sharing') {
    const { rsvp, sharing } = inviteData;
    body.innerHTML = `
      <div class="editor-card">
        <span class="editor-card__title">RSVP Settings</span>
        <label class="editor-switch">
          <span>Enable RSVP Button</span>
          <input id="ed-r-enabled" type="checkbox" ${rsvp.enabled ? 'checked' : ''} />
        </label>
        <div class="editor-field">
          <label for="ed-r-heading">Section Heading</label>
          <input id="ed-r-heading" type="text" value="${escapeHtml(rsvp.heading)}" />
        </div>
        <div class="editor-field">
          <label for="ed-r-deadline">Deadline Note</label>
          <textarea id="ed-r-deadline" rows="2">${escapeHtml(rsvp.deadlineText)}</textarea>
        </div>
        <div class="editor-field">
          <label for="ed-r-label">Button Label</label>
          <input id="ed-r-label" type="text" value="${escapeHtml(rsvp.buttonLabel)}" />
        </div>
        <div class="editor-field">
          <label for="ed-r-wa">Host WhatsApp Number (with Country Code)</label>
          <input id="ed-r-wa" type="text" placeholder="e.g., 919876543210" value="${escapeHtml(rsvp.whatsappNumber)}" />
        </div>
        <div class="editor-field">
          <label for="ed-r-webhook">Formspree / Google Sheets Webhook URL</label>
          <input id="ed-r-webhook" type="url" placeholder="https://formspree.io/f/..." value="${escapeHtml(rsvp.webhookUrl)}" />
        </div>
        <div class="editor-field">
          <label for="ed-r-target">External Google Form URL or Email (optional)</label>
          <input id="ed-r-target" type="text" placeholder="https://... or rsvp@example.com" value="${escapeHtml(rsvp.targetUrlOrEmail)}" />
        </div>
      </div>

      <div class="editor-card">
        <span class="editor-card__title">WhatsApp Link Preview (Open Graph)</span>
        <div class="editor-field">
          <label for="ed-og-title">Preview Title</label>
          <input id="ed-og-title" type="text" value="${escapeHtml(sharing?.ogTitle || '')}" />
        </div>
        <div class="editor-field">
          <label for="ed-og-desc">Preview Description</label>
          <textarea id="ed-og-desc" rows="2">${escapeHtml(sharing?.ogDescription || '')}</textarea>
        </div>
      </div>
    `;

    document.getElementById('ed-r-enabled')?.addEventListener('change', (e) => {
      inviteData.rsvp.enabled = e.target.checked;
      saveInviteState();
      renderRsvpSection();
    });
    const bindRsvp = (id, key) => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        inviteData.rsvp[key] = e.target.value;
        saveInviteState();
        renderRsvpSection();
      });
    };
    bindRsvp('ed-r-heading', 'heading');
    bindRsvp('ed-r-deadline', 'deadlineText');
    bindRsvp('ed-r-label', 'buttonLabel');
    bindRsvp('ed-r-wa', 'whatsappNumber');
    bindRsvp('ed-r-webhook', 'webhookUrl');
    bindRsvp('ed-r-target', 'targetUrlOrEmail');

    document.getElementById('ed-og-title')?.addEventListener('input', (e) => {
      inviteData.sharing.ogTitle = e.target.value;
      saveInviteState();
      renderSharingMeta();
    });
    document.getElementById('ed-og-desc')?.addEventListener('input', (e) => {
      inviteData.sharing.ogDescription = e.target.value;
      saveInviteState();
      renderSharingMeta();
    });
  }
}
