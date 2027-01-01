const wedding = window.WEDDING ?? {};
const ceremony = wedding.ceremony ?? {};
const byId = (id) => document.getElementById(id);
const couple = (wedding.names ?? []).filter(Boolean).join(" · ");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let statusTimer;
function announce(message) {
  clearTimeout(statusTimer);
  const status = byId("status");
  if (!status) return;
  status.textContent = message;
  statusTimer = setTimeout(() => { status.textContent = ""; }, 3500);
}

function showText(id, value) {
  if (!value) return;
  const element = byId(id);
  if (!element) return;
  element.textContent = value;
  element.hidden = false;
}

function externalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function showLink(id, href) {
  if (!href) return;
  const element = byId(id);
  if (!element) return;
  element.href = href;
  element.hidden = false;
}

async function copy(value, successMessage) {
  try {
    await navigator.clipboard.writeText(value);
    announce(successMessage);
  } catch {
    window.prompt("아래 내용을 복사해 주세요.", value);
  }
}

function calendarDate(value) {
  if (!value || !/(?:Z|[+-]\d\d:\d\d)$/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const calendarStamp = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
const calendarText = (value) => value
  .replace(/\\/g, "\\\\")
  .replace(/\r\n|\r|\n/g, "\\n")
  .replaceAll(",", "\\,")
  .replaceAll(";", "\\;");

function saveCalendar(start) {
  const configuredEnd = calendarDate(ceremony.end);
  const end = configuredEnd > start ? configuredEnd : new Date(start.getTime() + 3600000);
  const location = [ceremony.name, ceremony.hall, ceremony.address].filter(Boolean).join(" ");
  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Wedding Invitation//KO",
    "BEGIN:VEVENT",
    `UID:${calendarStamp(start)}-${encodeURIComponent(couple || "wedding")}@${window.location.hostname || "wedding.local"}`,
    `DTSTAMP:${calendarStamp(new Date())}`,
    `DTSTART:${calendarStamp(start)}`,
    `DTEND:${calendarStamp(end)}`,
    `SUMMARY:${calendarText(couple ? `${couple} 결혼식` : "결혼식")}`,
    `LOCATION:${calendarText(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const objectUrl = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
  const download = document.createElement("a");
  download.href = objectUrl;
  download.download = "wedding.ics";
  download.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 3000);
}

/* Confetti & Emoji Celebration Engine */
function createConfetti() {
  const canvas = byId("confetti-canvas");
  if (!canvas) return { burst: () => {} };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { burst: () => {} };

  let particles = [];
  let rafId = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  function tick() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => p.life > 0 && p.y < window.innerHeight + 60);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.life -= p.decay;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.emoji) {
        ctx.font = `${p.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.emoji, 0, 0);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      }
      ctx.restore();
    }
    if (particles.length) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function burst({
    x = window.innerWidth * 0.5,
    y = window.innerHeight * 0.45,
    count = 46,
    emojis = ["💍", "🍖", "🍄", "☃️", "🍙", "✧", "💖"],
    colors = ["#f4d5a0", "#e9b7d6", "#b9a7e8", "#fffbf4", "#9ee3d4"],
  } = {}) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 3.2 + Math.random() * 6.8;
      const isEmoji = emojis.length && i % 4 === 0;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.6,
        gravity: 0.14 + Math.random() * 0.06,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.16,
        size: isEmoji ? 18 + Math.random() * 8 : 7 + Math.random() * 5,
        emoji: isEmoji ? emojis[Math.floor(Math.random() * emojis.length)] : "",
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.011 + Math.random() * 0.008,
      });
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  return { burst };
}

const confetti = createConfetti();

/* Night Sky Canvas (Stars + Snowflakes + Shooting Stars) */
function setupNightSky() {
  const canvas = byId("night-sky");
  const heroWrap = byId("top");
  if (!canvas || !heroWrap) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let stars = [];
  let flakes = [];
  let shooter = null;
  let nextShootAt = performance.now() + 3800;
  let rafId = 0;
  let inView = true;

  function initParticles() {
    const area = width * height;
    const starCount = Math.max(48, Math.min(125, Math.floor(area / 7800)));
    const flakeCount = Math.max(24, Math.min(62, Math.floor(area / 17000)));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.45,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.018,
      gold: Math.random() < 0.34,
    }));
    flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.1,
      vy: 0.25 + Math.random() * 0.55,
      vx: (Math.random() - 0.5) * 0.32,
      drift: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.42,
    }));
  }

  function resize() {
    const rect = heroWrap.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
    drawFrame(performance.now(), false);
  }

  function drawFrame(now, animate) {
    ctx.clearRect(0, 0, width, height);

    for (const s of stars) {
      if (animate) s.phase += s.speed;
      const alpha = 0.28 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.gold
        ? `rgba(244, 213, 160, ${alpha.toFixed(3)})`
        : `rgba(255, 251, 244, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    for (const f of flakes) {
      if (animate) {
        f.drift += 0.012;
        f.x += f.vx + Math.sin(f.drift) * 0.22;
        f.y += f.vy;
        if (f.y > height + 8) { f.y = -8; f.x = Math.random() * width; }
        if (f.x < -8) f.x = width + 8;
        if (f.x > width + 8) f.x = -8;
      }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 251, 244, ${f.alpha.toFixed(3)})`;
      ctx.fill();
    }

    if (animate) {
      if (!shooter && now >= nextShootAt) {
        shooter = {
          x: width * (0.2 + Math.random() * 0.65),
          y: height * (0.06 + Math.random() * 0.25),
          vx: -6.2 - Math.random() * 2.5,
          vy: 2.6 + Math.random() * 1.4,
          life: 1,
        };
        nextShootAt = now + 5200 + Math.random() * 5500;
      }
      if (shooter) {
        shooter.x += shooter.vx;
        shooter.y += shooter.vy;
        shooter.life -= 0.028;
        const grad = ctx.createLinearGradient(
          shooter.x,
          shooter.y,
          shooter.x - shooter.vx * 11,
          shooter.y - shooter.vy * 11,
        );
        grad.addColorStop(0, `rgba(244, 213, 160, ${Math.max(0, shooter.life)})`);
        grad.addColorStop(1, "rgba(244, 213, 160, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(shooter.x, shooter.y);
        ctx.lineTo(shooter.x - shooter.vx * 11, shooter.y - shooter.vy * 11);
        ctx.stroke();
        if (shooter.life <= 0) shooter = null;
      }
    }
  }

  function loop(now) {
    if (!inView || document.hidden) {
      rafId = 0;
      return;
    }
    drawFrame(now, true);
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (prefersReducedMotion || rafId || !inView || document.hidden) return;
    rafId = requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", resize);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
      if (inView) startLoop();
    });
    observer.observe(heroWrap);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) startLoop();
  });
  startLoop();
}

/* Basic Info */
showText("first-name", wedding.names?.[0]);
showText("second-name", wedding.names?.[1]);
if (couple) document.title = `${couple}의 결혼식`;
showText("invitation-message", wedding.invitation);
if (wedding.cover?.src) {
  const cover = byId("hero-image");
  const coverLink = byId("hero-photo-link");
  if (cover && cover.getAttribute("src") !== wedding.cover.src) cover.src = wedding.cover.src;
  if (cover) {
    cover.alt = wedding.cover.alt ?? "";
    if (wedding.cover.width && wedding.cover.height) {
      cover.width = wedding.cover.width;
      cover.height = wedding.cover.height;
    }
  }
  if (coverLink) coverLink.href = wedding.cover.src;
  if (wedding.cover.caption) showText("hero-caption", wedding.cover.caption);
}

const start = calendarDate(ceremony.start);
let dateLabel = ceremony.date;
let timeLabel = "";
if (start) {
  const date = new Intl.DateTimeFormat("ko-KR", { dateStyle: "full", timeZone: "Asia/Seoul" });
  const time = new Intl.DateTimeFormat("ko-KR", { timeStyle: "short", timeZone: "Asia/Seoul" });
  dateLabel = date.format(start);
  timeLabel = time.format(start);
  const calendar = byId("calendar");
  calendar.hidden = false;
  calendar.addEventListener("click", () => saveCalendar(start));
}

const scheduleText = [[dateLabel, timeLabel].filter(Boolean).join(" "), ceremony.name].filter(Boolean).join(" · ");
showText("date-text", dateLabel);
showText("time-text", timeLabel);
showText("hero-schedule", scheduleText);
showText("cover-schedule", scheduleText);
showText("venue-name", ceremony.name || ceremony.address);
showText("venue-hall", ceremony.hall);
showText("venue-address", ceremony.name ? ceremony.address : "");
showText("travel", ceremony.travel);

const mapUrl = externalUrl(ceremony.mapUrl) ||
  (ceremony.address && `https://map.naver.com/p/search/${encodeURIComponent(ceremony.address)}`);
showLink("map", mapUrl);
if (mapUrl || ceremony.address) byId("location-actions").hidden = false;
if (ceremony.address) {
  const button = byId("copy-address");
  button.hidden = false;
  button.addEventListener("click", () => copy(ceremony.address, "주소를 복사했어요."));
}
showLink("rsvp", externalUrl(wedding.rsvpUrl));

/* Lightbox with Captions */
const lightbox = byId("lightbox");
let activePhotos = [];
let activeIndex = 0;

function displayPhoto(index) {
  activeIndex = (index + activePhotos.length) % activePhotos.length;
  const photo = activePhotos[activeIndex];
  const fullSrc = photo.viewerSrc || photo.src;
  const image = byId("viewer-image");
  image.src = fullSrc;
  image.alt = photo.alt || "";
  byId("view-original").href = fullSrc;
  byId("photo-count").textContent = `${activeIndex + 1} / ${activePhotos.length}`;
  byId("photo-caption").textContent = photo.caption || photo.alt || "";
  byId("viewer-nav").hidden = activePhotos.length < 2;
}

function openLightbox(photos, index = 0) {
  if (!lightbox?.showModal || !photos.length) return;
  activePhotos = photos;
  displayPhoto(index);
  lightbox.showModal();
  byId("close-photo").focus();
}

function createPhotoLink(photo, photos, index) {
  const link = document.createElement("a");
  link.className = "photo-link";
  link.href = photo.viewerSrc || photo.src;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const image = document.createElement("img");
  image.src = photo.src;
  image.alt = photo.alt || "";
  image.loading = "lazy";
  image.decoding = "async";
  if (photo.width && photo.height) {
    image.width = photo.width;
    image.height = photo.height;
  }
  link.append(image);
  link.addEventListener("click", (event) => {
    if (!lightbox?.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openLightbox(photos, index);
  });
  return link;
}

function renderPhotos(container, photos) {
  if (!container) return;
  const links = photos.map((photo, index) => createPhotoLink(photo, photos, index));
  container.replaceChildren(...links);
}

const heroLink = byId("hero-photo-link");
if (heroLink && wedding.cover?.src) {
  heroLink.addEventListener("click", (event) => {
    if (!lightbox?.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openLightbox([wedding.cover], 0);
  });
}

byId("close-photo").addEventListener("click", () => lightbox.close());
byId("prev-photo").addEventListener("click", () => displayPhoto(activeIndex - 1));
byId("next-photo").addEventListener("click", () => displayPhoto(activeIndex + 1));
lightbox.addEventListener("keydown", (event) => {
  if (activePhotos.length < 2) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    displayPhoto(activeIndex + (event.key === "ArrowLeft" ? -1 : 1));
  }
});
lightbox.addEventListener("click", (event) => {
  if (event.target !== lightbox) return;
  const bounds = lightbox.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) lightbox.close();
});

/* Normalize album/friend photo entries */
function normalizeFiles(groupName, files) {
  return (files ?? []).map((entry, idx) => {
    const file = typeof entry === "string" ? entry : entry.file;
    const viewerFile = typeof entry === "string" ? "" : (entry.viewerFile || "");
    const caption = typeof entry === "string"
      ? `${groupName} 추억 #${idx + 1}`
      : (entry.caption || `${groupName} 추억 #${idx + 1}`);
    const alt = typeof entry === "string"
      ? `${groupName} 사진 ${idx + 1}`
      : (entry.alt || caption);
    return {
      src: `./assets/${encodeURIComponent(file)}`,
      viewerSrc: viewerFile ? `./assets/${encodeURIComponent(viewerFile)}` : "",
      alt,
      caption,
    };
  });
}

/* RPG Profiles */
if (wedding.profiles?.length) {
  const grid = byId("profile-grid");
  const cards = wedding.profiles.map((profile) => {
    const article = document.createElement("article");
    article.className = "profile-card";
    const statsHtml = (profile.stats ?? []).map((stat) => `
      <div class="stat-row">
        <span class="stat-label">${stat.label}</span>
        <span class="stat-track"><span class="stat-fill" style="width:${Math.min(100, Math.max(0, stat.value))}%"></span></span>
        <span class="stat-val">${stat.text}</span>
      </div>
    `).join("");
    article.innerHTML = `
      <p class="profile-role">${profile.role}</p>
      <div class="profile-head">
        <h3 class="profile-name">${profile.name}</h3>
        <span class="profile-title">${profile.title}</span>
      </div>
      <p class="profile-quote">${profile.quote}</p>
      <div class="profile-stats">${statsHtml}</div>
    `;
    return article;
  });
  grid.replaceChildren(...cards);
  byId("profiles-section").hidden = false;
}

/* First Meet & Chats */
if (wedding.firstMeet) renderPhotos(byId("first-photo"), [wedding.firstMeet]);
if (wedding.firstChats?.length) {
  renderPhotos(byId("first-chat"), wedding.firstChats);
} else if (wedding.firstChat) {
  renderPhotos(byId("first-chat"), [wedding.firstChat]);
}

/* Party Photos */
if (wedding.photos?.length) {
  renderPhotos(byId("party-photos"), wedding.photos);
  byId("party").hidden = false;
}

/* Shared Game Albums + Subtle Lower Row (제2의 나라, 스카이) */
const primaryAlbums = (wedding.albums ?? []).filter((album) => album.files?.length);
const secretAlbums = (wedding.secretAlbums ?? []).filter((album) => album.files?.length);

if (primaryAlbums.length || secretAlbums.length) {
  const albumGrid = byId("album-photos");
  const mainFiltersWrap = byId("album-filters");
  const mainButtons = primaryAlbums.map((album, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "album-filter";
    button.textContent = `${album.name} (${album.files.length})`;
    button.setAttribute("aria-controls", "album-photos");
    button.addEventListener("click", () => selectPrimaryAlbum(index));
    return button;
  });

  function selectPrimaryAlbum(index) {
    const album = primaryAlbums[index];
    if (!album) return;
    mainButtons.forEach((btn, btnIndex) => btn.setAttribute("aria-pressed", String(index === btnIndex)));
    albumGrid.setAttribute("aria-label", `${album.name} 사진`);
    renderPhotos(albumGrid, normalizeFiles(album.name, album.files));
  }

  if (mainButtons.length) {
    mainFiltersWrap.append(...mainButtons);
    selectPrimaryAlbum(0);
  }

  if (secretAlbums.length) {
    const secretBar = byId("album-secret-bar");
    const secretFiltersWrap = byId("album-secret-filters");
    const secretPanel = byId("album-secret-panel");
    const secretPhotos = byId("album-secret-photos");
    const secretVideoWrap = byId("album-secret-video-wrap");
    const secretVideoTitle = byId("album-secret-video-title");
    const secretVideo = byId("album-secret-video");
    const albumWhisper = byId("album-whisper");
    let activeSecretIndex = -1;

    const secretButtons = secretAlbums.map((album, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "album-filter album-filter-secret";
      if (album.theme) button.dataset.theme = album.theme;
      button.textContent = `${album.name} (${album.files.length + (album.video ? 1 : 0)})`;
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-controls", "album-secret-photos");
      button.addEventListener("click", (event) => toggleSecretAlbum(index, event));
      return button;
    });

    function stopSecretVideo() {
      if (secretVideo) secretVideo.pause();
      if (secretVideoWrap) secretVideoWrap.hidden = true;
    }

    function toggleSecretAlbum(index, event) {
      if (activeSecretIndex === index) {
        activeSecretIndex = -1;
        secretButtons.forEach((btn) => btn.setAttribute("aria-pressed", "false"));
        stopSecretVideo();
        secretPanel.hidden = true;
        return;
      }

      activeSecretIndex = index;
      const album = secretAlbums[index];
      secretButtons.forEach((btn, btnIndex) => btn.setAttribute("aria-pressed", String(index === btnIndex)));
      secretPhotos.setAttribute("aria-label", `${album.name} 사진`);
      renderPhotos(secretPhotos, normalizeFiles(album.name, album.files));

      if (album.video?.src && secretVideo && secretVideoWrap) {
        secretVideoTitle.textContent = album.video.title || "";
        secretVideo.muted = true;
        if (secretVideo.getAttribute("src") !== album.video.src) {
          secretVideo.src = album.video.src;
        }
        secretVideoWrap.hidden = false;
      } else {
        stopSecretVideo();
      }

      if (album.whisper) {
        albumWhisper.textContent = album.whisper;
        albumWhisper.dataset.theme = album.theme || "";
        albumWhisper.hidden = false;
      } else {
        albumWhisper.hidden = true;
      }

      secretPanel.hidden = false;

      const rect = event.currentTarget.getBoundingClientRect();
      const burstThemes = {
        amber: { emojis: ["✧", "🌟", "💛"], colors: ["#f6c77a", "#fff3d6", "#e8b366"] },
        sky: { emojis: ["✧", "☂️", "🩵"], colors: ["#7ce8d0", "#c4f7ec", "#8ecae6"] },
        spire: { emojis: ["✧", "🃏", "❤️"], colors: ["#e2879d", "#ffdce5", "#f4d5a0"] },
      };
      const burstStyle = burstThemes[album.theme] || burstThemes.amber;
      confetti.burst({
        x: event.clientX || (rect.left + rect.width / 2),
        y: event.clientY || (rect.top + rect.height / 2),
        count: 26,
        emojis: burstStyle.emojis,
        colors: burstStyle.colors,
      });
    }

    secretFiltersWrap.append(...secretButtons);
    secretBar.hidden = false;
  }

  byId("albums").hidden = false;
}

/* Groom's Special Exhibition Museum */
if (wedding.keepsakes?.length) {
  const museumList = byId("keepsake-list");
  const cards = wedding.keepsakes.map((item, idx) => {
    const card = document.createElement("article");
    card.className = "exhibit-card";

    const frame = document.createElement("div");
    frame.className = "exhibit-frame";
    frame.append(createPhotoLink(item, wedding.keepsakes, idx));

    const plaque = document.createElement("div");
    plaque.className = "exhibit-plaque";
    plaque.innerHTML = `
      <p class="exhibit-num">${item.number || `EXHIBIT 0${idx + 1}`}</p>
      <h4 class="exhibit-title">${item.title}</h4>
      <p class="exhibit-meta">${[item.artist, item.medium].filter(Boolean).join(" · ")}</p>
      <p class="exhibit-comment">${item.comment || ""}</p>
    `;

    card.append(frame, plaque);
    return card;
  });
  museumList.classList.toggle("is-single", wedding.keepsakes.length === 1);
  museumList.replaceChildren(...cards);
  byId("keepsake").hidden = false;
}

/* Banquet Menu Section (철이 셰프 특선 수제 김밥) */
if (wedding.banquet) {
  const b = wedding.banquet;
  const card = byId("banquet-card");

  const photoWrap = document.createElement("div");
  photoWrap.className = "banquet-photo";
  const stamp = document.createElement("span");
  stamp.className = "banquet-stamp";
  stamp.textContent = "CHEF'S SPECIAL 🍙";
  photoWrap.append(stamp);
  if (b.photo?.src) {
    photoWrap.append(createPhotoLink(b.photo, [b.photo], 0));
  }

  const menu = document.createElement("div");
  menu.className = "banquet-menu";
  const coursesHtml = (b.courses ?? []).map((c) => `
    <div class="banquet-course">
      <dt>${c.label}</dt>
      <dd>${c.text}</dd>
    </div>
  `).join("");
  menu.innerHTML = `
    <p class="eyebrow">${b.eyebrow || "BANQUET"}</p>
    <h2 id="banquet-heading">${b.title || "오늘의 피로연"}</h2>
    <p class="banquet-dish">${b.dish || ""}</p>
    <p class="banquet-sub">${b.subtitle || ""}</p>
    <dl class="banquet-courses">${coursesHtml}</dl>
    <p class="banquet-note">${b.note || ""}</p>
    <div class="banquet-actions">
      <button type="button" class="button" id="banquet-taste">김밥 한 점 먹어보기 🍙</button>
      <span class="banquet-bite-count" id="banquet-bite-count" hidden></span>
    </div>
  `;

  if (b.backdrop) {
    card.classList.add("has-backdrop");
    card.style.setProperty("--banquet-bg", `url("${encodeURI(b.backdrop)}")`);
  }
  card.replaceChildren(photoWrap, menu);
  byId("banquet").hidden = false;

  const tasteBtn = byId("banquet-taste");
  const biteEl = byId("banquet-bite-count");
  const tasteLines = [
    "냠! 참치랑 햄이 꽉 찼어요 — 철이 셰프 최고! 🍙",
    "아삭한 단무지까지 완벽한 피로연이에요 ✨",
    "한 줄 더 포장해 가고 싶은 맛! 💛",
    "에린 최고 맛집 인정합니다 ✧",
  ];
  let bites = 0;
  tasteBtn?.addEventListener("click", (event) => {
    bites += 1;
    const rect = tasteBtn.getBoundingClientRect();
    confetti.burst({
      x: event.clientX || (rect.left + rect.width / 2),
      y: event.clientY || rect.top,
      count: 26,
      emojis: ["🍙", "✨", "💛", "✧"],
      colors: ["#f4d5a0", "#ffe5b4", "#a8dadc", "#fffbf4"],
    });
    if (biteEl) {
      biteEl.hidden = false;
      biteEl.textContent = `${bites}점째 시식 완료 🍙`;
    }
    announce(tasteLines[(bites - 1) % tasteLines.length]);
  });
}

/* Finale Group Shots Section (우리가좍 사랑해) */
if (wedding.groupShots?.photos?.length) {
  const g = wedding.groupShots;
  showText("group-eyebrow", g.eyebrow);
  showText("group-heading", g.title);
  showText("group-sub", g.subtitle);
  renderPhotos(byId("group-grid"), g.photos);
  byId("group-shots").hidden = false;
}

/* Bride's Speech Finale Video (신부의 고마움의 한마디) */
if (wedding.brideThanks?.video) {
  const t = wedding.brideThanks;
  showText("bride-thanks-eyebrow", t.eyebrow);
  showText("bride-thanks-heading", t.title);
  showText("bride-thanks-sub", t.subtitle);
  const video = byId("bride-thanks-video");
  if (video) {
    video.muted = true;
    video.src = t.video;
  }
  byId("bride-thanks").hidden = false;
}

/* Video Section (opened by default; muted so web BGM keeps playing) */
if (wedding.video) {
  const section = byId("video-section");
  const video = byId("memory-video");
  video.muted = true;
  video.src = wedding.video;
  section.open = true;
  section.addEventListener("toggle", () => {
    if (!section.open) video.pause();
  });
  section.hidden = false;
}

/* Share Button */
if (["http:", "https:"].includes(window.location.protocol)) {
  const share = byId("share");
  share.hidden = false;
  share.addEventListener("click", async () => {
    const pageUrl = new URL(window.location.href);
    pageUrl.hash = "";
    if (navigator.share) {
      try {
        await navigator.share({ title: document.title, url: pageUrl.href });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    await copy(pageUrl.href, "청첩장 링크를 복사했어요.");
  });
}

/* Playful Party Invitation Modal + Confetti Counter */
function setupPartyAndCelebration() {
  const modal = byId("party-modal");
  const openBtn = byId("open-party-modal");
  const heroBtn = byId("hero-party-btn");
  const acceptBtn = byId("party-accept");
  const declineBtn = byId("party-decline");
  const closeBtn = byId("party-close");
  const tease = byId("party-tease");
  const celebrateBtn = byId("celebrate-btn");
  const celebrateCountEl = byId("celebrate-count");

  const teases = [
    "어딜 도망가려구! ✧",
    "거절 버튼은 장식입니다 😌",
    "철이가 수제 김밥 싸놓고 기다려요 🍙",
    "달빛 바다에서 ‘고기’도 외쳐야 해요 🍖",
    "결국 수락하게 되어 있어요 💍",
  ];
  let dodgeCount = 0;

  function resetDecline() {
    dodgeCount = 0;
    if (declineBtn) {
      declineBtn.style.transform = "";
      declineBtn.textContent = "거절하기";
    }
    if (tease) tease.textContent = "";
  }

  function openModal() {
    if (!modal?.showModal) return;
    resetDecline();
    modal.showModal();
  }

  function dodgeDecline(event) {
    if (event) event.preventDefault();
    const angle = Math.random() * Math.PI * 2;
    const distX = 56 + Math.random() * 58;
    const distY = 26 + Math.random() * 42;
    const dx = Math.round(Math.cos(angle) * distX);
    const dy = Math.round(Math.sin(angle) * distY);
    declineBtn.style.transform = `translate(${dx}px, ${dy}px)`;
    tease.textContent = teases[dodgeCount % teases.length];
    dodgeCount += 1;
    if (dodgeCount >= 5) {
      declineBtn.textContent = "수락할게요(?)";
    }
  }

  openBtn?.addEventListener("click", openModal);
  heroBtn?.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", () => modal?.close());
  modal?.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });

  declineBtn?.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") dodgeDecline(event);
  });
  declineBtn?.addEventListener("click", (event) => {
    if (dodgeCount >= 5) {
      acceptBtn?.click();
      return;
    }
    dodgeDecline(event);
  });

  acceptBtn?.addEventListener("click", () => {
    modal?.close();
    confetti.burst({ x: window.innerWidth * 0.5, y: window.innerHeight * 0.45, count: 64 });
    announce("파티에 합류했습니다! 1월 1일 에린에서 만나요 ✧");
  });

  let cheerCount = Number(localStorage.getItem("wedding-cheers") || 0);
  function renderCheerCount() {
    if (!celebrateCountEl || cheerCount <= 0) return;
    celebrateCountEl.hidden = false;
    celebrateCountEl.textContent = `지금까지 축하 폭죽을 ${cheerCount}번 쏘았어요 ✧`;
  }
  renderCheerCount();

  celebrateBtn?.addEventListener("click", (event) => {
    const rect = celebrateBtn.getBoundingClientRect();
    confetti.burst({
      x: event.clientX || (rect.left + rect.width / 2),
      y: event.clientY || rect.top,
      count: 52,
    });
    cheerCount += 1;
    try { localStorage.setItem("wedding-cheers", String(cheerCount)); } catch {}
    renderCheerCount();
    announce("카오르 ♥ 병철 결혼 축하해요! 🎉");
  });
}

/* BGM Controller */
function setupBgm(config) {
  const noop = { start: async () => false, pause: () => {}, markSilent: () => {} };
  if (!config?.src) return noop;
  const audio = byId("bgm");
  const toggle = byId("bgm-toggle");
  const label = byId("bgm-label");
  if (!audio || !toggle || !label) return noop;

  const title = config.title || "BGM";
  const targetVolume = typeof config.volume === "number"
    ? Math.min(1, Math.max(0, config.volume))
    : 0.45;

  audio.src = config.src;
  audio.loop = true;
  audio.volume = targetVolume;
  toggle.hidden = false;

  let userPaused = false;
  let pausedByVisibility = false;
  let fadeFrame = 0;

  function setUi(playing) {
    toggle.setAttribute("aria-pressed", String(playing));
    toggle.setAttribute("aria-label", playing ? `${title} 일시정지` : `${title} 재생`);
    label.textContent = playing ? title : `BGM · ${title}`;
  }

  function fadeIn() {
    cancelAnimationFrame(fadeFrame);
    const startVolume = 0.02;
    const duration = 900;
    const startedAt = performance.now();
    audio.volume = startVolume;
    const step = (now) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      audio.volume = startVolume + (targetVolume - startVolume) * progress;
      if (progress < 1 && !audio.paused) {
        fadeFrame = requestAnimationFrame(step);
      }
    };
    fadeFrame = requestAnimationFrame(step);
  }

  async function playBgm({ fade = true } = {}) {
    try {
      await audio.play();
      if (fade) fadeIn();
      else audio.volume = targetVolume;
      setUi(true);
      return true;
    } catch {
      setUi(false);
      return false;
    }
  }

  function pauseBgm() {
    cancelAnimationFrame(fadeFrame);
    audio.pause();
    setUi(false);
  }

  toggle.addEventListener("click", async () => {
    if (audio.paused) {
      userPaused = false;
      const started = await playBgm({ fade: true });
      if (!started) announce("배경음악을 재생할 수 없어요.");
    } else {
      userPaused = true;
      pauseBgm();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (!audio.paused) {
        pausedByVisibility = true;
        pauseBgm();
      }
    } else if (pausedByVisibility && !userPaused) {
      pausedByVisibility = false;
      playBgm({ fade: false });
    }
  });

  setUi(false);
  return {
    start: async () => {
      userPaused = false;
      return playBgm({ fade: true });
    },
    pause: () => {
      userPaused = true;
      pauseBgm();
    },
    markSilent: () => {
      userPaused = true;
      setUi(false);
    },
  };
}

/* Opening Wax Seal Cover (with optional KST unlock time) */
function setupInviteCover(bgmController) {
  const cover = byId("invite-cover");
  const coverCard = cover?.querySelector(".cover-card");
  const waxSeal = cover?.querySelector(".wax-seal");
  const openBtn = byId("open-invite");
  const silentBtn = byId("open-invite-silent");
  const countdownBox = byId("cover-countdown");
  const lockLabel = byId("cover-lock-label");
  const timerEl = byId("cover-timer");
  if (!cover || !openBtn) {
    bgmController.start();
    return;
  }

  document.body.classList.add("cover-locked");

  if (wedding.coverArt?.src) {
    const artWrap = byId("cover-art");
    const artImg = byId("cover-art-img");
    if (artWrap && artImg) {
      artImg.src = wedding.coverArt.src;
      artImg.alt = wedding.coverArt.alt || "";
      artWrap.hidden = false;
    }
  }

  const previewBypass = new URLSearchParams(window.location.search).get("preview") === "1";
  const unlockAt = !previewBypass && wedding.openAt ? new Date(wedding.openAt) : null;
  const unlockMs = unlockAt && !Number.isNaN(unlockAt.getTime()) ? unlockAt.getTime() : 0;
  let lockTimerId = 0;

  function formatRemaining(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  function isLocked() {
    return unlockMs > 0 && Date.now() < unlockMs;
  }

  function updateLockState() {
    if (!unlockMs) return;
    const remaining = unlockMs - Date.now();
    if (remaining > 0) {
      coverCard?.classList.add("is-locked");
      openBtn.setAttribute("aria-disabled", "true");
      openBtn.textContent = "오후 11시에 열립니다 🔒";
      silentBtn?.setAttribute("aria-disabled", "true");
      if (countdownBox) countdownBox.hidden = false;
      if (timerEl) timerEl.textContent = `${formatRemaining(remaining)} 남음`;
    } else {
      clearInterval(lockTimerId);
      const wasLocked = coverCard?.classList.contains("is-locked");
      coverCard?.classList.remove("is-locked");
      openBtn.removeAttribute("aria-disabled");
      openBtn.innerHTML = '초대장 열기 <span aria-hidden="true">✧</span>';
      silentBtn?.removeAttribute("aria-disabled");
      if (wasLocked && countdownBox && lockLabel && timerEl) {
        countdownBox.hidden = false;
        lockLabel.textContent = "기다리던 시간이 되었어요!";
        timerEl.textContent = "지금 초대장을 열 수 있어요 ✧";
        confetti.burst({
          x: window.innerWidth * 0.5,
          y: window.innerHeight * 0.42,
          count: 36,
          emojis: ["✧", "💍", "✨"],
          colors: ["#f4d5a0", "#fffbf4", "#d9c2ea"],
        });
      }
    }
  }

  function bounceLocked() {
    if (waxSeal) {
      waxSeal.classList.remove("is-shaking");
      void waxSeal.offsetWidth;
      waxSeal.classList.add("is-shaking");
    }
    const remaining = formatRemaining(unlockMs - Date.now());
    announce(`아직 열리지 않았어요! 한국 시간 오후 11시에 열립니다 (${remaining} 남음)`);
  }

  function closeCover({ withMusic }) {
    if (isLocked()) {
      bounceLocked();
      return;
    }
    clearInterval(lockTimerId);
    cover.classList.add("is-opened");
    document.body.classList.remove("cover-locked");
    setTimeout(() => { cover.hidden = true; }, 700);
    if (withMusic) {
      bgmController.start();
      confetti.burst({
        x: window.innerWidth * 0.5,
        y: window.innerHeight * 0.42,
        count: 40,
        emojis: ["✧", "💍", "✨"],
        colors: ["#f4d5a0", "#fffbf4", "#d9c2ea"],
      });
    } else {
      bgmController.markSilent();
    }
  }

  if (isLocked()) {
    updateLockState();
    lockTimerId = setInterval(updateLockState, 1000);
  }

  openBtn.addEventListener("click", () => closeCover({ withMusic: true }));
  silentBtn?.addEventListener("click", () => closeCover({ withMusic: false }));
}

/* Scroll Reveal */
function setupReveal() {
  const targets = document.querySelectorAll("[data-reveal]");
  if (!targets.length || prefersReducedMotion || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("reveal-ready");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
  targets.forEach((el) => observer.observe(el));
}

setupNightSky();
setupPartyAndCelebration();
const bgmController = setupBgm(wedding.bgm);
setupInviteCover(bgmController);
setupReveal();
