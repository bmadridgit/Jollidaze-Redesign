// scroll scenes and reveals, one file for every page
// each scene does nothing if its section isn't on the page

// helpers
const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const part = (p, start, len) => clamp((p - start) / len, 0, 1);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// scroll progress of a pinned section
function progressOf(section, stage, lead) {
  const vh = stage.clientHeight;
  const leadPx = vh * lead;
  const rect = section.getBoundingClientRect();
  return clamp((leadPx - rect.top) / (rect.height - vh + leadPx), 0, 1);
}

// hooks a section up to scroll
function scene(id, setup, lead = 0.5) {
  const section = document.getElementById(id);
  if (!section || section.hidden) return;

  const stage = section.firstElementChild;
  const render = setup(section);

  if (reduceMotion) {
    render(1, stage);
    return;
  }

  const update = () => render(progressOf(section, stage, lead), stage);
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

// lanterns
function lanternScene(id, contentSelector) {
  scene(id, (section) => {
    const content = section.querySelector(contentSelector);
    const lanterns = [...section.querySelectorAll(".lift__lantern")].map((el) => {
      const cs = getComputedStyle(el);
      return {
        el,
        speed: parseFloat(cs.getPropertyValue("--speed")) || 1,
        rot: parseFloat(cs.getPropertyValue("--rot")) || 0,
      };
    });

    return (p, stage) => {
      const vh = stage.clientHeight;

      lanterns.forEach(({ el, speed, rot }) => {
        const y = vh * 0.9 - p * speed * vh * 1.75;
        el.style.transform = `translate(-50%, ${y}px) rotate(${p * rot}deg)`;
      });

      if (content) {
        const t = clamp((p - 0.35) / 0.3, 0, 1);
        content.style.opacity = t;
        content.style.transform = `translateY(${(1 - t) * 24}px)`;
      }
    };
  });
}

lanternScene("mission", ".mission__content");
lanternScene("lift", ".lift__text");

// holiday section
scene("holiday", (section) => {
  const lines = [...section.querySelectorAll(".holiday__line > span")];
  const link = section.querySelector(".holiday__link");
  const photos = [...section.querySelectorAll(".holiday__photo")].map((el) => ({
    el,
    fx: parseFloat(el.dataset.fx),
    fy: parseFloat(el.dataset.fy),
    rot: parseFloat(el.dataset.rot),
    start: parseFloat(el.dataset.start),
    drift: parseFloat(el.dataset.drift || 0),
  }));

  return (p, stage) => {
    const vw = window.innerWidth / 100;
    const vh = stage.clientHeight / 100;

    // headline
    lines.forEach((line, i) => {
      const t = easeOut(clamp((p - i * 0.06) / 0.2, 0, 1));
      line.style.transform = `translateY(${(1 - t) * 110}%)`;
    });

    // photos
    const t = easeOut(clamp((p - 0.2) / 0.35, 0, 1));
    photos.forEach(({ el }) => {
      el.style.opacity = t;
      el.style.transform = `translateY(${(1 - t) * 2 * vh}px)`;
    });

    // gallery link
    if (link) link.style.opacity = clamp((p - 0.35) / 0.3, 0, 1);
  };
}, 0.4);

// visit section
const visitPinned = window.matchMedia("(min-width: 992px) and (prefers-reduced-motion: no-preference)");

scene("visit-scene", (section) => {
  const photo = section.querySelector(".visit__photo");
  const title = section.querySelector(".visit__title");
  const intro = section.querySelector(".visit__intro");
  const rows = [...section.querySelectorAll(".visit__row")];
  const rule = section.querySelector(".visit__rule");

  const rise = (el, t) => {
    el.style.opacity = t;
    el.style.transform = `translateY(${(1 - t) * 18}px)`;
  };

  const reset = () => {
    photo.style.opacity = "";
    if (rule) rule.style.removeProperty("--line");
    [title, intro, ...rows].forEach((el) => {
      el.style.opacity = "";
      el.style.transform = "";
      el.style.removeProperty("--line");
    });
  };

  return (p) => {
    if (!visitPinned.matches) { reset(); return; }

    // hairline and photo
    if (rule) rule.style.setProperty("--line", part(p, 0, 0.12));
    photo.style.opacity = part(p, 0.05, 0.2);

    // details
    rise(title, part(p, 0.2, 0.15));
    rise(intro, part(p, 0.27, 0.15));
    rows.forEach((row, i) => {
      const t = part(p, 0.34 + i * 0.06, 0.15);
      rise(row, t);
      row.style.setProperty("--line", t);
    });
  };
});

// events lotus
const bloomPinned = window.matchMedia("(min-width: 992px) and (prefers-reduced-motion: no-preference)");

scene("bloom", (section) => {
  const lotus = section.querySelector(".bloom__lotus");
  const label = section.querySelector(".bloom__label");
  const items = [...section.querySelectorAll(".bloom__list li")];

  const reset = () => {
    lotus.style.removeProperty("--reveal");
    lotus.style.transform = "";
    label.style.opacity = "";
    label.style.transform = "";
    items.forEach((li) => { li.style.opacity = ""; li.style.transform = ""; });
  };

  return (p) => {
    if (!bloomPinned.matches) { reset(); return; }

    // lotus grows
    const grow = easeOut(clamp(p / 0.6, 0, 1));
    lotus.style.setProperty("--reveal", grow);
    lotus.style.transform = `scale(${0.85 + grow * 0.15})`;

    // label
    const l = clamp((p - 0.15) / 0.2, 0, 1);
    label.style.opacity = l;
    label.style.transform = `translateY(${(1 - l) * 16}px)`;

    // list items
    items.forEach((li, i) => {
      const t = clamp((p - 0.5 - i * 0.04) / 0.15, 0, 1);
      li.style.opacity = t;
      li.style.transform = `translateY(${(1 - t) * 16}px)`;
    });
  };
});

// adds is-in when an element scrolls into view
const revealTargets = document.querySelectorAll(".reveal, .wipe, .divider, .curtain, .rise, .rule, .unveil");

if (reduceMotion || !("IntersectionObserver" in window)) {
  revealTargets.forEach((el) => el.classList.add("is-in"));
} else {
  document.documentElement.classList.add("js-reveal");
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      revealer.unobserve(entry.target);
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });

  revealTargets.forEach((el) => revealer.observe(el));
}

// slow turn and sway for ornaments (data-spin, data-sway)
(() => {
  const spinners = [...document.querySelectorAll("[data-spin], [data-sway]")];
  if (!spinners.length || reduceMotion) return;

  let queued = false;
  const update = () => {
    queued = false;
    const vh = window.innerHeight;
    spinners.forEach((el) => {
      const r = el.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
      el.style.rotate = el.hasAttribute("data-sway")
        ? `${(0.5 - p) * 2 * (parseFloat(el.dataset.sway) || 3)}deg`
        : `${p * 90}deg`;
    });
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();

const nav = document.querySelector(".site-nav");
const menuBtn = document.querySelector(".menu-btn");
const sections = document.querySelectorAll("[data-nav]");

// nav color
function updateNav() {
  const top = sections.length ? sections[0].getBoundingClientRect().top : -window.scrollY;
  nav.classList.toggle("scrolled", top < -40);
  sections.forEach((section) => {
    const box = section.getBoundingClientRect();
    if (box.top <= 42 && box.bottom > 42) nav.dataset.theme = section.dataset.nav;
  });
  if (nav.classList.contains("open")) nav.dataset.theme = "light";
}

// open and close
function toggleMenu(open) {
  nav.classList.toggle("open", open);
  menuBtn.setAttribute("aria-expanded", open);
  updateNav();
}

menuBtn.addEventListener("click", () => {
  nav.classList.add("sliding");
  toggleMenu(!nav.classList.contains("open"));
});
window.addEventListener("keydown", (event) => event.key === "Escape" && toggleMenu(false));
window.addEventListener("resize", () => {
  nav.classList.remove("sliding");
  if (window.innerWidth > 900) toggleMenu(false);
  updateNav();
});
document.addEventListener("scroll", updateNav, { capture: true, passive: true });
updateNav();