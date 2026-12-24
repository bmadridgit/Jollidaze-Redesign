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