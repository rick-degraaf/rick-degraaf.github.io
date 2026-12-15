(function () {
  const nav = document.getElementById("pillNav");
  const indicator = document.getElementById("navIndicator");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = navLinks.map(function (link) {
    return document.getElementById(link.hash.slice(1));
  });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let scrollLock = false;
  let scrollLockTimer = null;
  let scrollAnimationFrame = null;
  let ticking = false;

  function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function drawIndicator(from, to = from, progress = 0) {
    // The leading edge moves sooner so the pill stretches over the gap.
    const leading = ease(progress / 0.7);
    const trailing = ease((progress - 0.3) / 0.7);
    const left = from.offsetLeft + (to.offsetLeft - from.offsetLeft) * trailing;
    const fromRight = from.offsetLeft + from.offsetWidth;
    const toRight = to.offsetLeft + to.offsetWidth;
    const right = fromRight + (toRight - fromRight) * leading;
    const pop = 1 + 0.1 * Math.sin(Math.PI * progress) ** 4;

    indicator.style.width = (right - left) + "px";
    indicator.style.transform = "translateX(" + left + "px) scaleY(" + pop + ")";
  }

  function setActive(activeLink) {
    if (activeLink.getAttribute("aria-current") === "location") return;

    navLinks.forEach(function (link) {
      const isActive = link === activeLink;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({
        left: activeLink.offsetLeft - (nav.clientWidth - activeLink.offsetWidth) / 2,
        behavior: reducedMotion.matches ? "instant" : "smooth"
      });
    }
  }

  function syncOnScroll() {
    if (scrollLock || sections.length === 0) return;

    indicator.classList.remove("is-click-transition");
    const triggerLine = window.innerHeight * 0.35;
    const halfRange = Math.max(80, Math.min(170, window.innerHeight * 0.19));
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    let activeIndex = 0;
    let transitionIndex = 0;
    let progress = 0;

    for (let i = 1; i < sections.length; i++) {
      const top = sections[i].getBoundingClientRect().top;
      // Finish the final transition even if Contact is too short to reach the trigger line.
      const distance = i === sections.length - 1
        ? Math.max(triggerLine - top, halfRange - (maxScroll - window.scrollY))
        : triggerLine - top;
      if (distance >= 0) activeIndex = i;
      if (Math.abs(distance) < halfRange) {
        transitionIndex = i;
        progress = (distance + halfRange) / (2 * halfRange);
      }
      if (distance < 0) break;
    }

    setActive(navLinks[activeIndex]);
    if (transitionIndex && !reducedMotion.matches) {
      drawIndicator(navLinks[transitionIndex - 1], navLinks[transitionIndex], progress);
    } else {
      drawIndicator(navLinks[activeIndex]);
    }
  }

  navLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();

      const targetId = link.getAttribute("href").slice(1);
      const targetSection = document.getElementById(targetId);
      if (!targetSection) return;

      clearTimeout(scrollLockTimer);
      cancelAnimationFrame(scrollAnimationFrame);

      setActive(link);
      indicator.classList.add("is-click-transition");
      drawIndicator(link);
      scrollLock = true;
      history.replaceState(null, "", "#" + targetId);

      targetSection.scrollIntoView({
        behavior: reducedMotion.matches ? "instant" : "smooth",
        block: "start"
      });

      let lastScrollY = window.scrollY;
      let stableFrames = 0;

      function waitForScrollToSettle() {
        const y = window.scrollY;
        stableFrames = Math.abs(y - lastScrollY) < 1 ? stableFrames + 1 : 0;
        lastScrollY = y;

        if (stableFrames >= 8) {
          clearTimeout(scrollLockTimer);
          scrollLock = false;
          syncOnScroll();
          return;
        }
        scrollAnimationFrame = requestAnimationFrame(waitForScrollToSettle);
      }

      scrollAnimationFrame = requestAnimationFrame(waitForScrollToSettle);

      scrollLockTimer = setTimeout(function () {
        cancelAnimationFrame(scrollAnimationFrame);
        scrollLock = false;
        syncOnScroll();
      }, 2500);
    });
  });

  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      syncOnScroll();
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener("resize", syncOnScroll);
  reducedMotion.addEventListener("change", syncOnScroll);

  function initializeNavigation() {
    const hash = window.location.hash;
    const initialLink = navLinks.find(function (l) {
      return l.getAttribute("href") === hash;
    });
    const activeLink = initialLink || navLinks[0];
    setActive(activeLink);
    drawIndicator(activeLink);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeNavigation, { once: true });
  } else {
    initializeNavigation();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncOnScroll);
  }
})();
