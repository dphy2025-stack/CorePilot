const navToggle = document.querySelector(".nav-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = document.querySelectorAll(".site-nav a");
const toast = document.querySelector(".toast");
const trackedDownloadLinks = document.querySelectorAll("[data-track-download]");
const downloadCount = document.querySelector("[data-download-count]");
let toastTimer;
let db;

const firebaseConfig = {
  apiKey: "AIzaSyAfZxkA95CrbDyxr6MBUUa7Q4p2AVSm0Ro",
  authDomain: "react-agora-app.firebaseapp.com",
  projectId: "react-agora-app",
  storageBucket: "react-agora-app.firebasestorage.app",
  messagingSenderId: "49930046765",
  appId: "1:49930046765:web:07cc02c5fd0774b51917a4"
};

if (navToggle && siteNav) {
  navToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    siteNav?.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
  });
});

function initFirebase() {
  if (!window.firebase || !firebase.apps || !firebase.firestore) {
    console.error("Firebase SDK is not loaded. Check internet connection or Firebase script tags.");
    return false;
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }

    db = firebase.firestore();
    return true;
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    return false;
  }
}

function formatCount(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "--";
  return new Intl.NumberFormat("en-US").format(number);
}

function counterRef() {
  return db.collection("siteStats").doc("downloads");
}

async function loadDownloadCount() {
  if (!downloadCount || !initFirebase()) return;

  try {
    const snapshot = await counterRef().get();
    downloadCount.textContent = formatCount(snapshot.exists ? snapshot.data().count : 0);
  } catch (error) {
    console.error("Could not read download counter from Firestore:", error);
    downloadCount.textContent = "--";
  }
}

async function registerDownloadClick() {
  if (!initFirebase()) return false;

  try {
    const nextCount = await db.runTransaction(async (transaction) => {
      const ref = counterRef();
      const snapshot = await transaction.get(ref);
      const currentCount = snapshot.exists && Number.isFinite(Number(snapshot.data().count))
        ? Number(snapshot.data().count)
        : 0;
      const updatedCount = currentCount + 1;

      transaction.set(ref, {
        count: updatedCount,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      return updatedCount;
    });

    if (downloadCount) {
      downloadCount.textContent = formatCount(nextCount);
    }

    return true;
  } catch (error) {
    console.error("Could not write download counter to Firestore:", error);
    return false;
  }
}

trackedDownloadLinks.forEach((link) => {
  link.addEventListener("click", async (event) => {
    event.preventDefault();
    const targetUrl = link.href;
    const shouldOpenNewTab = link.classList.contains("telegram-link");

    await Promise.race([
      registerDownloadClick(),
      new Promise((resolve) => setTimeout(resolve, 1200))
    ]);

    if (shouldOpenNewTab) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }

    window.location.href = targetUrl;
  });
});

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }

  const original = button.textContent;
  button.textContent = "Copied";
  toast?.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    button.textContent = original;
    toast?.classList.remove("show");
  }, 1500);
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", () => copyText(button.dataset.copy, button));
});

document.querySelectorAll(".telegram-link").forEach((link) => {
  link.setAttribute("target", "_blank");
  link.setAttribute("rel", "noopener noreferrer");
});

loadDownloadCount();

function initHomeMotion() {
  const homePage = document.querySelector(".home-page");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!homePage || reduceMotion.matches || !("IntersectionObserver" in window)) return;

  const revealTargets = document.querySelectorAll([
    ".proof-row",
    ".split-heading",
    ".workflow-card",
    ".product-intro",
    ".bento-card",
    ".thesis-copy",
    ".thesis-points",
    ".demo-copy",
    ".video-frame-link",
    ".download-section > div",
    ".support-heading",
    ".support-impact",
    ".donation-grid-v2 .donation-card",
    ".closing-section"
  ].join(","));

  document.documentElement.classList.add("has-motion");

  revealTargets.forEach((target, index) => {
    target.classList.add("scroll-reveal");
    target.style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 70}ms`);
  });

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6%" });

  revealTargets.forEach((target) => observer.observe(target));

  const header = document.querySelector(".home-page .site-header");
  if (header) {
    let headerFrame;
    const updateHeader = () => {
      headerFrame = undefined;
      const shouldCondense = window.scrollY > 20;
      if (header.classList.contains("is-scrolled") !== shouldCondense) {
        header.classList.toggle("is-scrolled", shouldCondense);
      }
    };
    updateHeader();
    window.addEventListener("scroll", () => {
      if (!headerFrame) headerFrame = window.requestAnimationFrame(updateHeader);
    }, { passive: true });
  }
}

initHomeMotion();

function initLiquidGlassMotion() {
  const glassPanels = document.querySelectorAll(".home-page .liquid-glass");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!glassPanels.length || reduceMotion.matches) return;

  glassPanels.forEach((panel) => {
    if (panel.classList.contains("site-header")) return;

    let frame;
    let lightX = 50;
    let lightY = 35;
    let shiftX = 0;
    let shiftY = 0;

    const paintLight = () => {
      panel.style.setProperty("--glass-x", `${lightX}%`);
      panel.style.setProperty("--glass-y", `${lightY}%`);
      panel.style.setProperty("--glass-shift-x", `${shiftX}px`);
      panel.style.setProperty("--glass-shift-y", `${shiftY}px`);
      frame = undefined;
    };

    panel.addEventListener("pointermove", (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;

      const rect = panel.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      lightX = Math.round(x * 1000) / 10;
      lightY = Math.round(y * 1000) / 10;
      shiftX = Math.round((x - 0.5) * 18);
      shiftY = Math.round((y - 0.5) * 14);

      if (!frame) frame = window.requestAnimationFrame(paintLight);
    });

    panel.addEventListener("pointerenter", (event) => {
      if (!event.pointerType || event.pointerType === "mouse") panel.classList.add("is-glass-active");
    });
    panel.addEventListener("pointerleave", () => {
      panel.classList.remove("is-glass-active");
      lightX = 50;
      lightY = 35;
      shiftX = 0;
      shiftY = 0;
      if (!frame) frame = window.requestAnimationFrame(paintLight);
    });
  });
}

initLiquidGlassMotion();
