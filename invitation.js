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

showText("couple", couple);
if (couple) document.title = `${couple}의 결혼식`;
showText("invitation-message", wedding.invitation);
if (wedding.cover?.src) {
  const cover = byId("hero-image");
  cover.src = wedding.cover.src;
  cover.alt = wedding.cover.alt ?? "";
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

for (const photo of wedding.photos ?? []) {
  if (!photo.src) continue;
  const link = document.createElement("a");
  link.href = photo.src;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const img = document.createElement("img");
  img.src = photo.src;
  img.alt = photo.alt || "웨딩 사진 크게 보기";
  img.loading = "lazy";
  if (photo.width && photo.height) {
    img.width = photo.width;
    img.height = photo.height;
  }
  link.append(img);
  byId("photos").append(link);
}

if (byId("photos").childElementCount) {
  byId("gallery").hidden = false;
  byId("gallery-link").hidden = false;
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
