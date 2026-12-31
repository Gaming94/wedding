const wedding = window.WEDDING ?? {};
const ceremony = wedding.ceremony ?? {};
const byId = (id) => document.getElementById(id);
const couple = (wedding.names ?? []).filter(Boolean).join(" · ");

let statusTimer;
function announce(message) {
  clearTimeout(statusTimer);
  byId("status").textContent = message;
  statusTimer = setTimeout(() => { byId("status").textContent = ""; }, 3500);
}

function showText(id, value) {
  if (!value) return;
  const element = byId(id);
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

showText("first-name", wedding.names?.[0]);
showText("second-name", wedding.names?.[1]);
if (couple) document.title = `${couple}의 결혼식`;
showText("invitation-message", wedding.invitation);
if (wedding.cover?.src) {
  const cover = byId("hero-image");
  if (cover.getAttribute("src") !== wedding.cover.src) cover.src = wedding.cover.src;
  cover.alt = wedding.cover.alt ?? "";
  if (wedding.cover.width && wedding.cover.height) {
    cover.width = wedding.cover.width;
    cover.height = wedding.cover.height;
  }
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

showText("date-text", dateLabel);
showText("time-text", timeLabel);
showText("hero-schedule", [[dateLabel, timeLabel].filter(Boolean).join(" "), ceremony.name].filter(Boolean).join(" · "));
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

const lightbox = byId("lightbox");
let activePhotos = [];
let activeIndex = 0;

function displayPhoto(index) {
  activeIndex = (index + activePhotos.length) % activePhotos.length;
  const photo = activePhotos[activeIndex];
  const image = byId("viewer-image");
  image.src = photo.src;
  image.alt = photo.alt;
  byId("view-original").href = photo.src;
  byId("photo-count").textContent = `${activeIndex + 1} / ${activePhotos.length}`;
  byId("viewer-nav").hidden = activePhotos.length < 2;
}

function renderPhotos(container, photos) {
  const links = photos.map((photo, index) => {
    const link = document.createElement("a");
    link.className = "photo-link";
    link.href = photo.src;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const image = document.createElement("img");
    image.src = photo.src;
    image.alt = photo.alt;
    image.loading = "lazy";
    image.decoding = "async";
    if (photo.width && photo.height) {
      image.width = photo.width;
      image.height = photo.height;
    }
    link.append(image);
    link.addEventListener("click", (event) => {
      if (!lightbox.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activePhotos = photos;
      displayPhoto(index);
      lightbox.showModal();
      byId("close-photo").focus();
    });
    return link;
  });
  container.replaceChildren(...links);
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

if (wedding.firstMeet) renderPhotos(byId("first-photo"), [wedding.firstMeet]);
if (wedding.firstChat) renderPhotos(byId("first-chat"), [wedding.firstChat]);
if (wedding.photos?.length) {
  renderPhotos(byId("party-photos"), wedding.photos);
  byId("party").hidden = false;
}
if (wedding.keepsake) {
  renderPhotos(byId("keepsake-image"), [wedding.keepsake]);
  byId("keepsake").hidden = false;
}

const albums = (wedding.albums ?? []).filter((album) => album.files.length);
if (albums.length) {
  const albumGrid = byId("album-photos");
  const filters = albums.map((album, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "album-filter";
    button.textContent = album.name;
    button.setAttribute("aria-controls", "album-photos");
    button.addEventListener("click", () => selectAlbum(index));
    return button;
  });
  function selectAlbum(index) {
    const { name, files } = albums[index];
    filters.forEach((filter, filterIndex) => filter.setAttribute("aria-pressed", String(index === filterIndex)));
    albumGrid.setAttribute("aria-label", `${name} 사진`);
    renderPhotos(albumGrid, files.map((file, photoIndex) => ({
      src: `./assets/${encodeURIComponent(file)}`,
      alt: `${name} 사진 ${photoIndex + 1}`,
    })));
  }
  byId("album-filters").append(...filters);
  selectAlbum(0);
  byId("albums").hidden = false;
}

if (wedding.video) {
  const section = byId("video-section");
  const video = byId("memory-video");
  section.addEventListener("toggle", () => {
    if (section.open && !video.hasAttribute("src")) video.src = wedding.video;
    if (!section.open) video.pause();
  });
  section.hidden = false;
}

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
