const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Reveal choreography (GPU opacity + transform with tight stagger, clears delay after settle)
const revealObserver =
  typeof IntersectionObserver === "function"
    ? new IntersectionObserver(
        (entries) => {
          let batchIndex = 0;
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            revealElement(entry.target, batchIndex);
            batchIndex += 1;
            revealObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
      )
    : null;

function revealElement(el, staggerIndex = 0) {
  if (el.classList.contains("is-visible")) return;

  if (prefersReducedMotion.matches) {
    el.style.transitionDelay = "";
    el.classList.add("is-visible");
    return;
  }

  const delay = Math.min(staggerIndex, 5) * 45;
  el.style.transitionDelay = delay ? `${delay}ms` : "";
  el.classList.add("is-visible");

  // Clear entrance delay once settled so hover/press remain instantaneous
  window.setTimeout(() => {
    el.style.transitionDelay = "";
  }, delay + 420);
}

function revealPanelContent(panel) {
  if (!panel) return;
  const targets = Array.from(panel.querySelectorAll(".reveal"));
  if (!targets.length) return;

  if (prefersReducedMotion.matches || !revealObserver) {
    targets.forEach((el) => revealElement(el, 0));
    return;
  }

  const viewportH = window.innerHeight || document.documentElement.clientHeight;
  let immediateIndex = 0;

  targets.forEach((el) => {
    revealObserver.unobserve(el);
    el.classList.remove("is-visible");
    el.style.transitionDelay = "";
  });

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < viewportH * 0.96 && rect.bottom > 0) {
          revealElement(el, immediateIndex);
          immediateIndex += 1;
        } else {
          revealObserver.observe(el);
        }
      });
    });
  });
}

// Hero background video: pause when prefers-reduced-motion is active
const heroVideo = document.querySelector(".hero__video");
if (heroVideo) {
  const syncHeroVideoMotion = (reduced) => {
    if (reduced) {
      heroVideo.pause();
    } else if (heroVideo.paused) {
      heroVideo.play().catch(() => {});
    }
  };
  syncHeroVideoMotion(prefersReducedMotion.matches);
  prefersReducedMotion.addEventListener("change", (e) => {
    syncHeroVideoMotion(e.matches);
  });
}

// Date-driven event calendar (Hero badge + Wydarzenia status badges)
function syncEventCalendar() {
  const now = new Date();
  const todayIso = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  const formatPlDate = (iso) => {
    const [y, m, d] = iso.split("-");
    return `${d}.${m}.${y}`;
  };

  const eventElements = Array.from(document.querySelectorAll("[data-event-date]"))
    .filter((el) => /^\d{4}-\d{2}-\d{2}$/.test(el.getAttribute("data-event-date") || ""))
    .sort((a, b) => a.getAttribute("data-event-date").localeCompare(b.getAttribute("data-event-date")));

  const upcoming = [];

  eventElements.forEach((el) => {
    const iso = el.getAttribute("data-event-date");
    const formatted = formatPlDate(iso);
    const title =
      el.getAttribute("data-event-title") ||
      el.querySelector(".event-banner__title")?.textContent?.trim() ||
      "Wydarzenie";
    const badge = el.querySelector("[data-event-badge]");
    const badgeIcon = el.querySelector("[data-event-badge-icon]");
    const badgeText = el.querySelector("[data-event-badge-text]");

    if (iso < todayIso) {
      el.classList.add("is-past");
      if (badge) {
        badge.classList.remove("badge--ice");
        badge.classList.add("badge--archive");
      }
      if (badgeIcon) badgeIcon.textContent = "📅";
      if (badgeText) badgeText.textContent = `Odbyło się ${formatted} • archiwalne`;
    } else if (iso === todayIso) {
      el.classList.remove("is-past");
      if (badge) {
        badge.classList.add("badge--ice");
        badge.classList.remove("badge--archive");
      }
      if (badgeIcon) badgeIcon.textContent = "❄️";
      if (badgeText) badgeText.textContent = `Wydarzenie dzisiaj • ${formatted}`;
      upcoming.push({ iso, formatted, title, isToday: true });
    } else {
      el.classList.remove("is-past");
      if (badge) {
        badge.classList.add("badge--ice");
        badge.classList.remove("badge--archive");
      }
      if (badgeIcon) badgeIcon.textContent = "❄️";
      if (badgeText) badgeText.textContent = `Nadchodzące wydarzenie • ${formatted}`;
      upcoming.push({ iso, formatted, title, isToday: false });
    }
  });

  const heroBadge = document.getElementById("heroEventBadge");
  const heroBadgeText = document.getElementById("heroEventBadgeText");
  if (heroBadge && heroBadgeText) {
    const nextEvent = upcoming[0];
    if (nextEvent) {
      heroBadge.classList.add("badge--live");
      heroBadge.classList.remove("badge--club");
      heroBadgeText.textContent = nextEvent.isToday
        ? `Dziś ${nextEvent.formatted} • ${nextEvent.title} w Ostrołęce`
        : `${nextEvent.formatted} • ${nextEvent.title} w Ostrołęce`;
    } else {
      heroBadge.classList.remove("badge--live");
      heroBadge.classList.add("badge--club");
      heroBadgeText.textContent = "Zumba w Ostrołęce • Pon, Śr, Pt 20:00";
    }
  }
}

syncEventCalendar();

// Tabs switching + URL hash history
const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
const tabPanels = Array.from(document.querySelectorAll(".tab-panel"));
const navbar = document.getElementById("navbar");

const TAB_TO_HASH = {
  "tab-o-nas": "#hero",
  "tab-zajecia": "#zajecia",
  "tab-galeria": "#galeria",
  "tab-choreografie": "#choreografie",
  "tab-wydarzenia": "#wydarzenia",
  "tab-kontakt": "#kontakt",
};

const HASH_TO_TAB = {
  "#hero": "tab-o-nas",
  "#o-nas": "tab-o-nas",
  "#zarzad": "tab-o-nas",
  "#zajecia": "tab-zajecia",
  "#grafik": "tab-zajecia",
  "#oferta": "tab-zajecia",
  "#dolacz": "tab-zajecia",
  "#galeria": "tab-galeria",
  "#choreografie": "tab-choreografie",
  "#wideo": "tab-choreografie",
  "#wydarzenia": "tab-wydarzenia",
  "#wydarzenie": "tab-wydarzenia",
  "#kontakt": "tab-kontakt",
  "#faq": "tab-kontakt",
};

function scrollBehavior() {
  return prefersReducedMotion.matches ? "auto" : "smooth";
}

function activateTab(tabId, { scrollTop = false, updateHash = true, animateReveal = true } = {}) {
  const targetPanel = document.getElementById(tabId);
  if (!targetPanel) return;

  tabButtons.forEach((btn) => {
    const active = btn.getAttribute("data-tab") === tabId;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
    btn.setAttribute("tabindex", active ? "0" : "-1");
  });

  tabPanels.forEach((panel) => {
    const active = panel.id === tabId;
    panel.classList.toggle("is-active", active);
    panel.hidden = !active;
  });

  if (animateReveal) {
    revealPanelContent(targetPanel);
  }

  if (updateHash && TAB_TO_HASH[tabId] && window.location.hash !== TAB_TO_HASH[tabId]) {
    history.pushState(null, "", window.location.pathname + window.location.search + TAB_TO_HASH[tabId]);
  }

  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  }
}

tabButtons.forEach((btn, index) => {
  btn.addEventListener("click", () => {
    const tabId = btn.getAttribute("data-tab");
    if (tabId) activateTab(tabId, { scrollTop: true });
  });

  btn.addEventListener("keydown", (e) => {
    let nextIndex = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % tabButtons.length;
    else if (e.key === "ArrowLeft") nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = tabButtons.length - 1;

    if (nextIndex === null) return;
    e.preventDefault();
    const targetBtn = tabButtons[nextIndex];
    const tabId = targetBtn.getAttribute("data-tab");
    targetBtn.focus();
    if (tabId) activateTab(tabId, { scrollTop: true });
  });
});

function scrollToTarget(target) {
  requestAnimationFrame(() => {
    const navOffset = (navbar?.offsetHeight || 76) + 16;
    const targetTop = Math.max(0, target.getBoundingClientRect().top + window.scrollY - navOffset);
    window.scrollTo({ top: targetTop, behavior: scrollBehavior() });
  });
}

document.querySelectorAll("[data-tab-link]").forEach((link) => {
  link.addEventListener("click", (e) => {
    const tabId = link.getAttribute("data-tab-link");
    if (!tabId) return;
    const hash = link.getAttribute("href");
    const target = hash && hash.startsWith("#") && hash.length > 1 ? document.querySelector(hash) : null;
    const activePanel = document.getElementById(tabId);
    const isFirstSection = !target || hash === "#hero" || activePanel?.querySelector("section") === target;

    e.preventDefault();
    activateTab(tabId, { scrollTop: isFirstSection, updateHash: false });
    if (hash && window.location.hash !== hash) {
      history.pushState(null, "", window.location.pathname + window.location.search + hash);
    }

    if (!isFirstSection && target) {
      scrollToTarget(target);
    }
  });
});

function syncTabFromHash(isInitial = false) {
  const hash = window.location.hash;

  if (!hash) {
    activateTab("tab-o-nas", {
      scrollTop: false,
      updateHash: false,
      animateReveal: true,
    });
    return;
  }

  const tabId = HASH_TO_TAB[hash];
  if (!tabId) {
    if (isInitial) {
      revealPanelContent(document.querySelector(".tab-panel.is-active"));
    }
    return;
  }

  activateTab(tabId, {
    scrollTop: false,
    updateHash: false,
    animateReveal: true,
  });

  const target = document.querySelector(hash);
  if (target && hash !== "#hero") {
    scrollToTarget(target);
  }
}

window.addEventListener("hashchange", () => syncTabFromHash(false));
window.addEventListener("popstate", () => syncTabFromHash(false));
syncTabFromHash(true);

// FAQ accordion
document.querySelectorAll(".faq-question").forEach((btn) => {
  btn.addEventListener("click", () => {
    const item = btn.closest(".faq-item");
    if (!item) return;
    const isOpen = item.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", String(isOpen));
  });
});

// Lightbox (<dialog>)
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxClose = document.getElementById("lightboxClose");
let lastLightboxTrigger = null;

if (lightbox && lightboxImg && typeof lightbox.showModal === "function") {
  document.querySelectorAll(".gallery-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-src");
      if (!src) return;
      const img = btn.querySelector("img");
      lastLightboxTrigger = btn;
      lightboxImg.src = src;
      lightboxImg.alt = img?.alt || "Podgląd zdjęcia";
      lightbox.showModal();
    });
  });

  const closeLightbox = () => {
    if (lightbox.open) lightbox.close();
  };

  lightboxClose?.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  lightbox.addEventListener("close", () => {
    lightboxImg.removeAttribute("src");
    lastLightboxTrigger?.focus();
    lastLightboxTrigger = null;
  });
}

// Visitor Tracker (Google Sheets)
const TRACKER_URL =
  "https://script.google.com/macros/s/AKfycbwOjYtByn3vvG-7zoAaxTZkPhBwlrvyLvJI6TdgDgDJJ542OxWajviZILIfUIgz1AZwhQ/exec";
const EXCLUDED_IPS = [];

(async function trackVisit() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("ignore") === "1") {
    localStorage.setItem("elbaile_ignore_tracker", "1");
    return;
  }
  if (params.get("ignore") === "0") {
    localStorage.removeItem("elbaile_ignore_tracker");
  }
  if (localStorage.getItem("elbaile_ignore_tracker") === "1") return;

  try {
    let ip = "unknown";
    let loc = "unknown";

    try {
      const geoRes = await fetch("https://ipapi.co/json/");
      if (geoRes.ok) {
        const geo = await geoRes.json();
        ip = geo.ip || ip;
        loc = [geo.city, geo.country_name].filter(Boolean).join(", ") || loc;
      }
    } catch {
      // Fallback below
    }

    if (ip === "unknown") {
      try {
        const ipRes = await fetch("https://api.ipify.org?format=json");
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          ip = ipData.ip || ip;
        }
      } catch {
        // Ignore IP lookup failure
      }
    }

    if (EXCLUDED_IPS.includes(ip)) return;

    await fetch(TRACKER_URL, {
      method: "POST",
      mode: "no-cors",
      body: JSON.stringify({
        ip,
        loc,
        ua: navigator.userAgent,
      }),
    });
  } catch {
    // Fail silently so tracking never affects page UX
  }
})();

// Scroll-to-top button
const scrollTopBtn = document.getElementById("scrollTopBtn");
if (scrollTopBtn) {
  const syncScrollTopVisibility = () => {
    scrollTopBtn.classList.toggle("is-visible", window.scrollY > 360);
  };
  syncScrollTopVisibility();
  window.addEventListener("scroll", syncScrollTopVisibility, { passive: true });
  scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });
}

// Demo contact form
const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");

if (contactForm && formStatus) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("name")?.value.trim() || "Gościu";
    formStatus.textContent = `Dzięki, ${name}! To wersja pokazowa — w pełnej wersji wiadomość trafiłaby do El Baile Dance Academy.`;
    contactForm.reset();
  });
}
