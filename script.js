// Intro Splash
const introSplash = document.getElementById("introSplash");
const introSkip = document.getElementById("introSkip");

if (introSplash) {
  const finishIntro = () => {
    introSplash.classList.add("is-done");
    setTimeout(() => introSplash.remove(), 700);
  };

  const timer = setTimeout(finishIntro, 3200);
  introSkip?.addEventListener("click", () => {
    clearTimeout(timer);
    finishIntro();
  });
}

// Scroll reveal
const revealElements = document.querySelectorAll(".reveal");
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealElements.forEach((el) => observer.observe(el));
document.querySelectorAll(".tab-panel.is-active .reveal").forEach((el) => el.classList.add("is-visible"));

// Tabs switching
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

function activateTab(tabId, { scrollTop = false } = {}) {
  tabButtons.forEach((btn) => {
    const active = btn.getAttribute("data-tab") === tabId;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  tabPanels.forEach((panel) => {
    const active = panel.id === tabId;
    panel.classList.toggle("is-active", active);
    if (active) {
      panel.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
    }
  });

  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const tabId = btn.getAttribute("data-tab");
    if (tabId) activateTab(tabId, { scrollTop: true });
  });
});

const navbar = document.getElementById("navbar");

document.querySelectorAll("[data-tab-link]").forEach((link) => {
  link.addEventListener("click", (e) => {
    const tabId = link.getAttribute("data-tab-link");
    if (!tabId) return;
    const hash = link.getAttribute("href");
    const target = hash && hash.startsWith("#") && hash.length > 1 ? document.querySelector(hash) : null;
    const activePanel = document.getElementById(tabId);
    const isFirstSection = !target || hash === "#hero" || activePanel?.querySelector("section") === target;

    e.preventDefault();
    activateTab(tabId, { scrollTop: isFirstSection });

    if (!isFirstSection && target) {
      requestAnimationFrame(() => {
        const navOffset = (navbar?.offsetHeight || 76) + 16;
        const targetTop = Math.max(0, target.getBoundingClientRect().top + window.scrollY - navOffset);
        window.scrollTo({ top: targetTop, behavior: "smooth" });
      });
    }
  });
});

// FAQ accordion
document.querySelectorAll(".faq-question").forEach((btn) => {
  btn.addEventListener("click", () => {
    const item = btn.closest(".faq-item");
    const answer = item?.querySelector(".faq-answer");
    if (!item || !answer) return;

    const isOpen = item.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", String(isOpen));
    answer.style.maxHeight = isOpen ? `${answer.scrollHeight}px` : "0px";
  });
});

// Lightbox
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxClose = document.getElementById("lightboxClose");

if (lightbox && lightboxImg) {
  document.querySelectorAll(".gallery-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-src");
      if (!src) return;
      lightboxImg.src = src;
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
    });
  });

  const closeLightbox = () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.src = "";
  };

  lightboxClose?.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("is-open")) closeLightbox();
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
