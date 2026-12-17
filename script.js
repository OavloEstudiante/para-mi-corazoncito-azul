/* =========================================================================
   UNIVERSO PARA EMILY ("MI CORAZONCITO AZUL") — MOTOR INTERACTIVO v3
   Incluye WhatsApp personalizado en la Ruleta y Acta foto16 exclusiva en Slide 15
   ========================================================================= */

(() => {
  'use strict';

  const D = window.MUCHI_DATA;
  const DATE_START  = new Date(D.dates.start);
  const DATE_PAUSE  = new Date(D.dates.pause);
  const DATE_RESUME = new Date(D.dates.resume);

  /* ---------- HELPERS SEGUROS ---------- */
  function readStorageArray(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveStorageArray(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch {}
  }

  function buildWhatsAppUrl(message) {
    const cleanPhone = String(D.whatsapp?.phone || '').replace(/\D/g, '');
    const text = encodeURIComponent(message);
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;
  }

  function openWhatsApp(message, toastText) {
    const url = buildWhatsAppUrl(message);
    window.open(url, '_blank', 'noopener,noreferrer');
    if (toastText) showToast(toastText);
  }

  /* ---------- CARGA INTELIGENTE DE FOTOS ---------- */
  const IMG_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];
  const CERT_EXTS = ['jpeg', 'jpg', 'png', 'webp', 'JPEG', 'JPG', 'PNG'];
  const FALLBACK_SVG = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><radialGradient id="g" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#1e4ea8"/><stop offset="100%" stop-color="#050a18"/></radialGradient></defs><rect width="400" height="400" fill="url(#g)"/><text x="200" y="195" text-anchor="middle" font-size="64" fill="#4fc3f7">💙</text><text x="200" y="255" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#f9e076">Mi Muchi</text></svg>`
  );

  function loadSmartPhoto(img, num, onSuccess) {
    const exts = Number(num) === D.certificate.photo ? CERT_EXTS : IMG_EXTS;
    let idx = 0;
    const tryLoad = () => {
      if (idx >= exts.length) {
        img.onerror = null;
        img.onload = null;
        img.src = FALLBACK_SVG;
        return;
      }
      img.onload = () => {
        img.onload = null;
        if (onSuccess) onSuccess(img.src);
      };
      img.src = `assets/foto${num}.${exts[idx++]}`;
    };
    img.onerror = tryLoad;
    tryLoad();
  }

  function swapPhotoAnimated(img, num) {
    img.classList.remove('photo-fade');
    void img.offsetWidth;
    loadSmartPhoto(img, num);
    img.classList.add('photo-fade');
  }

  let cachedCertFile = null;
  let certPreloadAttempted = false;
  const certImg = document.getElementById('marriage-cert-img');

  async function preloadCertificateFile() {
    if (certPreloadAttempted || !certImg || !certImg.src) return;
    if (!window.location.protocol.startsWith('http')) return;
    if (certImg.src.startsWith('data:image/svg')) return;
    certPreloadAttempted = true;
    try {
      const resp = await fetch(certImg.src);
      if (!resp.ok) return;
      const blob = await resp.blob();
      cachedCertFile = new File([blob], D.certificate.fileName, {
        type: blob.type || 'image/jpeg'
      });
    } catch {
      cachedCertFile = null;
    }
  }

  document.querySelectorAll('img.smart-photo[data-photo]').forEach(img => {
    const pNum = Number(img.dataset.photo);
    loadSmartPhoto(img, pNum, pNum === D.certificate.photo ? () => preloadCertificateFile() : null);
  });

  /* ---------- LIGHTBOX GLOBAL ---------- */
  const lightbox = document.getElementById('lightbox-modal');
  function openLightboxByNum(num, extraCaption) {
    const lbImg = document.getElementById('lightbox-img');
    loadSmartPhoto(lbImg, num);
    const caption = Number(num) === D.certificate.photo
      ? D.certificate.caption
      : (extraCaption || `Foto ${num} de 15 · ${D.photoCaptions[num - 1]}`);
    document.getElementById('lightbox-caption').textContent = caption;
    lightbox.classList.remove('hidden');
  }

  function openLightboxBySrc(src, caption) {
    const lbImg = document.getElementById('lightbox-img');
    lbImg.onerror = null;
    lbImg.src = src;
    document.getElementById('lightbox-caption').textContent = caption || '';
    lightbox.classList.remove('hidden');
  }

  document.getElementById('btn-close-lightbox').addEventListener('click', () => lightbox.classList.add('hidden'));
  lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.classList.add('hidden'); });

  /* ---------- TOAST ---------- */
  let toastTimer;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  /* ---------- ESTRELLAS DE FONDO ---------- */
  const starCanvas = document.getElementById('starfield-canvas');
  const sCtx = starCanvas.getContext('2d');
  let stars = [], shootingStars = [];

  function resizeStarCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    starCanvas.width = window.innerWidth * dpr;
    starCanvas.height = window.innerHeight * dpr;
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.min(185, Math.floor(window.innerWidth / 6.5)) }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.7 + 0.3,
      a: Math.random(),
      da: (Math.random() * 0.015 + 0.004) * (Math.random() < 0.5 ? 1 : -1),
      gold: Math.random() < 0.25
    }));
  }

  function spawnShootingStar(x, y) {
    shootingStars.push({
      x: x ?? Math.random() * window.innerWidth * 0.7,
      y: y ?? Math.random() * window.innerHeight * 0.35,
      vx: 7 + Math.random() * 5,
      vy: 3.5 + Math.random() * 2.5,
      life: 1
    });
  }
  window.addEventListener('resize', resizeStarCanvas);
  resizeStarCanvas();
  setInterval(() => { if (Math.random() < 0.65) spawnShootingStar(); }, 3400);
  document.addEventListener('pointerdown', e => {
    if (e.target.closest('button, input, canvas, a, .modal-box, .lightbox-box, .playlist-drawer, .galaxy-viewport')) return;
    spawnShootingStar(e.clientX - 40, e.clientY - 25);
  });

  function renderStars() {
    sCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const s of stars) {
      s.a += s.da;
      if (s.a > 1 || s.a < 0.15) s.da *= -1;
      sCtx.beginPath();
      sCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sCtx.fillStyle = s.gold ? `rgba(249,224,118,${s.a})` : `rgba(200,226,255,${s.a})`;
      sCtx.fill();
    }
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const sh = shootingStars[i];
      const grad = sCtx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 12, sh.y - sh.vy * 12);
      grad.addColorStop(0, `rgba(249,224,118,${sh.life})`);
      grad.addColorStop(1, 'rgba(79,195,247,0)');
      sCtx.strokeStyle = grad; sCtx.lineWidth = 2;
      sCtx.beginPath(); sCtx.moveTo(sh.x, sh.y); sCtx.lineTo(sh.x - sh.vx * 12, sh.y - sh.vy * 12); sCtx.stroke();
      sh.x += sh.vx; sh.y += sh.vy; sh.life -= 0.025;
      if (sh.life <= 0) shootingStars.splice(i, 1);
    }
    requestAnimationFrame(renderStars);
  }
  renderStars();

  /* ---------- CELEBRACIONES FX ---------- */
  const fxCanvas = document.getElementById('fx-canvas');
  const fCtx = fxCanvas.getContext('2d');
  let particles = [];

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = window.innerWidth * dpr;
    fxCanvas.height = window.innerHeight * dpr;
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeFx);
  resizeFx();

  function burstCelebration(originX, originY, count = 42) {
    const x = originX ?? window.innerWidth / 2;
    const y = originY ?? window.innerHeight * 0.42;
    const colors = ['#f9e076', '#d4af37', '#4fc3f7', '#81d4fa', '#ffffff', '#3b82f6'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 6.5;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        size: 3 + Math.random() * 4.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.011 + Math.random() * 0.012,
        symbol: Math.random() < 0.24 ? (Math.random() < 0.55 ? '💙' : '✨') : null
      });
    }
  }

  function renderFx() {
    fCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.09; p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      fCtx.globalAlpha = p.life;
      if (p.symbol) {
        fCtx.font = `${p.size * 4}px sans-serif`;
        fCtx.fillText(p.symbol, p.x, p.y);
      } else {
        fCtx.fillStyle = p.color;
        fCtx.beginPath(); fCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2); fCtx.fill();
      }
    }
    fCtx.globalAlpha = 1;
    requestAnimationFrame(renderFx);
  }
  renderFx();

  /* ---------- REPRODUCTOR DE 33 CANCIONES ---------- */
  const audio = document.getElementById('bg-audio');
  const btnPlay = document.getElementById('btn-play-pause');
  const trackLabel = document.getElementById('current-track-label');
  const featureTrackTitle = document.getElementById('feature-track-title');
  const eqEl = document.getElementById('equalizer');
  const audioSeek = document.getElementById('audio-seek');
  const timeCur = document.getElementById('audio-current-time');
  const timeDur = document.getElementById('audio-duration');
  const playlistEl = document.getElementById('playlist-items');
  const drawer = document.getElementById('playlist-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');

  const AUDIO_FALLBACKS = ['m4a', 'webm', 'mp3'];
  let currentTrackIdx = 0, audioExtAttempt = 0, activeFilter = 'all', errorSkipCount = 0;

  function fmtTime(sec) {
    if (!isFinite(sec)) return '0:00';
    return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  }

  function renderPlaylist() {
    playlistEl.innerHTML = '';
    D.playlist.forEach((t, idx) => {
      if (activeFilter !== 'all' && t.cat !== activeFilter) return;
      const li = document.createElement('li');
      li.className = 'playlist-item' + (idx === currentTrackIdx ? ' active' : '');
      li.innerHTML = `<span class="track-num">${idx === currentTrackIdx ? '♪' : t.id}</span><div class="track-meta"><strong>${t.title}</strong><small>${t.artist}</small></div>`;
      li.addEventListener('click', () => { loadTrack(idx, true); renderPlaylist(); });
      playlistEl.appendChild(li);
    });
  }

  function loadTrack(idx, autoplay = false) {
    currentTrackIdx = (idx + D.playlist.length) % D.playlist.length;
    const t = D.playlist[currentTrackIdx];
    audioExtAttempt = 0;
    audio.src = `musica/cancion${t.id}.${t.ext}`;
    const label = `${t.title} — ${t.artist}`;
    trackLabel.textContent = label;
    featureTrackTitle.textContent = label;
    renderPlaylist();
    if (autoplay) audio.play().catch(() => showToast('Toca ▶ para iniciar la música 💙'));
  }

  audio.addEventListener('error', () => {
    const t = D.playlist[currentTrackIdx];
    const rem = AUDIO_FALLBACKS.filter(ext => ext !== t.ext);
    if (audioExtAttempt < rem.length) {
      audio.src = `musica/cancion${t.id}.${rem[audioExtAttempt++]}`;
      audio.play().catch(() => {});
    } else if (errorSkipCount < 4) {
      errorSkipCount++;
      loadTrack(currentTrackIdx + 1, !audio.paused);
    }
  });
  audio.addEventListener('playing', () => {
    errorSkipCount = 0; btnPlay.textContent = '❚❚';
    document.body.classList.add('playing'); eqEl.classList.add('active');
  });
  audio.addEventListener('pause', () => {
    btnPlay.textContent = '▶';
    document.body.classList.remove('playing'); eqEl.classList.remove('active');
  });
  audio.addEventListener('ended', () => loadTrack(currentTrackIdx + 1, true));
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    audioSeek.value = (audio.currentTime / audio.duration) * 100;
    timeCur.textContent = fmtTime(audio.currentTime);
    timeDur.textContent = fmtTime(audio.duration);
  });
  audioSeek.addEventListener('input', () => {
    if (audio.duration) audio.currentTime = (audioSeek.value / 100) * audio.duration;
  });

  function togglePlay() {
    if (!audio.src) loadTrack(0, true);
    else if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }
  btnPlay.addEventListener('click', togglePlay);
  document.getElementById('btn-feature-play').addEventListener('click', togglePlay);
  document.getElementById('vinyl-disc').addEventListener('click', togglePlay);
  document.getElementById('btn-prev-track').addEventListener('click', () => loadTrack(currentTrackIdx - 1, true));
  document.getElementById('btn-next-track').addEventListener('click', () => loadTrack(currentTrackIdx + 1, true));

  const openDrawer = () => { drawer.classList.add('open'); drawerBackdrop.classList.remove('hidden'); };
  const closeDrawer = () => { drawer.classList.remove('open'); drawerBackdrop.classList.add('hidden'); };
  document.getElementById('btn-open-playlist').addEventListener('click', openDrawer);
  document.getElementById('btn-playlist-icon').addEventListener('click', openDrawer);
  document.getElementById('btn-close-playlist').addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);

  document.getElementById('drawer-filters').addEventListener('click', e => {
    const btn = e.target.closest('.chip');
    if (!btn) return;
    document.querySelectorAll('#drawer-filters .chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    renderPlaylist();
  });
  document.querySelectorAll('[data-jump-track]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.jumpTrack);
      loadTrack(idx, true);
      showToast(`Sonando: ${D.playlist[idx].title} 🎵`);
    });
  });
  loadTrack(0, false);

  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });

  /* ---------- NAVEGACIÓN DE LAS 15 DIAPOSITIVAS ---------- */
  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  const slideCounter = document.getElementById('slide-counter');
  const progressBar = document.getElementById('slide-progress-bar');
  const dotsWrap = document.getElementById('slide-dots');
  const btnPrevSlide = document.getElementById('btn-prev-slide');
  const btnNextSlide = document.getElementById('btn-next-slide');
  let currentSlide = 0;

  slides.forEach((_, i) => {
    const d = document.createElement('button');
    d.className = 'dot' + (i === 0 ? ' active' : '');
    d.setAttribute('aria-label', `Ir a diapositiva ${i + 1}`);
    d.addEventListener('click', () => goToSlide(i));
    dotsWrap.appendChild(d);
  });

  function goToSlide(index) {
    currentSlide = Math.max(0, Math.min(totalSlides - 1, index));
    slides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
    Array.from(dotsWrap.children).forEach((d, i) => d.classList.toggle('active', i === currentSlide));
    slideCounter.textContent = `${String(currentSlide + 1).padStart(2, '0')} / ${totalSlides}`;
    progressBar.style.width = `${((currentSlide + 1) / totalSlides) * 100}%`;
    btnPrevSlide.disabled = currentSlide === 0;
    btnNextSlide.disabled = currentSlide === totalSlides - 1;
    slides[currentSlide].scrollTop = 0;

    if (currentSlide !== 2) stopTimelineAuto();
    if (currentSlide !== 10) stopTour();
    if (currentSlide === 5) drawConstellation();
    if (currentSlide === 10) setTimeout(() => { if (activeGalaxyStar !== null) zoomToStar(activeGalaxyStar); }, 60);
    if (currentSlide === 12) initScratchCanvas();
    if (currentSlide === 13) startTypewriterPoem();
    if (currentSlide === 14) preloadCertificateFile();
  }

  btnPrevSlide.addEventListener('click', () => goToSlide(currentSlide - 1));
  btnNextSlide.addEventListener('click', () => goToSlide(currentSlide + 1));
  document.getElementById('btn-go-finale').addEventListener('click', () => goToSlide(14));
  document.getElementById('btn-enter-universe').addEventListener('click', () => {
    burstCelebration(window.innerWidth / 2, window.innerHeight / 2, 34);
    if (audio.paused) loadTrack(0, true);
    goToSlide(1);
  });

  const letterModal = document.getElementById('letter-modal');
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (!lightbox.classList.contains('hidden') || !letterModal.classList.contains('hidden')) {
      if (e.key === 'Escape') {
        lightbox.classList.add('hidden');
        letterModal.classList.add('hidden');
      }
      return;
    }
    if (e.key === 'ArrowRight') goToSlide(currentSlide + 1);
    else if (e.key === 'ArrowLeft') goToSlide(currentSlide - 1);
    else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
  });

  let touchStartX = null, touchStartY = 0;
  document.addEventListener('touchstart', e => {
    if (e.target.closest('input, canvas, .polaroid-stage, .galaxy-viewport, .playlist-drawer, .modal, .timeline-track')) {
      touchStartX = null; return;
    }
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) goToSlide(currentSlide + (dx < 0 ? 1 : -1));
    touchStartX = null;
  }, { passive: true });

  /* ---------- SLIDE 1: ÓRBITA DE LAS 15 FOTOS (foto1–foto15) ---------- */
  const heroSatLayout = [
    { num: 2,  left: '3%',   top: '6%',  sz: '74px', dur: '4.6s', delay: '0s' },
    { num: 3,  left: '14%',  top: '18%', sz: '54px', dur: '5.4s', delay: '-1.2s' },
    { num: 4,  left: '1%',   top: '33%', sz: '86px', dur: '6.1s', delay: '-0.8s' },
    { num: 5,  left: '15%',  top: '47%', sz: '64px', dur: '4.9s', delay: '-2.1s' },
    { num: 6,  left: '3%',   top: '64%', sz: '58px', dur: '5.7s', delay: '-1.6s' },
    { num: 7,  left: '14%',  top: '76%', sz: '80px', dur: '5.2s', delay: '-2.9s' },
    { num: 8,  left: '25%',  top: '4%',  sz: '48px', dur: '4.3s', delay: '-0.5s' },
    { num: 9,  right: '25%', top: '4%',  sz: '52px', dur: '5.1s', delay: '-1.9s' },
    { num: 10, right: '3%',  top: '8%',  sz: '82px', dur: '5.8s', delay: '-0.7s' },
    { num: 11, right: '14%', top: '22%', sz: '56px', dur: '4.7s', delay: '-2.4s' },
    { num: 12, right: '1%',  top: '37%', sz: '72px', dur: '6.2s', delay: '-1.1s' },
    { num: 13, right: '15%', top: '50%', sz: '84px', dur: '5.3s', delay: '-2.7s' },
    { num: 14, right: '3%',  top: '66%', sz: '52px', dur: '4.8s', delay: '-1.3s' },
    { num: 15, right: '14%', top: '77%', sz: '68px', dur: '5.5s', delay: '-0.9s' }
  ];

  const satWrap = document.getElementById('hero-satellites');
  const mobWrap = document.getElementById('hero-mobile-orbits');

  document.getElementById('hero-main-ring').addEventListener('click', () => openLightboxByNum(1));

  heroSatLayout.forEach(s => {
    const b = document.createElement('button');
    b.className = 'sat-circle';
    if (s.left) b.style.left = s.left;
    if (s.right) b.style.right = s.right;
    b.style.top = s.top;
    b.style.setProperty('--sz', s.sz);
    b.style.setProperty('--dur', s.dur);
    b.style.setProperty('--delay', s.delay);
    b.title = D.photoCaptions[s.num - 1];
    const img = document.createElement('img');
    img.alt = D.photoCaptions[s.num - 1];
    loadSmartPhoto(img, s.num);
    b.appendChild(img);
    b.addEventListener('click', () => {
      const r = b.getBoundingClientRect();
      burstCelebration(r.left + r.width / 2, r.top + r.height / 2, 18);
      openLightboxByNum(s.num);
    });
    satWrap.appendChild(b);

    const mb = document.createElement('button');
    mb.className = 'mob-sat';
    mb.style.setProperty('--sz', s.num % 3 === 0 ? '54px' : (s.num % 2 === 0 ? '46px' : '40px'));
    const mi = document.createElement('img');
    mi.alt = D.photoCaptions[s.num - 1];
    loadSmartPhoto(mi, s.num);
    mb.appendChild(mi);
    mb.addEventListener('click', () => openLightboxByNum(s.num));
    mobWrap.appendChild(mb);
  });

  /* ---------- SLIDE 2: CONTADORES + LATIDOS + FLECHAS ---------- */
  let counterMode = 'sinceStart', s2PhotoIdx = 2;
  const s2Photo = document.getElementById('s2-photo');
  const s2Badge = document.getElementById('s2-photo-badge');
  const s2Cap = document.getElementById('s2-photo-caption');

  function updateS2Photo(num) {
    s2PhotoIdx = ((num - 1 + 15) % 15) + 1;
    swapPhotoAnimated(s2Photo, s2PhotoIdx);
    s2Badge.textContent = `${String(s2PhotoIdx).padStart(2, '0')} / 15`;
    s2Cap.textContent = D.photoCaptions[s2PhotoIdx - 1];
  }
  updateS2Photo(2);
  document.getElementById('s2-prev-photo').addEventListener('click', () => updateS2Photo(s2PhotoIdx - 1));
  document.getElementById('s2-next-photo').addEventListener('click', () => updateS2Photo(s2PhotoIdx + 1));
  s2Photo.addEventListener('click', () => openLightboxByNum(s2PhotoIdx));

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      counterMode = btn.dataset.mode;
      document.getElementById('counter-note').textContent = D.counterNotes[counterMode];
      updateLiveCounters();
    });
  });

  function getSkyState(timeZone, now) {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      hour12: false
    }).format(now);
    const h = parseInt(hourStr, 10) % 24;
    if (h < 5) return D.skyStates.lateNight;
    if (h < 7) return D.skyStates.dawn;
    if (h < 17) return D.skyStates.day;
    if (h < 19) return D.skyStates.sunset;
    return D.skyStates.night;
  }

  function updateLiveCounters() {
    const now = new Date();
    let diffMs = 0;
    if (counterMode === 'sinceStart') diffMs = Math.max(0, now - DATE_START);
    else if (counterMode === 'sinceResume') diffMs = Math.max(0, now - DATE_RESUME);
    else diffMs = Math.max(0, DATE_PAUSE - DATE_START) + Math.max(0, now - DATE_RESUME);

    const totalSec = Math.floor(diffMs / 1000);
    document.getElementById('cnt-days').textContent = Math.floor(totalSec / 86400);
    document.getElementById('cnt-hours').textContent = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, '0');
    document.getElementById('cnt-mins').textContent = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    document.getElementById('cnt-secs').textContent = String(totalSec % 60).padStart(2, '0');

    const bpm = D.whatsapp?.heartbeatsPerMinute || 72;
    const beats = Math.floor((diffMs / 60000) * bpm);
    const beatsEl = document.getElementById('stat-heartbeats');
    if (beatsEl) beatsEl.textContent = beats.toLocaleString('es-EC');

    try {
      document.getElementById('clock-quito').textContent = now.toLocaleTimeString('es-EC', { timeZone: 'America/Guayaquil', hour12: false });
      document.getElementById('clock-mexico').textContent = now.toLocaleTimeString('es-MX', { timeZone: 'America/Mexico_City', hour12: false });
      document.getElementById('sky-quito').textContent = getSkyState('America/Guayaquil', now);
      document.getElementById('sky-mexico').textContent = getSkyState('America/Mexico_City', now);
    } catch {}
  }
  updateLiveCounters();
  setInterval(updateLiveCounters, 1000);

  /* ---------- SLIDE 3: LÍNEA DEL TIEMPO + HISTORIA AUTOMÁTICA ---------- */
  const tlPhoto = document.getElementById('tl-photo');
  const tlChapterPill = document.getElementById('tl-chapter-pill');
  const tlAutoBtn = document.getElementById('tl-auto-btn');
  const tlNodes = Array.from(document.querySelectorAll('.tl-node'));
  let activeTlIdx = 0, tlAutoTimer = null;

  function renderTimelineEvent(idx) {
    activeTlIdx = (idx + D.timelineEvents.length) % D.timelineEvents.length;
    const ev = D.timelineEvents[activeTlIdx];
    tlNodes.forEach((n, i) => n.classList.toggle('active', i === activeTlIdx));
    document.getElementById('tl-date').textContent = ev.date;
    document.getElementById('tl-title').textContent = ev.title;
    document.getElementById('tl-desc').textContent = ev.desc;
    tlChapterPill.textContent = `Capítulo ${String(activeTlIdx + 1).padStart(2, '0')} / ${String(D.timelineEvents.length).padStart(2, '0')}`;
    swapPhotoAnimated(tlPhoto, ev.photo);
  }

  function stopTimelineAuto() {
    if (tlAutoTimer) {
      clearInterval(tlAutoTimer);
      tlAutoTimer = null;
    }
    tlAutoBtn.textContent = '▶ Historia automática';
  }

  renderTimelineEvent(0);
  tlPhoto.addEventListener('click', () => openLightboxByNum(D.timelineEvents[activeTlIdx].photo));
  tlNodes.forEach(node => {
    node.addEventListener('click', () => {
      stopTimelineAuto();
      renderTimelineEvent(Number(node.dataset.index));
    });
  });
  document.getElementById('tl-prev').addEventListener('click', () => {
    stopTimelineAuto();
    renderTimelineEvent(activeTlIdx - 1);
  });
  document.getElementById('tl-next').addEventListener('click', () => {
    stopTimelineAuto();
    renderTimelineEvent(activeTlIdx + 1);
  });
  tlAutoBtn.addEventListener('click', () => {
    if (tlAutoTimer) {
      stopTimelineAuto();
      return;
    }
    tlAutoBtn.textContent = '❚❚ Pausar historia';
    renderTimelineEvent(activeTlIdx + 1);
    tlAutoTimer = setInterval(() => renderTimelineEvent(activeTlIdx + 1), 3400);
  });

  /* ---------- SLIDE 4: MAPA + "TE AMO MUCHI MI CORAZONCITO AZUL" ---------- */
  const distSlider = document.getElementById('distance-slider');
  const kmDisplay = document.getElementById('km-display');
  const heartMx = document.getElementById('heart-mx');
  const heartEc = document.getElementById('heart-ec');
  const heartCollide = document.getElementById('heart-collide');
  const mapMessage = document.getElementById('map-message');
  const unitedBanner = document.getElementById('hearts-united-banner');
  let mapBoomDone = false, uniteAnimTimer = null;

  function quadPoint(t, p0, p1, p2) {
    const u = 1 - t;
    return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y };
  }

  function applyMapProgress(rawVal) {
    const v = Math.max(0, Math.min(1, rawVal / 100));
    const km = Math.round(3130 * (1 - v));
    kmDisplay.textContent = km === 0 ? '0 km · ¡Juntos!' : `${km.toLocaleString('es-EC')} km`;
    const pMx = quadPoint(v * 0.5, { x: 105, y: 88 }, { x: 250, y: 18 }, { x: 395, y: 190 });
    const pEc = quadPoint(1 - v * 0.5, { x: 105, y: 88 }, { x: 250, y: 18 }, { x: 395, y: 190 });
    heartMx.setAttribute('x', pMx.x); heartMx.setAttribute('y', pMx.y + 7);
    heartEc.setAttribute('x', pEc.x); heartEc.setAttribute('y', pEc.y + 7);
    heartCollide.setAttribute('opacity', v > 0.94 ? '1' : '0');

    if (v >= 0.95) {
      unitedBanner.classList.remove('hidden');
      mapMessage.textContent = '¡Te amo muchi mi corazoncito azul! 💙';
      if (!mapBoomDone) {
        mapBoomDone = true;
        burstCelebration(window.innerWidth * 0.45, window.innerHeight * 0.45, 42);
      }
    } else {
      unitedBanner.classList.add('hidden');
      mapBoomDone = false;
      mapMessage.textContent = v > 0.5
        ? 'Ya casi se encuentran… ni océanos ni fronteras nos detienen.'
        : 'Mueve la barra y mira cómo nuestros corazones se encuentran.';
    }
  }
  distSlider.addEventListener('input', () => { clearInterval(uniteAnimTimer); applyMapProgress(Number(distSlider.value)); });
  document.getElementById('btn-auto-unite').addEventListener('click', () => {
    clearInterval(uniteAnimTimer);
    let val = Number(distSlider.value);
    if (val >= 98) { val = 0; distSlider.value = 0; applyMapProgress(0); }
    uniteAnimTimer = setInterval(() => {
      val += 2;
      if (val >= 100) { val = 100; clearInterval(uniteAnimTimer); }
      distSlider.value = val;
      applyMapProgress(val);
    }, 28);
  });

  /* ---------- SLIDE 5: POLAROIDS 3D ---------- */
  document.querySelectorAll('.polaroid').forEach(card => {
    card.addEventListener('click', () => card.classList.toggle('flipped'));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('flipped'); }
    });
  });
  let allFlipped = false;
  document.getElementById('btn-flip-all').addEventListener('click', () => {
    allFlipped = !allFlipped;
    document.querySelectorAll('.polaroid').forEach(c => c.classList.toggle('flipped', allFlipped));
  });
  document.getElementById('btn-shuffle-polaroids').addEventListener('click', () => {
    const stage = document.getElementById('polaroid-stage');
    const items = Array.from(stage.children);
    for (let i = items.length - 1; i > 0; i--) stage.appendChild(items[Math.floor(Math.random() * (i + 1))]);
    items.forEach(el => el.style.setProperty('--rot', `${(Math.random() * 14 - 7).toFixed(1)}deg`));
  });

  /* ---------- SLIDE 6: CONSTELACIÓN 1–8 ---------- */
  const cCanvas = document.getElementById('constellation-canvas');
  const cCtx = cCanvas.getContext('2d');
  const cReveal = document.getElementById('constellation-reveal');
  const cBadge = document.getElementById('constellation-progress-badge');
  const STAR_PTS = [
    { x: 320, y: 120 }, { x: 255, y: 74 }, { x: 185, y: 105 }, { x: 190, y: 182 },
    { x: 320, y: 268 }, { x: 450, y: 182 }, { x: 455, y: 105 }, { x: 385, y: 74 }
  ];
  let connected = 0;

  function drawConstellation() {
    cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    for (let i = 0; i < 40; i++) {
      cCtx.fillStyle = 'rgba(200,225,255,0.28)';
      cCtx.beginPath(); cCtx.arc(((i * 97) % 620) + 10, ((i * 61) % 300) + 10, 1.3, 0, Math.PI * 2); cCtx.fill();
    }
    if (connected > 1) {
      cCtx.strokeStyle = connected === STAR_PTS.length ? '#f9e076' : '#4fc3f7';
      cCtx.lineWidth = 3; cCtx.shadowBlur = 12; cCtx.shadowColor = '#f9e076';
      cCtx.beginPath(); cCtx.moveTo(STAR_PTS[0].x, STAR_PTS[0].y);
      for (let i = 1; i < connected; i++) cCtx.lineTo(STAR_PTS[i].x, STAR_PTS[i].y);
      if (connected === STAR_PTS.length) cCtx.closePath();
      cCtx.stroke(); cCtx.shadowBlur = 0;
    }
    STAR_PTS.forEach((pt, i) => {
      const active = i < connected, isNext = i === connected;
      cCtx.beginPath(); cCtx.arc(pt.x, pt.y, isNext ? 15 : 12, 0, Math.PI * 2);
      cCtx.fillStyle = active ? '#f9e076' : (isNext ? '#4fc3f7' : 'rgba(255,255,255,0.22)');
      cCtx.fill(); cCtx.strokeStyle = '#fff'; cCtx.lineWidth = isNext ? 2 : 1; cCtx.stroke();
      cCtx.fillStyle = active || isNext ? '#060b18' : '#fff';
      cCtx.font = 'bold 12px sans-serif'; cCtx.textAlign = 'center'; cCtx.textBaseline = 'middle';
      cCtx.fillText(String(i + 1), pt.x, pt.y);
    });
    if (cBadge) {
      cBadge.textContent = connected >= STAR_PTS.length
        ? '¡Constelación completada! ✨ (8 / 8)'
        : `Siguiente estrella: #${connected + 1} de ${STAR_PTS.length}`;
    }
  }
  cCanvas.addEventListener('click', e => {
    if (connected >= STAR_PTS.length) return;
    const rect = cCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (cCanvas.width / rect.width);
    const y = (e.clientY - rect.top) * (cCanvas.height / rect.height);
    if (Math.hypot(x - STAR_PTS[connected].x, y - STAR_PTS[connected].y) < 38) {
      connected++; drawConstellation();
      if (connected === STAR_PTS.length) {
        cReveal.classList.remove('hidden');
        burstCelebration(rect.left + rect.width / 2, rect.top + rect.height / 2, 32);
      }
    } else showToast(`Toca la estrella #${connected + 1} ✨`);
  });
  document.getElementById('btn-reset-constellation').addEventListener('click', () => {
    connected = 0; cReveal.classList.add('hidden'); drawConstellation();
  });
  document.getElementById('btn-auto-constellation').addEventListener('click', () => {
    connected = STAR_PTS.length; drawConstellation(); cReveal.classList.remove('hidden');
    burstCelebration(window.innerWidth / 2, window.innerHeight * 0.45, 28);
  });
  drawConstellation();

  /* ---------- SLIDE 7: FRASCO QUE SE LLENA DE ESTRELLITAS + FOTO ---------- */
  const jarBtn = document.getElementById('love-jar-btn');
  const jarStarsLayer = document.getElementById('jar-stars-layer');
  const jarGlow = document.getElementById('jar-glow-liquid');
  const jarPhoto = document.getElementById('jar-photo');
  const jarPhotoPill = document.getElementById('jar-photo-pill');
  const jarResetBtn = document.getElementById('btn-reset-jar');
  const jarSlots = [
    { x: 18, b: 8,  sz: 24 }, { x: 42, b: 6,  sz: 26 }, { x: 68, b: 9,  sz: 22 },
    { x: 26, b: 22, sz: 22 }, { x: 54, b: 20, sz: 27 }, { x: 76, b: 24, sz: 21 },
    { x: 14, b: 36, sz: 23 }, { x: 39, b: 36, sz: 25 }, { x: 64, b: 37, sz: 26 },
    { x: 24, b: 51, sz: 26 }, { x: 50, b: 50, sz: 23 }, { x: 74, b: 52, sz: 24 },
    { x: 20, b: 66, sz: 22 }, { x: 46, b: 65, sz: 28 }, { x: 70, b: 67, sz: 23 }
  ];
  let jarProgress = 0;

  jarPhoto.addEventListener('click', () => {
    const pNum = jarProgress > 0 ? D.jarReasons[(jarProgress - 1) % 15].photo : 9;
    openLightboxByNum(pNum);
  });

  jarBtn.addEventListener('click', () => {
    jarBtn.classList.remove('shake'); void jarBtn.offsetWidth; jarBtn.classList.add('shake');

    if (jarProgress < D.jarReasons.length) {
      const slot = jarSlots[jarProgress];
      const st = document.createElement('span');
      st.className = 'jar-star';
      st.textContent = jarProgress % 3 === 0 ? '🌟' : (jarProgress % 2 === 0 ? '⭐' : '✨');
      st.style.left = `${slot.x}%`;
      st.style.bottom = `${slot.b}%`;
      st.style.setProperty('--star-sz', `${slot.sz}px`);
      jarStarsLayer.appendChild(st);
      jarProgress++;
      jarGlow.style.height = `${Math.min(82, (jarProgress / 15) * 82)}%`;
    }

    const rIdx = (jarProgress - 1) % D.jarReasons.length;
    const item = D.jarReasons[rIdx];
    document.getElementById('jar-note-badge').textContent = `Estrella #${jarProgress} / 15`;
    document.getElementById('jar-note-text').textContent = item.text;
    document.getElementById('jar-count').textContent = jarProgress;
    swapPhotoAnimated(jarPhoto, item.photo);
    jarPhotoPill.textContent = `Foto #${String(item.photo).padStart(2, '0')}`;

    const rect = jarBtn.getBoundingClientRect();
    burstCelebration(rect.left + rect.width / 2, rect.top + 40, jarProgress === 15 ? 42 : 14);

    if (jarProgress === 15) {
      document.getElementById('jar-label').textContent = '¡Lleno de amor! ✨';
      jarResetBtn.classList.remove('hidden');
      showToast('¡Llenaste nuestro frasco de 15 estrellitas! 💙');
    } else {
      document.getElementById('jar-label').textContent = `Tócame (${jarProgress}/15)`;
    }
  });

  jarResetBtn.addEventListener('click', () => {
    jarProgress = 0; jarStarsLayer.innerHTML = ''; jarGlow.style.height = '0%';
    document.getElementById('jar-count').textContent = '0';
    document.getElementById('jar-label').textContent = 'Tócame ✨';
    document.getElementById('jar-note-badge').textContent = 'Toca el frasco';
    document.getElementById('jar-note-text').textContent = 'Vuelve a llenarlo estrella por estrella cuando quieras.';
    swapPhotoAnimated(jarPhoto, 9);
    jarPhotoPill.textContent = 'Recuerdo #09';
    jarResetBtn.classList.add('hidden');
  });

  /* ---------- SLIDE 8: TRIVIA CON RACHA ---------- */
  let tIdx = 0, tScore = 0, tStreak = 0;
  const tBox = document.getElementById('trivia-container');
  const tRes = document.getElementById('trivia-result');
  const tStreakEl = document.getElementById('trivia-streak');

  function updateStreakUI() {
    if (!tStreakEl) return;
    if (tStreak >= 1) {
      tStreakEl.textContent = `Racha x${tStreak} 🔥`;
      tStreakEl.classList.remove('hidden');
    } else {
      tStreakEl.classList.add('hidden');
    }
  }

  function renderTrivia() {
    if (tIdx >= D.trivia.length) {
      tBox.classList.add('hidden'); tRes.classList.remove('hidden');
      document.getElementById('trivia-result-title').textContent = `¡${tScore} de ${D.trivia.length} aciertos!`;
      document.getElementById('trivia-result-desc').textContent = tScore === D.trivia.length
        ? '¡Perfecto! Definitivamente somos almas hechas a la medida, mi muchi 💙'
        : 'Lo importante es que cada día nos seguimos descubriendo y amando más ✨';
      if (tScore === D.trivia.length) burstCelebration(window.innerWidth / 2, window.innerHeight * 0.45, 36);
      return;
    }
    const item = D.trivia[tIdx];
    document.getElementById('trivia-progress').textContent = `Pregunta ${tIdx + 1} de ${D.trivia.length}`;
    document.getElementById('trivia-score-badge').textContent = `Puntos: ${tScore}`;
    document.getElementById('trivia-bar-fill').style.width = `${((tIdx + 1) / D.trivia.length) * 100}%`;
    document.getElementById('trivia-question').textContent = item.q;
    document.getElementById('trivia-feedback').textContent = '';
    updateStreakUI();

    const optsWrap = document.getElementById('trivia-options');
    optsWrap.innerHTML = '';
    item.opts.forEach((opt, i) => {
      const b = document.createElement('button');
      b.className = 'trivia-opt'; b.textContent = opt;
      b.addEventListener('click', () => {
        Array.from(optsWrap.children).forEach(x => x.disabled = true);
        if (i === item.ans) {
          b.classList.add('correct'); tScore++; tStreak++;
          document.getElementById('trivia-feedback').textContent = item.ok;
          burstCelebration(window.innerWidth / 2, window.innerHeight * 0.45, 16);
        } else {
          b.classList.add('wrong'); optsWrap.children[item.ans].classList.add('correct');
          tStreak = 0;
          document.getElementById('trivia-feedback').textContent = 'Casi, muchi, igual te amo muchi 💙';
        }
        updateStreakUI();
        setTimeout(() => { tIdx++; renderTrivia(); }, 1350);
      });
      optsWrap.appendChild(b);
    });
  }
  document.getElementById('btn-retry-trivia').addEventListener('click', () => {
    tIdx = 0; tScore = 0; tStreak = 0;
    tRes.classList.add('hidden'); tBox.classList.remove('hidden'); renderTrivia();
  });
  renderTrivia();

  /* ---------- SLIDE 9: SOBRES + PROGRESO "LEÍDA ✓" ---------- */
  const readLetters = readStorageArray('emy_letters_read_v1').filter(i => D.letters[i]);
  const lettersProgressBadge = document.getElementById('letters-progress-badge');
  const envelopeCards = Array.from(document.querySelectorAll('.envelope-card'));

  function updateLettersUI() {
    envelopeCards.forEach(card => {
      const idx = Number(card.dataset.letter);
      const isRead = readLetters.includes(idx);
      card.classList.toggle('is-read', isRead);
      const badge = card.querySelector('.env-read-badge');
      if (badge) badge.classList.toggle('hidden', !isRead);
    });
    if (lettersProgressBadge) {
      lettersProgressBadge.textContent = readLetters.length >= D.letters.length
        ? `¡Todas leídas! (${D.letters.length} / ${D.letters.length}) 💙`
        : `${readLetters.length} / ${D.letters.length} cartas abiertas`;
    }
  }
  updateLettersUI();

  envelopeCards.forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.letter);
      const L = D.letters[idx];
      if (!readLetters.includes(idx)) {
        readLetters.push(idx);
        saveStorageArray('emy_letters_read_v1', readLetters);
        updateLettersUI();
      }
      document.getElementById('letter-modal-tag').textContent = L.tag;
      document.getElementById('letter-modal-title').textContent = L.title;
      document.getElementById('letter-modal-body').textContent = L.body;
      letterModal.classList.remove('hidden');
    });
  });
  document.getElementById('btn-close-letter').addEventListener('click', () => letterModal.classList.add('hidden'));
  letterModal.addEventListener('click', e => { if (e.target === letterModal) letterModal.classList.add('hidden'); });

  /* ---------- SLIDE 10: PASAPORTE GALÁCTICO DE PROMESAS ---------- */
  const savedPromises = readStorageArray('emy_promises_v2').filter(i => D.promises[i]);
  const pList = document.getElementById('promises-list');

  function updatePassportUI() {
    const pct = Math.round((savedPromises.length / D.promises.length) * 100);
    document.getElementById('promise-meter-fill').style.width = `${pct}%`;
    document.getElementById('bp-comet').style.left = `${pct}%`;
    document.getElementById('promise-meter-label').textContent =
      savedPromises.length === D.promises.length ? '¡Listos para despegar!' : `${savedPromises.length} de ${D.promises.length} sellos`;
    document.getElementById('bp-status-badge').textContent =
      savedPromises.length === D.promises.length ? '¡Sellado al 100%! 💍' : `${pct}% listo ✨`;
  }

  D.promises.forEach((p, i) => {
    const card = document.createElement('button');
    card.className = 'stamp-card' + (savedPromises.includes(i) ? ' stamped' : '');
    card.innerHTML = `<span class="stamp-icon">${p.icon}</span><div><strong>${p.title}</strong><small>${p.sub}</small></div><span class="stamp-mark">SELLADA 💙</span>`;
    card.addEventListener('click', () => {
      const pos = savedPromises.indexOf(i);
      if (pos >= 0) savedPromises.splice(pos, 1);
      else savedPromises.push(i);
      card.classList.toggle('stamped');
      saveStorageArray('emy_promises_v2', savedPromises);
      updatePassportUI();
      if (pos < 0) {
        const r = card.getBoundingClientRect();
        burstCelebration(r.left + r.width / 2, r.top + r.height / 2, savedPromises.length === D.promises.length ? 40 : 12);
      }
      if (savedPromises.length === D.promises.length) showToast('¡Pasaporte galáctico completo, mi muchi! ✈💙');
    });
    pList.appendChild(card);
  });
  updatePassportUI();

  /* ---------- SLIDE 11: "ERES MI CONSTELACIÓN FAVORITA" (UNIVERSO CON ZOOM) ---------- */
  const galViewport = document.getElementById('galaxy-viewport');
  const galWorld = document.getElementById('galaxy-world');
  const galDust = document.getElementById('galaxy-dust');
  const galStarsLayer = document.getElementById('galaxy-stars-layer');
  const galPoly = document.getElementById('galaxy-polyline');
  const galPolyGlow = document.getElementById('galaxy-polyline-glow');
  const galHud = document.getElementById('galaxy-hud');
  const galIntroTip = document.getElementById('galaxy-intro-tip');
  let activeGalaxyStar = null, tourTimer = null;

  for (let i = 0; i < 55; i++) {
    const ms = document.createElement('span');
    ms.className = 'micro-star';
    const sz = 1.5 + Math.random() * 2.5;
    ms.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${sz}px;height:${sz}px;--op:${0.3 + Math.random() * 0.6};--tw:${2 + Math.random() * 3.5}s;`;
    galDust.appendChild(ms);
  }

  const polyPts = D.galaxyStars.map(s => `${s.x * 10},${s.y * 5}`).join(' ');
  galPoly.setAttribute('points', polyPts);
  galPolyGlow.setAttribute('points', polyPts);

  const starEls = D.galaxyStars.map((st, idx) => {
    const btn = document.createElement('button');
    btn.className = 'star-node';
    btn.style.left = `${st.x}%`;
    btn.style.top = `${st.y}%`;
    btn.style.setProperty('--s', `${st.size}px`);
    const img = document.createElement('img');
    img.alt = st.title;
    loadSmartPhoto(img, st.photo);
    const lbl = document.createElement('span');
    lbl.className = 'star-node-label';
    lbl.textContent = st.title;
    btn.appendChild(img);
    btn.appendChild(lbl);
    btn.addEventListener('click', e => {
      e.stopPropagation();
      stopTour();
      zoomToStar(idx);
    });
    galStarsLayer.appendChild(btn);
    return btn;
  });

  function zoomToStar(idx) {
    activeGalaxyStar = (idx + D.galaxyStars.length) % D.galaxyStars.length;
    const st = D.galaxyStars[activeGalaxyStar];
    const rect = galViewport.getBoundingClientRect();
    if (!rect.width) return;

    const scale = window.innerWidth < 700 ? 2.1 : 2.35;
    const sx = (st.x / 100) * rect.width;
    const sy = (st.y / 100) * rect.height;
    const tx = rect.width * 0.5 - sx * scale;
    const ty = rect.height * 0.34 - sy * scale;

    galWorld.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    starEls.forEach((el, i) => el.classList.toggle('active', i === activeGalaxyStar));

    const hudImg = document.getElementById('gal-hud-photo');
    swapPhotoAnimated(hudImg, st.photo);
    document.getElementById('gal-hud-coord').textContent = `Estrella ${String(activeGalaxyStar + 1).padStart(2, '0')} / 15 · ${st.coord}`;
    document.getElementById('gal-hud-title').textContent = st.title;
    document.getElementById('gal-hud-desc').textContent = st.desc;

    galIntroTip.classList.add('hidden');
    galHud.classList.remove('hidden');
  }

  function resetGalaxyZoom() {
    stopTour();
    activeGalaxyStar = null;
    galWorld.style.transform = 'translate(0px, 0px) scale(1)';
    starEls.forEach(el => el.classList.remove('active'));
    galHud.classList.add('hidden');
    galIntroTip.classList.remove('hidden');
  }

  function stopTour() {
    if (tourTimer) { clearInterval(tourTimer); tourTimer = null; }
    document.getElementById('gal-tour-btn').textContent = 'Viajar por las estrellas ✨';
  }

  galViewport.addEventListener('click', e => {
    if (!e.target.closest('.star-node, .galaxy-hud')) resetGalaxyZoom();
  });
  document.getElementById('gal-reset-btn').addEventListener('click', resetGalaxyZoom);
  document.getElementById('gal-hud-close').addEventListener('click', e => { e.stopPropagation(); resetGalaxyZoom(); });
  document.getElementById('gal-prev-star').addEventListener('click', e => { e.stopPropagation(); stopTour(); zoomToStar(activeGalaxyStar - 1); });
  document.getElementById('gal-next-star').addEventListener('click', e => { e.stopPropagation(); stopTour(); zoomToStar(activeGalaxyStar + 1); });
  document.getElementById('gal-zoom-photo').addEventListener('click', e => {
    e.stopPropagation();
    const st = D.galaxyStars[activeGalaxyStar];
    openLightboxByNum(st.photo, `${st.title} · ${st.desc}`);
  });
  document.getElementById('gal-tour-btn').addEventListener('click', () => {
    if (tourTimer) { stopTour(); return; }
    document.getElementById('gal-tour-btn').textContent = 'Pausar viaje ❚❚';
    zoomToStar(activeGalaxyStar === null ? 0 : activeGalaxyStar + 1);
    tourTimer = setInterval(() => zoomToStar(activeGalaxyStar + 1), 2800);
  });
  window.addEventListener('resize', () => { if (currentSlide === 10 && activeGalaxyStar !== null) zoomToStar(activeGalaxyStar); });

  /* ---------- SLIDE 12: RULETA ESTELAR + WHATSAPP A PABLITO BONITO ---------- */
  const marqueeEl = document.getElementById('wheel-marquee');
  for (let i = 0; i < 24; i++) {
    const b = document.createElement('span');
    const a = (i / 24) * Math.PI * 2;
    b.className = 'bulb' + (i % 2 === 0 ? '' : ' alt');
    b.style.left = `${50 + Math.cos(a) * 50}%`;
    b.style.top = `${50 + Math.sin(a) * 50}%`;
    marqueeEl.appendChild(b);
  }

  const wheelCanvas = document.getElementById('wheel-canvas');
  const wCtx = wheelCanvas.getContext('2d');
  const wheelCab = document.querySelector('.wheel-cabinet');
  const wheelPointer = document.getElementById('wheel-pointer');
  const btnWaVoucher = document.getElementById('btn-wa-voucher');
  const wonVouchers = readStorageArray('emy_vouchers_v1').filter(i => D.wheelPrizes[i]);
  let wheelAngle = 0, spinning = false, lastPrizeIdx = null;

  function showPrizeTicket(seg) {
    const prize = D.wheelPrizes[seg];
    if (!prize) return;
    lastPrizeIdx = seg;
    document.getElementById('wheel-code').textContent = `VALE #${prize.code}`;
    document.getElementById('wheel-prize-title').textContent = `${prize.emoji} ${prize.full}`;
    document.getElementById('wheel-prize-desc').textContent = prize.desc;
    btnWaVoucher.classList.remove('hidden');
  }

  function sendPrizeToWhatsApp(seg) {
    const prize = D.wheelPrizes[seg];
    if (!prize) return;
    openWhatsApp(prize.waMessage, `Abriendo WhatsApp para cobrar "${prize.full}" con Pablito bonito 💌`);
  }

  function renderVoucherCollection() {
    document.getElementById('voucher-count').textContent = wonVouchers.length;
    const box = document.getElementById('voucher-chips');
    if (!wonVouchers.length) return;
    box.innerHTML = '';
    wonVouchers.forEach(idx => {
      const prize = D.wheelPrizes[idx];
      const chipBtn = document.createElement('button');
      chipBtn.type = 'button';
      chipBtn.className = 'v-chip';
      chipBtn.textContent = `${prize.emoji} ${prize.short} 💌`;
      chipBtn.title = `Toca para enviar "${prize.full}" a Pablito bonito por WhatsApp`;
      chipBtn.addEventListener('click', () => {
        showPrizeTicket(idx);
        sendPrizeToWhatsApp(idx);
      });
      box.appendChild(chipBtn);
    });
  }
  renderVoucherCollection();

  function drawWheel(angle) {
    const cx = 160, cy = 160, r = 152;
    const n = D.wheelPrizes.length, step = (Math.PI * 2) / n;
    wCtx.clearRect(0, 0, 320, 320);
    D.wheelPrizes.forEach((p, i) => {
      const a0 = angle + i * step, a1 = a0 + step;
      wCtx.beginPath(); wCtx.moveTo(cx, cy); wCtx.arc(cx, cy, r, a0, a1); wCtx.closePath();
      wCtx.fillStyle = i % 2 === 0 ? '#112a5e' : '#c09525';
      wCtx.fill(); wCtx.strokeStyle = '#f9e076'; wCtx.lineWidth = 2; wCtx.stroke();

      wCtx.save(); wCtx.translate(cx, cy); wCtx.rotate(a0 + step / 2);
      wCtx.textAlign = 'right';
      wCtx.fillStyle = i % 2 === 0 ? '#f9e076' : '#060b18';
      wCtx.font = 'bold 12px sans-serif';
      wCtx.fillText(p.short, r - 18, 4);
      wCtx.restore();
    });
  }
  drawWheel(0);

  function triggerSpin() {
    if (spinning) return;
    spinning = true;
    wheelCab.classList.add('spinning');
    const start = wheelAngle;
    const extra = Math.PI * 2 * (5.5 + Math.random() * 2.5) + Math.random() * Math.PI * 2;
    const dur = 3800, t0 = performance.now();
    let prevSeg = -1;

    const anim = now => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3.2);
      wheelAngle = start + extra * ease;
      drawWheel(wheelAngle);

      const n = D.wheelPrizes.length;
      const norm = ((Math.PI * 1.5 - wheelAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const seg = Math.floor(norm / ((Math.PI * 2) / n));
      if (seg !== prevSeg) {
        prevSeg = seg;
        wheelPointer.classList.add('tick');
        setTimeout(() => wheelPointer.classList.remove('tick'), 75);
      }

      if (p < 1) requestAnimationFrame(anim);
      else {
        spinning = false; wheelCab.classList.remove('spinning');
        showPrizeTicket(seg);
        if (!wonVouchers.includes(seg)) {
          wonVouchers.push(seg);
          saveStorageArray('emy_vouchers_v1', wonVouchers);
          renderVoucherCollection();
        }
        burstCelebration(window.innerWidth * 0.55, window.innerHeight * 0.45, 28);
      }
    };
    requestAnimationFrame(anim);
  }
  document.getElementById('btn-spin-wheel').addEventListener('click', triggerSpin);
  document.getElementById('btn-spin-alt').addEventListener('click', triggerSpin);
  btnWaVoucher.addEventListener('click', () => {
    if (lastPrizeIdx !== null) sendPrizeToWhatsApp(lastPrizeIdx);
  });

  /* ---------- SLIDE 13: RASPABLE + VOLVER A RASPAR ---------- */
  const scCanvas = document.getElementById('scratch-canvas');
  const scCtx = scCanvas.getContext('2d');
  const scResetBtn = document.getElementById('btn-reset-scratch');
  let scReady = false, scDrawing = false, scDone = false;

  function initScratchCanvas() {
    if (scReady) return;
    const rect = scCanvas.parentElement.getBoundingClientRect();
    if (!rect.width) return;
    scCanvas.width = rect.width; scCanvas.height = rect.height;
    const grad = scCtx.createLinearGradient(0, 0, scCanvas.width, scCanvas.height);
    grad.addColorStop(0, '#c8a12e'); grad.addColorStop(0.5, '#f9e076'); grad.addColorStop(1, '#9c7818');
    scCtx.globalCompositeOperation = 'source-over';
    scCtx.fillStyle = grad; scCtx.fillRect(0, 0, scCanvas.width, scCanvas.height);
    scCtx.fillStyle = '#0c1936'; scCtx.font = 'bold 20px Georgia, serif'; scCtx.textAlign = 'center';
    scCtx.fillText('✨ Raspa aquí con tu dedo o mouse ✨', scCanvas.width / 2, scCanvas.height / 2);
    scReady = true;
  }
  function scratchAt(cx, cy) {
    if (scDone) return;
    const rect = scCanvas.getBoundingClientRect();
    scCtx.globalCompositeOperation = 'destination-out';
    scCtx.beginPath(); scCtx.arc(cx - rect.left, cy - rect.top, 26, 0, Math.PI * 2); scCtx.fill();
    const data = scCtx.getImageData(0, 0, scCanvas.width, scCanvas.height).data;
    let cleared = 0; const step = 40;
    for (let i = 3; i < data.length; i += step) if (data[i] === 0) cleared++;
    const pct = Math.min(100, Math.round((cleared / (data.length / step)) * 100));
    document.getElementById('scratch-pct').textContent = `Descubierto: ${pct}%`;
    if (pct >= 45) revealAllScratch();
  }
  function revealAllScratch() {
    scDone = true; scCanvas.style.transition = 'opacity 0.55s ease';
    scCanvas.style.opacity = '0'; scCanvas.style.pointerEvents = 'none';
    document.getElementById('scratch-pct').textContent = 'Descubierto: 100% ✨';
    scResetBtn.classList.remove('hidden');
    burstCelebration(window.innerWidth / 2, window.innerHeight * 0.48, 30);
  }
  scCanvas.addEventListener('pointerdown', e => { scDrawing = true; scratchAt(e.clientX, e.clientY); });
  scCanvas.addEventListener('pointermove', e => { if (scDrawing) scratchAt(e.clientX, e.clientY); });
  window.addEventListener('pointerup', () => { scDrawing = false; });
  document.getElementById('btn-reveal-scratch').addEventListener('click', revealAllScratch);
  scResetBtn.addEventListener('click', () => {
    scDone = false; scReady = false;
    scCanvas.style.transition = 'none';
    scCanvas.style.opacity = '1'; scCanvas.style.pointerEvents = 'auto';
    document.getElementById('scratch-pct').textContent = 'Descubierto: 0%';
    scResetBtn.classList.add('hidden');
    initScratchCanvas();
  });

  /* ---------- SLIDE 14: POEMA + REPETIR ---------- */
  let poemStarted = false, poemTimer = null;
  function runPoemTypewriter() {
    clearInterval(poemTimer);
    const el = document.getElementById('typewriter-poem');
    el.textContent = '';
    let i = 0;
    poemTimer = setInterval(() => {
      el.textContent += D.poem[i++];
      if (i >= D.poem.length) clearInterval(poemTimer);
    }, 34);
  }
  function startTypewriterPoem() {
    if (poemStarted) return;
    poemStarted = true;
    runPoemTypewriter();
  }
  document.getElementById('btn-replay-poem').addEventListener('click', () => {
    poemStarted = true;
    runPoemTypewriter();
  });

  /* ---------- SLIDE 15: PROPUESTA FINAL + ACTA (foto16) ---------- */
  const btnYes = document.getElementById('btn-yes');
  const btnNo = document.getElementById('btn-no');
  const arena = document.getElementById('proposal-arena');
  const noReaction = document.getElementById('no-reaction');
  let noCount = 0;

  function dodgeNoButton() {
    const ar = arena.getBoundingClientRect(), br = btnNo.getBoundingClientRect();
    btnNo.style.position = 'absolute';
    btnNo.style.left = `${Math.random() * Math.max(20, ar.width - br.width - 10)}px`;
    btnNo.style.top = `${Math.random() * Math.max(10, ar.height - br.height - 6)}px`;
    btnNo.style.transform = `scale(${Math.max(0.7, 1 - noCount * 0.06)})`;
    noReaction.textContent = D.noPhrases[noCount % D.noPhrases.length];
    noCount++;
    btnYes.style.transform = `scale(${Math.min(1.22, 1 + noCount * 0.05)})`;
  }
  btnNo.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') dodgeNoButton(); });
  btnNo.addEventListener('click', dodgeNoButton);

  function launchGrandFireworks() {
    [[0.2, 0.3], [0.8, 0.3], [0.5, 0.25], [0.35, 0.5], [0.65, 0.45]].forEach(([fx, fy], i) => {
      setTimeout(() => burstCelebration(window.innerWidth * fx, window.innerHeight * fy, 52), i * 320);
    });
  }

  function downloadCertificate(silent = false) {
    if (!certImg || !certImg.src || certImg.src.startsWith('data:image/svg')) {
      showToast('Asegúrate de tener foto16.jpeg en la carpeta assets/ 💙');
      return false;
    }
    const triggerDownload = href => {
      const a = document.createElement('a');
      a.href = href;
      a.download = D.certificate.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    if (cachedCertFile) {
      const url = URL.createObjectURL(cachedCertFile);
      triggerDownload(url);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } else {
      triggerDownload(certImg.src);
    }
    if (!silent) showToast('¡Acta de matrimonio descargada! 💍📥');
    return true;
  }

  function fallbackShareCertWhatsApp() {
    downloadCertificate(true);
    openWhatsApp(
      D.certificate.waMessage,
      '¡Descargamos tu acta y abrimos WhatsApp! Solo adjunta la foto y envíasela a tu esposito hermoso 💍💌'
    );
  }

  document.getElementById('btn-zoom-cert').addEventListener('click', () => {
    openLightboxBySrc(certImg.src, D.certificate.caption);
  });

  document.getElementById('btn-download-cert').addEventListener('click', () => {
    downloadCertificate(false);
  });

  document.getElementById('btn-share-cert-wa').addEventListener('click', () => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (
      isMobile &&
      cachedCertFile &&
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [cachedCertFile] })
    ) {
      navigator.share({
        title: 'Acta de Matrimonio · Emily & Pablo',
        text: D.certificate.waMessage,
        files: [cachedCertFile]
      }).catch(err => {
        if (err && err.name === 'AbortError') return;
        fallbackShareCertWhatsApp();
      });
      return;
    }
    fallbackShareCertWhatsApp();
  });

  btnYes.addEventListener('click', () => {
    document.getElementById('proposal-card').classList.add('hidden');
    document.getElementById('celebration-card').classList.remove('hidden');
    document.getElementById('promise-certificate-date').textContent =
      `Sellado bajo las estrellas · ${new Date().toLocaleString('es-EC', { dateStyle: 'long', timeStyle: 'short' })}`;
    slides[14].scrollTop = 0;
    preloadCertificateFile();
    loadTrack(2, true);
    showToast('Sonando: Marry You — Bruno Mars 💍');
    launchGrandFireworks();
  });
  document.getElementById('btn-more-fireworks').addEventListener('click', launchGrandFireworks);
  document.getElementById('btn-restart-deck').addEventListener('click', () => goToSlide(0));

  goToSlide(0);
})();