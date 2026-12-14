(function () {
  "use strict";

  var els = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (!els.length) return;

  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function revealAll() {
    for (var i = 0; i < els.length; i++) {
      els[i].classList.add("is-visible");
    }
  }

  if (prefersReducedMotion || !window.IntersectionObserver) {
    revealAll();
    return;
  }

  var remaining = new Set(els);

  function show(el) {
    if (!remaining.has(el)) return;
    el.classList.add("is-visible");
    remaining.delete(el);
    if (observer) observer.unobserve(el);
    if (remaining.size === 0) {
      window.removeEventListener("scroll", onScrollFallback);
      window.removeEventListener("hashchange", onHashChange);
    }
  }

  var observer = new IntersectionObserver(
    function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          show(entries[i].target);
        }
      }
    },
    {
      threshold: 0.1,
      rootMargin: "0px 0px -36px 0px",
    }
  );

  for (var i = 0; i < els.length; i++) {
    observer.observe(els[i]);
  }

  function revealVisibleOrPassed() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 24;

    remaining.forEach(function (el) {
      if (atBottom) {
        show(el);
        return;
      }
      var rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        show(el);
      }
    });
  }

  function onScrollFallback() {
    revealVisibleOrPassed();
  }

  function onHashChange() {
    window.requestAnimationFrame(revealVisibleOrPassed);
  }

  window.addEventListener("scroll", onScrollFallback, { passive: true });
  window.addEventListener("hashchange", onHashChange);

  window.requestAnimationFrame(function () {
    revealVisibleOrPassed();
  });
})();
