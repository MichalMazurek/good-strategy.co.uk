(function () {
  "use strict";

  var motionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  var prefersReducedMotion = !!(motionQuery && motionQuery.matches);

  /* ------------------------------------------------------------------ */
  /* 1. Progressive Scroll Reveal                                        */
  /* ------------------------------------------------------------------ */
  var revealEls = Array.prototype.slice.call(
    document.querySelectorAll(".reveal")
  );
  var remainingReveals = new Set(revealEls);
  var revealObserver = null;

  function showReveal(el) {
    if (!remainingReveals.has(el)) return;
    el.classList.add("is-visible");
    remainingReveals.delete(el);
    if (revealObserver) revealObserver.unobserve(el);
    if (remainingReveals.size === 0) {
      window.removeEventListener("scroll", onRevealScrollFallback);
      window.removeEventListener("hashchange", onRevealHashChange);
    }
  }

  function revealAll() {
    for (var i = 0; i < revealEls.length; i++) {
      showReveal(revealEls[i]);
    }
  }

  function revealVisibleOrPassed() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 24;

    remainingReveals.forEach(function (el) {
      if (atBottom) {
        showReveal(el);
        return;
      }
      var rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        showReveal(el);
      }
    });
  }

  function onRevealScrollFallback() {
    revealVisibleOrPassed();
  }

  function onRevealHashChange() {
    window.requestAnimationFrame(revealVisibleOrPassed);
  }

  if (revealEls.length) {
    if (prefersReducedMotion || !window.IntersectionObserver) {
      revealAll();
    } else {
      revealObserver = new IntersectionObserver(
        function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              showReveal(entries[i].target);
            }
          }
        },
        {
          threshold: 0.08,
          rootMargin: "0px 0px -32px 0px",
        }
      );

      for (var r = 0; r < revealEls.length; r++) {
        revealObserver.observe(revealEls[r]);
      }

      window.addEventListener("scroll", onRevealScrollFallback, {
        passive: true,
      });
      window.addEventListener("hashchange", onRevealHashChange);
      window.requestAnimationFrame(revealVisibleOrPassed);
    }
  }

  /* ------------------------------------------------------------------ */
  /* 2. Header Scroll-Progress Datum Bar                                 */
  /* ------------------------------------------------------------------ */
  var progressBar = document.querySelector(".scroll-progress-bar");
  var progressRaf = 0;

  function updateScrollProgress() {
    progressRaf = 0;
    if (!progressBar) return;
    if (prefersReducedMotion) {
      progressBar.style.setProperty("--scroll-progress", "0");
      return;
    }
    var scrollable =
      document.documentElement.scrollHeight - window.innerHeight;
    var ratio = scrollable > 0 ? Math.min(Math.max(window.scrollY / scrollable, 0), 1) : 0;
    progressBar.style.setProperty("--scroll-progress", ratio.toFixed(4));
  }

  function scheduleScrollProgress() {
    if (!progressRaf && progressBar && !prefersReducedMotion) {
      progressRaf = window.requestAnimationFrame(updateScrollProgress);
    }
  }

  if (progressBar) {
    window.addEventListener("scroll", scheduleScrollProgress, {
      passive: true,
    });
    window.addEventListener("resize", scheduleScrollProgress, {
      passive: true,
    });
    updateScrollProgress();
  }

  /* ------------------------------------------------------------------ */
  /* 3. Expanding 3-Panel Services Showcase                              */
  /* ------------------------------------------------------------------ */
  var servicePanelsContainer = document.getElementById("service-panels");
  var panels = Array.prototype.slice.call(
    document.querySelectorAll("[data-service-panel]")
  );
  var panelTriggers = Array.prototype.slice.call(
    document.querySelectorAll("[data-service-trigger]")
  );

  function setActiveServicePanel(index) {
    if (!panels.length) return;
    var target = ((index % panels.length) + panels.length) % panels.length;

    if (servicePanelsContainer) {
      servicePanelsContainer.setAttribute("data-active-index", String(target));
    }

    for (var i = 0; i < panels.length; i++) {
      var panel = panels[i];
      var trigger = panel.querySelector("[data-service-trigger]");
      var body = panel.querySelector(".service-panel-body");
      var isExpanded = i === target;

      panel.setAttribute("data-expanded", isExpanded ? "true" : "false");
      if (trigger) {
        trigger.setAttribute("aria-expanded", isExpanded ? "true" : "false");
      }
      if (body) {
        body.setAttribute("aria-hidden", isExpanded ? "false" : "true");
        var focusables = body.querySelectorAll("a, button");
        for (var f = 0; f < focusables.length; f++) {
          if (isExpanded) {
            focusables[f].removeAttribute("tabindex");
          } else {
            focusables[f].setAttribute("tabindex", "-1");
          }
        }
      }
    }
  }

  if (panels.length && panelTriggers.length) {
    panels.forEach(function (panel, idx) {
      panel.addEventListener("click", function (ev) {
        if (ev.target.closest("a, button")) return;
        if (panel.getAttribute("data-expanded") !== "true") {
          setActiveServicePanel(idx);
        }
      });
    });

    panelTriggers.forEach(function (trigger, idx) {
      trigger.addEventListener("click", function () {
        setActiveServicePanel(idx);
      });

      trigger.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
          ev.preventDefault();
          var next = (idx + 1) % panelTriggers.length;
          setActiveServicePanel(next);
          panelTriggers[next].focus();
        } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
          ev.preventDefault();
          var prev = (idx - 1 + panelTriggers.length) % panelTriggers.length;
          setActiveServicePanel(prev);
          panelTriggers[prev].focus();
        } else if (ev.key === "Home") {
          ev.preventDefault();
          setActiveServicePanel(0);
          panelTriggers[0].focus();
        } else if (ev.key === "End") {
          ev.preventDefault();
          var last = panelTriggers.length - 1;
          setActiveServicePanel(last);
          panelTriggers[last].focus();
        }
      });
    });

    setActiveServicePanel(0);
  }

  /* ------------------------------------------------------------------ */
  /* 4. Connected Approach Rail Trace                                    */
  /* ------------------------------------------------------------------ */
  var approachSteps = Array.prototype.slice.call(
    document.querySelectorAll("[data-approach-step]")
  );
  var approachTriggers = Array.prototype.slice.call(
    document.querySelectorAll("[data-approach-trigger]")
  );
  var approachRailLine = document.getElementById("approach-rail-active");
  var approachNodes = Array.prototype.slice.call(
    document.querySelectorAll("[data-approach-node]")
  );

  function setActiveApproachStep(index) {
    if (!approachSteps.length) return;
    var target = Math.max(0, Math.min(index, approachSteps.length - 1));

    for (var i = 0; i < approachSteps.length; i++) {
      var active = i === target;
      approachSteps[i].setAttribute("data-active", active ? "true" : "false");
      if (approachTriggers[i]) {
        approachTriggers[i].setAttribute("aria-pressed", active ? "true" : "false");
      }
      if (approachNodes[i]) {
        var reached = i <= target;
        approachNodes[i].setAttribute(
          "fill",
          active ? "#6CB8D6" : reached ? "#064F6E" : "#0F1E29"
        );
        approachNodes[i].setAttribute(
          "stroke",
          reached ? "#6CB8D6" : "#223645"
        );
      }
    }

    if (approachRailLine) {
      // Rail path length = 100 units (normalized via pathLength="100")
      var offsets = [84, 48, 0];
      approachRailLine.style.strokeDashoffset = String(offsets[target] || 0);
    }
  }

  if (approachSteps.length && approachTriggers.length) {
    approachTriggers.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        setActiveApproachStep(idx);
      });
      btn.addEventListener("focus", function () {
        setActiveApproachStep(idx);
      });
      btn.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowDown" || ev.key === "ArrowRight") {
          ev.preventDefault();
          var next = (idx + 1) % approachTriggers.length;
          setActiveApproachStep(next);
          approachTriggers[next].focus();
        } else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") {
          ev.preventDefault();
          var prev =
            (idx - 1 + approachTriggers.length) % approachTriggers.length;
          setActiveApproachStep(prev);
          approachTriggers[prev].focus();
        }
      });
    });

    setActiveApproachStep(0);
  }

  /* ------------------------------------------------------------------ */
  /* 5. Contact Copy-Email Micro-Interaction                             */
  /* ------------------------------------------------------------------ */
  var copyBtn = document.getElementById("copy-email-btn");
  var copyStatus = document.getElementById("copy-email-status");
  var copyTimer = 0;
  var EMAIL_ADDR = "michal@good-strategy.co.uk";

  function showCopiedFeedback() {
    if (!copyBtn) return;
    copyBtn.textContent = "Email copied";
    copyBtn.setAttribute("data-copied", "true");
    if (copyStatus) {
      copyStatus.textContent = "Copied " + EMAIL_ADDR + " to clipboard.";
    }
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(function () {
      copyBtn.textContent = "Copy email";
      copyBtn.removeAttribute("data-copied");
      if (copyStatus) copyStatus.textContent = "";
    }, 2000);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(EMAIL_ADDR)
          .then(showCopiedFeedback)
          .catch(function () {
            showCopiedFeedback();
          });
      } else {
        var ta = document.createElement("textarea");
        ta.value = EMAIL_ADDR;
        ta.setAttribute("readonly", "");
        ta.style.position = "absolute";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
        } catch (e) {
          // ignore fallback failure
        }
        document.body.removeChild(ta);
        showCopiedFeedback();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Live Reduced-Motion Change Listener                                 */
  /* ------------------------------------------------------------------ */
  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener("change", function (ev) {
      prefersReducedMotion = ev.matches;
      if (prefersReducedMotion) {
        revealAll();
      }
      updateScrollProgress();
    });
  }
})();
