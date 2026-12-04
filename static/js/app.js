(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 0. Unified Theme & Color Palette Picker + Signature Horizontal Curtain Wipe
  const themeMeta = document.getElementById("themeColorMeta");
  const modeButtons = document.querySelectorAll("[data-theme-choice]");

  const runThemeWipe = (mutateFn) => {
    if (prefersReducedMotion) {
      mutateFn();
      return;
    }
    const spawnBeam = () => {
      const beam = document.createElement("div");
      beam.className = "theme-wipe-beam";
      beam.setAttribute("aria-hidden", "true");
      document.body.appendChild(beam);
      window.setTimeout(() => beam.remove(), 460);
    };
    if (typeof document.startViewTransition === "function") {
      try {
        document.startViewTransition(() => {
          mutateFn();
        });
        spawnBeam();
        return;
      } catch {
        // Fallback if a transition is already active
      }
    }
    mutateFn();
    spawnBeam();
  };

  const syncThemeColorMeta = () => {
    if (!themeMeta) return;
    requestAnimationFrame(() => {
      const pageBg = getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
      if (pageBg) themeMeta.setAttribute("content", pageBg);
    });
  };

  const applyTheme = (theme, persist, animate) => {
    const commit = () => {
      document.documentElement.setAttribute("data-theme", theme);
      if (persist) {
        localStorage.setItem("hc-theme", theme);
      }
      syncThemeColorMeta();
      modeButtons.forEach((btn) => {
        const active = btn.getAttribute("data-theme-choice") === theme;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    };
    if (animate && document.documentElement.getAttribute("data-theme") !== theme) {
      runThemeWipe(commit);
    } else {
      commit();
    }
  };

  const initialTheme = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(initialTheme, false, false);

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!localStorage.getItem("hc-theme")) {
      applyTheme(e.matches ? "dark" : "light", false, false);
    }
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.getAttribute("data-theme-choice");
      if (choice === "light" || choice === "dark") {
        applyTheme(choice, true, true);
      }
    });
  });

  const palettePicker = document.getElementById("palettePicker");
  const paletteToggle = document.getElementById("paletteToggle");
  const palettePopover = document.getElementById("palettePopover");
  const paletteSwatches = document.querySelectorAll("[data-palette-choice]");

  const applyPalette = (palette, persist, animate) => {
    const valid = [
      "blue", "indigo", "sky", "teal", "emerald",
      "violet", "pink", "rose", "amber", "slate",
      "ocean", "sunset", "forest", "lavender", "coffee", "nord",
      "cherry", "mint", "cyber", "royal", "coral", "aurora",
      "berry", "citrus", "midnight",
    ];
    const next = valid.includes(palette) ? palette : "blue";
    const commit = () => {
      document.documentElement.setAttribute("data-palette", next);
      if (persist) {
        localStorage.setItem("hc-palette", next);
      }
      syncThemeColorMeta();
      paletteSwatches.forEach((btn) => {
        const active = btn.getAttribute("data-palette-choice") === next;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    };
    if (animate && document.documentElement.getAttribute("data-palette") !== next) {
      runThemeWipe(commit);
    } else {
      commit();
    }
  };

  applyPalette(document.documentElement.getAttribute("data-palette") || localStorage.getItem("hc-palette") || "blue", false, false);

  if (palettePicker && paletteToggle && palettePopover) {
    const isPopoverOpen = () => palettePopover.getAttribute("data-open") === "true";

    const setPopoverOpen = (open) => {
      palettePopover.setAttribute("data-open", String(open));
      if (open) {
        palettePopover.removeAttribute("inert");
      } else {
        palettePopover.setAttribute("inert", "");
      }
      paletteToggle.setAttribute("aria-expanded", String(open));
    };

    paletteToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !isPopoverOpen();
      if (willOpen && typeof window.__hcCloseProfilePopover === "function") {
        window.__hcCloseProfilePopover(false);
      }
      setPopoverOpen(willOpen);
    });

    paletteSwatches.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyPalette(btn.getAttribute("data-palette-choice"), true, true);
      });
    });

    document.addEventListener("click", (e) => {
      if (isPopoverOpen() && !palettePicker.contains(e.target)) {
        setPopoverOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isPopoverOpen()) {
        setPopoverOpen(false);
        paletteToggle.focus();
      }
    });
  }

  // 1. Sticky topbar shadow on scroll
  const topbar = document.getElementById("topbar");
  if (topbar) {
    const onScroll = () => {
      topbar.classList.toggle("scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // 2. Mobile navigation toggle (with tap-outside, Escape, and resize close)
  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  if (navToggle && mainNav) {
    const setNavOpen = (open) => {
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.classList.toggle("open", open);
      mainNav.classList.toggle("open", open);
    };

    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      setNavOpen(!expanded);
    });

    document.addEventListener("click", (e) => {
      if (mainNav.classList.contains("open") && topbar && !topbar.contains(e.target)) {
        setNavOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mainNav.classList.contains("open")) {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavOpen(false));
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860 && mainNav.classList.contains("open")) {
        setNavOpen(false);
      }
    });
  }

  // 3. Dismissible flash messages with smooth exit
  document.querySelectorAll(".messages li").forEach((item) => {
    const dismiss = () => {
      if (item.classList.contains("leaving")) return;
      item.classList.add("leaving");
      window.setTimeout(() => item.remove(), prefersReducedMotion ? 0 : 240);
    };

    const closeBtn = item.querySelector(".msg-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", dismiss);
    }

    if (item.classList.contains("success") || item.classList.contains("info")) {
      let timer = window.setTimeout(dismiss, 6500);
      item.addEventListener("mouseenter", () => window.clearTimeout(timer));
      item.addEventListener("mouseleave", () => {
        timer = window.setTimeout(dismiss, 2500);
      });
    }
  });

  // Helper: micro particle spark burst (reused across all pages)
  const spawnGlobalSparks = (el, count = 7) => {
    if (prefersReducedMotion || !el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ["var(--teal)", "var(--teal-2)", "var(--ok)", "var(--sun)"];
    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement("span");
      spark.className = "spark-dot";
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
      const dist = 18 + Math.random() * 18;
      spark.style.left = `${cx - 3}px`;
      spark.style.top = `${cy - 3}px`;
      spark.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
      spark.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
      spark.style.setProperty("--spark-c", colors[i % colors.length]);
      document.body.appendChild(spark);
      window.setTimeout(() => spark.remove(), 540);
    }
  };

  // 4. Copy username callout button
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.getAttribute("data-copy");
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        const prevHtml = btn.innerHTML;
        btn.textContent = "Copied!";
        btn.classList.add("copied");
        window.setTimeout(() => {
          btn.innerHTML = prevHtml;
          btn.classList.remove("copied");
        }, 1800);
      } catch {
        // Fallback: select callout text
        const callout = document.getElementById("usernameCallout");
        if (callout && window.getSelection) {
          const range = document.createRange();
          range.selectNodeContents(callout);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
    });
  });

  // 4b. Quick-fill preset chips (onboarding household name suggestions)
  document.querySelectorAll("[data-fill-target][data-fill-value]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const input = document.getElementById(chip.getAttribute("data-fill-target"));
      if (!input) return;
      input.value = chip.getAttribute("data-fill-value") || "";
      input.focus();
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });

  // 5. Interactive Dashboard Chore Filters + Coordinated Live Search (Table + Kanban Board)
  const filterGroup = document.querySelector("[data-chore-filter]");
  const choreSearchInput = document.querySelector('[data-table-search*=".chore-row"]');
  if (filterGroup || choreSearchInput) {
    const buttons = filterGroup ? filterGroup.querySelectorAll(".pill") : [];
    const rows = document.querySelectorAll(".chore-row");
    const boardCards = document.querySelectorAll(".kb-card");
    const emptyMsg = document.querySelector(".filter-empty");
    let activeMode = "all";
    let searchQuery = "";

    const matchesItem = (el) => {
      const isMine = el.getAttribute("data-mine") === "true";
      const status = el.getAttribute("data-status");
      let show = true;
      if (activeMode === "mine") show = isMine;
      else if (activeMode === "pending") show = status === "pending";
      else if (activeMode === "completed") show = status === "completed";

      if (show && searchQuery) {
        const text = (el.textContent || "").toLowerCase();
        show = text.includes(searchQuery);
      }
      return show;
    };

    const applyChoreFilters = (animate) => {
      let visibleCount = 0;
      rows.forEach((row) => {
        const show = matchesItem(row);
        row.hidden = !show;
        if (show) {
          visibleCount += 1;
          if (animate && !prefersReducedMotion) {
            row.classList.remove("row-pop");
            void row.offsetWidth;
            row.classList.add("row-pop");
          }
        }
      });

      boardCards.forEach((card) => {
        const show = matchesItem(card);
        card.hidden = !show;
      });

      if (emptyMsg) {
        emptyMsg.hidden = visibleCount > 0;
      }
    };

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeMode = btn.getAttribute("data-filter") || "all";
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        applyChoreFilters(true);
      });
    });

    if (choreSearchInput) {
      choreSearchInput.addEventListener("input", () => {
        searchQuery = choreSearchInput.value.trim().toLowerCase();
        applyChoreFilters(false);
      });
    }
  }

  // 5b. Dashboard View Mode Switcher (Table vs Kanban Board) with Spring Glider & Reveal
  const dashViewGroup = document.querySelector("[data-dashboard-view]");
  if (dashViewGroup) {
    const viewBtns = Array.from(dashViewGroup.querySelectorAll("[data-view]"));
    const panels = document.querySelectorAll("[data-view-panel]");

    const viewGlider = document.createElement("span");
    viewGlider.className = "view-glider";
    viewGlider.setAttribute("aria-hidden", "true");
    dashViewGroup.prepend(viewGlider);
    dashViewGroup.classList.add("has-view-glider");

    const syncViewGlider = () => {
      const active = dashViewGroup.querySelector("[data-view].active") || viewBtns[0];
      if (!active || !active.offsetWidth) return;
      viewGlider.style.width = `${active.offsetWidth}px`;
      viewGlider.style.height = `${active.offsetHeight}px`;
      viewGlider.style.transform = `translate3d(${active.offsetLeft}px, 0, 0)`;
    };

    const setDashView = (mode, persist, animate) => {
      viewBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-view") === mode));
      panels.forEach((p) => {
        const show = p.getAttribute("data-view-panel") === mode;
        p.hidden = !show;
        if (show && animate && !prefersReducedMotion) {
          p.classList.remove("panel-reveal");
          void p.offsetWidth;
          p.classList.add("panel-reveal");
          if (mode === "board") {
            p.querySelectorAll(".kb-card").forEach((card, i) => {
              card.style.setProperty("--kd", `${Math.min(i, 8) * 35}ms`);
            });
          }
        }
      });
      requestAnimationFrame(syncViewGlider);
      if (persist) {
        try { sessionStorage.setItem("hc-dash-view", mode); } catch {}
      }
    };
    const savedView = (() => {
      try { return sessionStorage.getItem("hc-dash-view"); } catch { return null; }
    })();
    if (savedView === "board" || savedView === "table") {
      setDashView(savedView, false, false);
    } else {
      requestAnimationFrame(syncViewGlider);
    }
    window.addEventListener("resize", syncViewGlider, { passive: true });
    window.addEventListener("load", syncViewGlider);
    viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        setDashView(btn.getAttribute("data-view") || "table", true, true);
      });
    });
  }

  // 6. Auto-submit history filter selects
  document.querySelectorAll("form[data-auto-submit] select").forEach((select) => {
    select.addEventListener("change", () => {
      if (select.form.requestSubmit) {
        select.form.requestSubmit();
      } else {
        select.form.submit();
      }
    });
  });

  // 7. Smooth KPI count-up animation
  if (!prefersReducedMotion) {
    const counters = document.querySelectorAll("[data-count]");
    counters.forEach((el) => {
      const target = parseInt(el.getAttribute("data-count"), 10);
      if (Number.isNaN(target) || target <= 0) return;
      const duration = Math.min(700, 260 + target * 12);
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = String(target);
        }
      };
      requestAnimationFrame(tick);
    });
  }

  // 8. Prevent accidental double-submits on POST forms
  document.querySelectorAll('form[method="post"]').forEach((form) => {
    form.addEventListener("submit", (e) => {
      if (form.dataset.submitted === "true") {
        e.preventDefault();
        return;
      }
      form.dataset.submitted = "true";
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn && !submitBtn.disabled) {
        submitBtn.classList.add("is-submitting");
        submitBtn.disabled = true;
      }
    });
  });

  // 9. Landing page scroll-reveal animation
  const revealEls = document.querySelectorAll(".reveal");
  if (revealEls.length) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("visible"));
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
      );
      revealEls.forEach((el) => observer.observe(el));
    }
  }

  // 10. Enhanced Landing Page Interactive Preview Board (Checkboxes + Simulate Next Monday + Sparks)
  const demoChart = document.querySelector("[data-demo-chart]");
  if (demoChart) {
    const demoMembers = [
      { name: "Ana", initial: "A", cls: "" },
      { name: "Marco", initial: "M", cls: "b" },
      { name: "Jules", initial: "J", cls: "c" },
      { name: "Kira", initial: "K", cls: "d" },
    ];
    const items = Array.from(demoChart.querySelectorAll("[data-demo-item]"));
    const bar = demoChart.querySelector("[data-demo-bar]");
    const countEl = demoChart.querySelector("[data-demo-count]");
    const weekLabel = demoChart.querySelector("[data-demo-week-label]");
    const footEl = demoChart.querySelector("[data-demo-foot]");
    const rotateBtn = demoChart.querySelector("[data-demo-rotate]");
    let demoWeek = 1;

    const spawnSparks = (el) => spawnGlobalSparks(el, 7);

    const syncDemo = () => {
      const total = items.length;
      let done = 0;
      items.forEach((li) => {
        if (li.classList.contains("done")) done += 1;
      });
      if (bar) bar.style.width = `${Math.round((done / total) * 100)}%`;
      if (countEl) countEl.textContent = `${done}/${total}`;
      const allDone = done === total;
      demoChart.classList.toggle("is-celebrating", allDone);
      if (footEl) {
        footEl.innerHTML = allDone
          ? "All chores complete! Click <strong>Next Monday</strong> to rotate everyone forward."
          : "Check off a task or click <strong>Next Monday</strong> to preview the handoff.";
      }
    };

    items.forEach((li) => {
      const btn = li.querySelector("button.state");
      const toggle = () => {
        const isDone = li.classList.toggle("done");
        if (btn) btn.classList.toggle("done", isDone);
        if (isDone) spawnSparks(btn || li);
        syncDemo();
      };
      if (btn) {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggle();
        });
      }
      li.addEventListener("click", toggle);
    });

    if (rotateBtn) {
      rotateBtn.addEventListener("click", () => {
        demoWeek += 1;
        const offset = (demoWeek - 1) % demoMembers.length;
        if (weekLabel) {
          weekLabel.textContent = demoWeek === 1 ? "Week 1 · This week" : `Week ${demoWeek} · Rotated`;
        }
        if (!prefersReducedMotion) {
          rotateBtn.classList.remove("is-spinning");
          void rotateBtn.offsetWidth;
          rotateBtn.classList.add("is-spinning");
        }
        items.forEach((li, idx) => {
          const cur = demoMembers[(idx + offset) % demoMembers.length];
          const nxt = demoMembers[(idx + offset + 1) % demoMembers.length];
          const avatar = li.querySelector("[data-demo-avatar]");
          const sub = li.querySelector("[data-demo-sub]");
          const btn = li.querySelector("button.state");
          if (avatar) {
            avatar.textContent = cur.initial;
            avatar.className = `who${cur.cls ? " " + cur.cls : ""}`;
          }
          if (sub) {
            sub.textContent = `${cur.name} · Next Mon: ${nxt.name}`;
          }
          li.classList.remove("done");
          if (btn) btn.classList.remove("done");
          if (!prefersReducedMotion) {
            li.classList.remove("is-rotating");
            li.style.animationDelay = `${idx * 55}ms`;
            void li.offsetWidth;
            li.classList.add("is-rotating");
          }
        });
        syncDemo();
      });
    }
  }

  // 10b. Reading Progress Rail (Landing / Long Scroll Pages)
  const progressBar = document.querySelector("[data-scroll-progress]");
  if (progressBar) {
    let progressTicking = false;
    const syncScrollProgress = () => {
      progressTicking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    };
    const onScrollProgress = () => {
      if (!progressTicking) {
        progressTicking = true;
        requestAnimationFrame(syncScrollProgress);
      }
    };
    window.addEventListener("scroll", onScrollProgress, { passive: true });
    window.addEventListener("resize", onScrollProgress, { passive: true });
    syncScrollProgress();
  }

  // 7) Celebratory micro-spark on genuine chore completion ("Mark done ✓" — rare/delight tier)
  document.querySelectorAll(".btn-done").forEach((btn) => {
    btn.addEventListener("click", () => {
      spawnGlobalSparks(btn, 8);
    });
  });

  // 7b) Sliding spring indicator pill in desktop guest topbar navigation
  const topNav = document.getElementById("mainNav");
  if (topNav && !topNav.classList.contains("sidebar-nav")) {
    const navLinks = Array.from(topNav.querySelectorAll("a:not(.nav-cta):not(.nav-login)"));
    if (navLinks.length) {
      const glider = document.createElement("span");
      glider.className = "nav-glider";
      glider.setAttribute("aria-hidden", "true");
      topNav.prepend(glider);
      topNav.classList.add("has-glider");

      const moveNavGlider = (target) => {
        const drawerBp = topNav.querySelector(".nav-group-primary") ? 900 : 860;
        if (!target || window.innerWidth <= drawerBp) {
          glider.style.opacity = "0";
          return;
        }
        glider.style.width = `${target.offsetWidth}px`;
        glider.style.height = `${target.offsetHeight}px`;
        glider.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
        glider.style.opacity = "1";
      };

      const syncToActiveNav = () => {
        const active = topNav.querySelector("a.active:not(.nav-cta):not(.nav-login)");
        moveNavGlider(active);
      };

      navLinks.forEach((link) => {
        link.addEventListener("mouseenter", () => moveNavGlider(link));
        link.addEventListener("focus", () => moveNavGlider(link));
      });
      topNav.addEventListener("mouseleave", syncToActiveNav);
      window.addEventListener("resize", syncToActiveNav, { passive: true });
      window.addEventListener("load", syncToActiveNav);
      // Keep glider synced whenever scroll-spy updates .active
      const navClassObs = new MutationObserver(syncToActiveNav);
      navLinks.forEach((l) => navClassObs.observe(l, { attributes: true, attributeFilter: ["class"] }));
      requestAnimationFrame(syncToActiveNav);
    }
  }

  // 7c) Sliding spring indicator inside segmented filter pills (Dashboard & Analytics)
  document.querySelectorAll(".filter-pills").forEach((group) => {
    const pills = Array.from(group.querySelectorAll(".pill"));
    if (pills.length < 2) return;
    const pillGlider = document.createElement("span");
    pillGlider.className = "pill-glider";
    pillGlider.setAttribute("aria-hidden", "true");
    group.prepend(pillGlider);
    group.classList.add("has-pill-glider");

    const movePillGlider = (target) => {
      if (!target) return;
      pillGlider.style.width = `${target.offsetWidth}px`;
      pillGlider.style.height = `${target.offsetHeight}px`;
      pillGlider.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
      pillGlider.style.opacity = "1";
    };

    const syncActivePill = () => {
      const active = group.querySelector(".pill.active") || pills[0];
      movePillGlider(active);
    };

    pills.forEach((p) => {
      p.addEventListener("click", () => requestAnimationFrame(syncActivePill));
    });
    window.addEventListener("resize", syncActivePill, { passive: true });
    window.addEventListener("load", syncActivePill);
    requestAnimationFrame(syncActivePill);
  });

  // 8) Staggered card reveals for grids
  const staggerContainers = document.querySelectorAll("[data-stagger-reveal]");
  staggerContainers.forEach((container) => {
    Array.from(container.children).forEach((child, idx) => {
      child.style.setProperty("--sd", `${idx * 85}ms`);
    });
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      container.classList.add("in-view");
    } else {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              container.classList.add("in-view");
              obs.unobserve(container);
            }
          });
        },
        { threshold: 0.14 }
      );
      obs.observe(container);
    }
  });

  // 9) Landing-only interactive widgets (Scroll-Spy Nav, Timeline Playground & Audience Strip)
  const landingRoot = document.querySelector("[data-landing-enhanced]");
  if (landingRoot) {
    // Smooth animated scroll + Scroll-spy for top navigation section links
    const navSectionLinks = Array.from(document.querySelectorAll("[data-nav-section]"));
    const trackedSections = ["how-it-works", "interactive-timeline", "features"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (navSectionLinks.length && trackedSections.length) {
      let scrollAnimId = null;
      let isProgrammaticScroll = false;

      const cancelScrollAnim = () => {
        if (scrollAnimId !== null) {
          cancelAnimationFrame(scrollAnimId);
          scrollAnimId = null;
        }
        isProgrammaticScroll = false;
      };

      // Never fight manual user scroll
      window.addEventListener("wheel", cancelScrollAnim, { passive: true });
      window.addEventListener("touchstart", cancelScrollAnim, { passive: true });

      const setActiveNav = (key) => {
        navSectionLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("data-nav-section") === key);
        });
      };

      const playSectionArrival = (sectionEl) => {
        if (!sectionEl) return;
        sectionEl.classList.remove("section-arrived");
        void sectionEl.offsetWidth;
        sectionEl.classList.add("section-arrived");

        // Gentle continuous accent glow pulse across cards (zero jump or opacity dip)
        const cards = sectionEl.querySelectorAll(".step-card, .feature-card, .playground-card");
        cards.forEach((card, idx) => {
          card.classList.remove("card-arrive-pop");
          card.style.setProperty("--ad", `${idx * 75}ms`);
          void card.offsetWidth;
          card.classList.add("card-arrive-pop");
        });
      };

      const smoothScrollTo = (targetY, targetSection) => {
        cancelScrollAnim();
        const startY = window.scrollY;
        const distance = targetY - startY;
        if (Math.abs(distance) < 2) {
          if (targetSection) playSectionArrival(targetSection);
          return;
        }
        // Longer, velvety glide duration so motion feels fluid and never abrupt
        const duration = Math.min(1250, Math.max(780, Math.abs(distance) * 0.7));
        const startTime = performance.now();
        let arrivalFired = false;
        isProgrammaticScroll = true;

        // Smooth quintic S-curve: gentle take-off + silky, prolonged landing
        const easeInOutQuint = (t) =>
          t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;

        const step = (now) => {
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = easeInOutQuint(progress);
          window.scrollTo({ top: startY + distance * eased, behavior: "instant" });

          // Fire subtle arrival glow seamlessly near the end of deceleration
          if (!arrivalFired && progress >= 0.8 && targetSection) {
            arrivalFired = true;
            playSectionArrival(targetSection);
          }

          if (progress < 1) {
            scrollAnimId = requestAnimationFrame(step);
          } else {
            scrollAnimId = null;
            isProgrammaticScroll = false;
          }
        };

        scrollAnimId = requestAnimationFrame(step);
      };

      const syncActiveSection = () => {
        if (isProgrammaticScroll) return;
        const y = window.scrollY + 140;
        let currentKey = "top";
        trackedSections.forEach((sec) => {
          if (y >= sec.offsetTop) {
            currentKey = sec.id;
          }
        });
        setActiveNav(currentKey);
      };

      navSectionLinks.forEach((link) => {
        link.addEventListener("click", (e) => {
          const href = link.getAttribute("href") || "";
          if (!href.startsWith("#")) return;
          e.preventDefault();

          const key = link.getAttribute("data-nav-section");
          setActiveNav(key);

          if (key === "top") {
            if (history.replaceState) history.replaceState(null, "", window.location.pathname);
            smoothScrollTo(0, document.querySelector(".landing-hero"));
            return;
          }

          const targetSection = document.getElementById(key);
          if (!targetSection) return;

          if (history.replaceState) history.replaceState(null, "", `#${key}`);
          const headerOffset = (topbar ? topbar.offsetHeight : 64) + 20;
          const targetY = Math.max(0, targetSection.getBoundingClientRect().top + window.scrollY - headerOffset);

          smoothScrollTo(targetY, targetSection);
        });
      });

      window.addEventListener("scroll", syncActiveSection, { passive: true });
      syncActiveSection();
    }

    // Interactive Timeline Rotation Playground
    const playground = document.querySelector("[data-rotation-playground]");
    if (playground) {
      const pgMembers = [
        { name: "Ana", initial: "A", cls: "" },
        { name: "Marco", initial: "M", cls: "avatar-c1" },
        { name: "Jules", initial: "J", cls: "avatar-c2" },
        { name: "Kira", initial: "K", cls: "avatar-c3" },
      ];
      const range = playground.querySelector("[data-pg-range]");
      const badge = playground.querySelector("[data-pg-week-badge]");
      const weeksCount = playground.querySelector("[data-pg-weeks-count]");
      const chipsWrap = playground.querySelector("[data-pg-chips]");
      const lanes = Array.from(playground.querySelectorAll("[data-pg-lane]"));
      const playBtn = playground.querySelector("[data-pg-play]");
      const playLabel = playground.querySelector("[data-pg-play-label]");
      const iconPlay = playground.querySelector(".pg-icon-play");
      const iconPause = playground.querySelector(".pg-icon-pause");
      let playTimer = null;

      const renderWeek = (weekNum) => {
        const w = Math.max(1, Math.min(8, Number(weekNum) || 1));
        const offset = (w - 1) % pgMembers.length;
        if (range) range.value = String(w);
        if (badge) {
          badge.textContent = `Week ${w}`;
          if (!prefersReducedMotion) {
            badge.classList.add("pop");
            window.setTimeout(() => badge.classList.remove("pop"), 220);
          }
        }
        if (weeksCount) {
          weeksCount.textContent = w === 1 ? "1 week" : `${w} weeks`;
        }
        lanes.forEach((lane, idx) => {
          const m = pgMembers[(idx + offset) % pgMembers.length];
          const av = lane.querySelector("[data-pg-avatar]");
          const nameEl = lane.querySelector("[data-pg-member]");
          if (av) {
            av.textContent = m.initial;
            av.className = `avatar avatar-sm${m.cls ? " " + m.cls : ""}`;
          }
          if (nameEl) nameEl.textContent = m.name;
          if (!prefersReducedMotion) {
            lane.classList.remove("is-shifting");
            lane.style.animationDelay = `${idx * 45}ms`;
            void lane.offsetWidth;
            lane.classList.add("is-shifting");
          }
        });
        if (chipsWrap) {
          chipsWrap.innerHTML = pgMembers
            .map((m) => `<span class="fairness-chip">${m.name} <b>${w}</b></span>`)
            .join("");
        }
      };

      if (range) {
        range.addEventListener("input", () => renderWeek(range.value));
      }

      if (playBtn) {
        const setPlaying = (playing) => {
          playBtn.setAttribute("aria-pressed", String(playing));
          if (playLabel) playLabel.textContent = playing ? "Pause" : "Auto-play";
          if (iconPlay) iconPlay.hidden = playing;
          if (iconPause) iconPause.hidden = !playing;
          window.clearInterval(playTimer);
          if (playing) {
            playTimer = window.setInterval(() => {
              const cur = Number(range?.value || 1);
              renderWeek(cur >= 8 ? 1 : cur + 1);
            }, 1300);
          }
        };

        playBtn.addEventListener("click", () => {
          const isPlaying = playBtn.getAttribute("aria-pressed") === "true";
          setPlaying(!isPlaying);
        });
      }
    }

    // Interactive Audience Strip
    const audiencePicker = document.querySelector("[data-audience-picker]");
    if (audiencePicker) {
      const tags = audiencePicker.querySelectorAll(".audience-tag");
      const output = audiencePicker.querySelector("[data-audience-output]");
      tags.forEach((tag) => {
        tag.addEventListener("click", () => {
          tags.forEach((t) => t.classList.toggle("active", t === tag));
          const tip = tag.getAttribute("data-audience-tip");
          if (output && tip) {
            output.textContent = tip;
            if (!prefersReducedMotion) {
              output.style.animation = "none";
              void output.offsetWidth;
              output.style.animation = "";
            }
          }
        });
      });
    }
  }

  // 11. Analytics: interactive Donut <-> Legend hover highlight + dynamic center readout
  const donutGroup = document.querySelector("[data-donut-group]");
  if (donutGroup) {
    const segs = donutGroup.querySelectorAll("[data-seg]");
    const cards = donutGroup.querySelectorAll("[data-legend]");
    const centerPct = donutGroup.querySelector("[data-donut-pct]");
    const centerLabel = donutGroup.querySelector("[data-donut-label]");
    const defaultPct = donutGroup.getAttribute("data-default-pct") || "";
    const defaultLabel = donutGroup.getAttribute("data-default-label") || "Completed";

    const highlight = (key) => {
      segs.forEach((s) => {
        const match = s.getAttribute("data-seg") === key;
        s.classList.toggle("is-highlighted", match);
        s.classList.toggle("is-dimmed", Boolean(key) && !match);
      });
      cards.forEach((c) => {
        c.classList.toggle("is-highlighted", c.getAttribute("data-legend") === key);
      });
      if (centerPct && centerLabel) {
        if (key === "done") {
          centerPct.textContent = donutGroup.getAttribute("data-done-pct") || defaultPct;
          centerLabel.textContent = donutGroup.getAttribute("data-done-label") || defaultLabel;
        } else if (key === "missed") {
          centerPct.textContent = donutGroup.getAttribute("data-missed-pct") || defaultPct;
          centerLabel.textContent = donutGroup.getAttribute("data-missed-label") || "Missed";
        } else {
          centerPct.textContent = defaultPct;
          centerLabel.textContent = defaultLabel;
        }
      }
    };

    const clear = () => highlight(null);

    cards.forEach((card) => {
      const key = card.getAttribute("data-legend");
      card.addEventListener("mouseenter", () => highlight(key));
      card.addEventListener("focus", () => highlight(key));
      card.addEventListener("mouseleave", clear);
      card.addEventListener("blur", clear);
    });
    segs.forEach((seg) => {
      const key = seg.getAttribute("data-seg");
      seg.addEventListener("mouseenter", () => highlight(key));
      seg.addEventListener("mouseleave", clear);
    });
  }

  // 11b. Analytics: Interactive Multi-Series Hero Chart Crosshair Scrub + Glass Tooltip
  const areaChart = document.querySelector("[data-area-chart]");
  if (areaChart) {
    const svg = areaChart.querySelector("svg");
    const vbW = parseFloat(areaChart.getAttribute("data-vb-w") || "520");
    const vbH = parseFloat(areaChart.getAttribute("data-vb-h") || "170");
    const crosshair = areaChart.querySelector("[data-area-crosshair]");
    const tooltip = areaChart.querySelector("[data-area-tooltip]");
    const ttTitle = areaChart.querySelector("[data-at-title]");
    const ttDetail = areaChart.querySelector("[data-at-detail]");
    const ttDoneVal = areaChart.querySelector("[data-at-done-val]");
    const ttMissedVal = areaChart.querySelector("[data-at-missed-val]");
    const nodes = Array.from(areaChart.querySelectorAll("[data-area-node]"));

    const showNode = (node) => {
      if (!node) return;
      nodes.forEach((n) => n.classList.toggle("is-active", n === node));
      const x = parseFloat(node.getAttribute("data-x") || "0");
      const y = parseFloat(node.getAttribute("data-y") || "0");
      if (crosshair) {
        crosshair.style.transform = `translateX(${x}px)`;
        crosshair.classList.add("is-visible");
      }
      if (tooltip && svg) {
        const rect = svg.getBoundingClientRect();
        const leftPx = (x / vbW) * rect.width;
        const topPx = (y / vbH) * rect.height;
        const clampedX = Math.max(96, Math.min(rect.width - 96, leftPx));
        const clampedY = Math.max(76, Math.min(rect.height - 20, topPx));
        tooltip.style.setProperty("--tt-x", `${clampedX}px`);
        tooltip.style.setProperty("--tt-y", `${clampedY}px`);
        if (ttTitle) ttTitle.textContent = node.getAttribute("data-label") || "";
        if (ttDoneVal) {
          const r = node.getAttribute("data-rate") || "";
          const d = node.getAttribute("data-done") || "";
          ttDoneVal.textContent = d ? `${r} (${d})` : r;
        }
        if (ttMissedVal) {
          const mr = node.getAttribute("data-missed-rate") || "";
          const m = node.getAttribute("data-missed") || "";
          ttMissedVal.textContent = m ? `${mr} (${m})` : mr;
        }
        if (ttDetail) ttDetail.textContent = node.getAttribute("data-detail") || "";
        tooltip.hidden = false;
      }
    };

    const hideNode = () => {
      nodes.forEach((n) => n.classList.remove("is-active"));
      if (crosshair) crosshair.classList.remove("is-visible");
      if (tooltip) tooltip.hidden = true;
    };

    nodes.forEach((node) => {
      node.addEventListener("mouseenter", () => showNode(node));
      node.addEventListener("focus", () => showNode(node));
      node.addEventListener("click", () => showNode(node));
    });

    // Smooth continuous scrub across chart width (Conceptzilla crosshair glide)
    if (svg && nodes.length) {
      svg.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        const rect = svg.getBoundingClientRect();
        if (!rect.width) return;
        const svgX = ((e.clientX - rect.left) / rect.width) * vbW;
        let nearest = nodes[0];
        let minDist = Infinity;
        nodes.forEach((n) => {
          const nx = parseFloat(n.getAttribute("data-x") || "0");
          const dist = Math.abs(nx - svgX);
          if (dist < minDist) {
            minDist = dist;
            nearest = n;
          }
        });
        showNode(nearest);
      });
    }
    areaChart.addEventListener("mouseleave", hideNode);
  }

  // Trend chart mode toggle (Area vs Bars) with smooth reveal
  const trendModeGroup = document.querySelector("[data-trend-mode]");
  if (trendModeGroup) {
    const modeBtns = trendModeGroup.querySelectorAll(".pill");
    const panels = document.querySelectorAll("[data-trend-panel]");
    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-mode");
        modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        panels.forEach((p) => {
          const show = p.getAttribute("data-trend-panel") === mode;
          p.hidden = !show;
          if (show && !prefersReducedMotion) {
            p.classList.remove("panel-reveal");
            void p.offsetWidth;
            p.classList.add("panel-reveal");
          }
        });
      });
    });
  }

  // Chore reliability view toggle (Most missed vs All chores) with smooth reveal
  const choreViewGroup = document.querySelector("[data-chore-view]");
  if (choreViewGroup) {
    const viewBtns = choreViewGroup.querySelectorAll(".pill");
    const panels = document.querySelectorAll("[data-chore-panel]");
    viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.getAttribute("data-view");
        viewBtns.forEach((b) => b.classList.toggle("active", b === btn));
        panels.forEach((p) => {
          const show = p.getAttribute("data-chore-panel") === view;
          p.hidden = !show;
          if (show && !prefersReducedMotion) {
            p.classList.remove("panel-reveal");
            void p.offsetWidth;
            p.classList.add("panel-reveal");
          }
        });
      });
    });
  }

  // 12. Analytics: Member leaderboard sort toggle (Most done vs Best rate)
  const sortGroup = document.querySelector("[data-member-sort]");
  const memberList = document.querySelector("[data-member-list]");
  if (sortGroup && memberList) {
    const sortButtons = sortGroup.querySelectorAll(".pill");
    sortButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-sort");
        sortButtons.forEach((b) => b.classList.toggle("active", b === btn));

        const items = Array.from(memberList.querySelectorAll(".member-bar-item"));
        items.sort((a, b) => {
          const valA = parseInt(a.getAttribute(`data-${mode}`), 10) || 0;
          const valB = parseInt(b.getAttribute(`data-${mode}`), 10) || 0;
          if (valB !== valA) return valB - valA;
          const nameA = a.querySelector(".member-bar-name")?.textContent || "";
          const nameB = b.querySelector(".member-bar-name")?.textContent || "";
          return nameA.localeCompare(nameB);
        });

        items.forEach((item, idx) => {
          const rank = item.querySelector(".rank-badge");
          if (rank) {
            rank.textContent = `#${idx + 1}`;
            rank.className = `rank-badge rank-${idx + 1}`;
          }
          const fill = item.querySelector(".bar-fill");
          if (fill) {
            const w = item.getAttribute(`data-width-${mode}`) || "0";
            fill.style.width = `${w}%`;
            fill.classList.toggle("is-zero", parseInt(w, 10) === 0);
          }
          memberList.appendChild(item);
        });
      });
    });
  }

  // 13. Signup & Change-Password live password checklist
  const pwRulesBox = document.querySelector("[data-pw-rules]");
  if (pwRulesBox) {
    const pw1Id = pwRulesBox.getAttribute("data-pw1-id") || "id_password1";
    const pw2Id = pwRulesBox.getAttribute("data-pw2-id") || "id_password2";
    const pw1 = document.getElementById(pw1Id);
    const pw2 = document.getElementById(pw2Id);
    const userInput = document.getElementById("id_username");
    const emailInput = document.getElementById("id_email");

    const setRule = (name, ok) => {
      const el = pwRulesBox.querySelector(`[data-rule="${name}"]`);
      if (el) el.classList.toggle("met", Boolean(ok));
    };

    const checkPassword = () => {
      const v1 = pw1 ? pw1.value : "";
      const v2 = pw2 ? pw2.value : "";
      const uname = (userInput ? userInput.value : "").trim().toLowerCase();
      const emailLocal = ((emailInput ? emailInput.value : "").split("@")[0] || "").trim().toLowerCase();

      setRule("length", v1.length >= 8);
      setRule("not-numeric", v1.length > 0 && !/^\d+$/.test(v1));
      const lower = v1.toLowerCase();
      const tooSimilar =
        (uname.length >= 3 && lower.includes(uname)) ||
        (emailLocal.length >= 3 && lower.includes(emailLocal));
      setRule("personal", v1.length >= 8 && !tooSimilar);
      setRule("match", v1.length > 0 && v1 === v2);
    };

    [pw1, pw2, userInput, emailInput].forEach((input) => {
      if (input) input.addEventListener("input", checkPassword);
    });
  }

  // 14. Show / Hide password eye toggle
  const eyeOpenSvg =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeOffSvg =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';

  document.querySelectorAll("[data-pw-toggle]").forEach((btn) => {
    const input = btn.parentElement?.querySelector("input");
    if (!input) return;
    btn.innerHTML = eyeOpenSvg;
    btn.addEventListener("click", () => {
      const showing = input.type === "text";
      input.type = showing ? "password" : "text";
      btn.innerHTML = showing ? eyeOpenSvg : eyeOffSvg;
      btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
    });
  });

  // 15. Phone Number Input Mask (Principle 07: Use Input Masks In Fields)
  const formatPhoneValue = (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    const startsPlus = trimmed.startsWith("+");
    const digits = trimmed.replace(/\D/g, "");
    if (!digits) return startsPlus ? "+" : "";

    // International PH format: (+63) 917 123 4567
    if (startsPlus || digits.startsWith("63")) {
      const cc = digits.slice(0, 2);
      const rest = digits.slice(2, 12);
      if (!rest) return `(+${cc})`;
      const p1 = rest.slice(0, 3);
      const p2 = rest.slice(3, 6);
      const p3 = rest.slice(6, 10);
      return `(+${cc}) ${[p1, p2, p3].filter(Boolean).join(" ")}`;
    }

    // Standard local format: 0917 123 4567
    const local = digits.slice(0, 11);
    const p1 = local.slice(0, 4);
    const p2 = local.slice(4, 7);
    const p3 = local.slice(7, 11);
    return [p1, p2, p3].filter(Boolean).join(" ");
  };

  document.querySelectorAll("[data-phone-mask]").forEach((input) => {
    if (input.value) {
      input.value = formatPhoneValue(input.value);
    }
    input.addEventListener("input", () => {
      const formatted = formatPhoneValue(input.value);
      if (input.value !== formatted) {
        input.value = formatted;
      }
    });
  });

  // 16. Live Table Search + Coordinated Filters for Members & Chores tables
  const memberFilterGroup = document.querySelector("[data-member-filter]");
  const memberSearchInput = document.querySelector('[data-table-search=".member-row"]');
  if (memberFilterGroup || memberSearchInput) {
    const buttons = memberFilterGroup ? memberFilterGroup.querySelectorAll(".pill") : [];
    const rows = document.querySelectorAll(".member-row");
    const emptyMsg = document.querySelector(".filter-empty");
    let activeMode = "all";
    let searchQuery = "";

    const applyMemberFilters = () => {
      let visible = 0;
      rows.forEach((row) => {
        const role = row.getAttribute("data-role");
        const linked = row.getAttribute("data-linked") === "true";
        let show = true;
        if (activeMode === "admin") show = role === "admin";
        else if (activeMode === "linked") show = linked;
        else if (activeMode === "unlinked") show = !linked;
        if (show && searchQuery) {
          show = (row.textContent || "").toLowerCase().includes(searchQuery);
        }
        row.hidden = !show;
        if (show) visible += 1;
      });
      if (emptyMsg) emptyMsg.hidden = visible > 0;
    };

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeMode = btn.getAttribute("data-filter") || "all";
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        applyMemberFilters();
      });
    });
    if (memberSearchInput) {
      memberSearchInput.addEventListener("input", () => {
        searchQuery = memberSearchInput.value.trim().toLowerCase();
        applyMemberFilters();
      });
    }
  }

  const choreListFilterGroup = document.querySelector("[data-chore-list-filter]");
  const choreListSearchInput = document.querySelector('[data-table-search=".chore-list-row"]');
  if (choreListFilterGroup || choreListSearchInput) {
    const buttons = choreListFilterGroup ? choreListFilterGroup.querySelectorAll(".pill") : [];
    const rows = document.querySelectorAll(".chore-list-row");
    const emptyMsg = document.querySelector(".filter-empty");
    let activeMode = "all";
    let searchQuery = "";

    const applyChoreListFilters = () => {
      let visible = 0;
      rows.forEach((row) => {
        const status = row.getAttribute("data-status");
        let show = true;
        if (activeMode === "pending") show = status === "pending";
        else if (activeMode === "completed") show = status === "completed";
        if (show && searchQuery) {
          show = (row.textContent || "").toLowerCase().includes(searchQuery);
        }
        row.hidden = !show;
        if (show) visible += 1;
      });
      if (emptyMsg) emptyMsg.hidden = visible > 0;
    };

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeMode = btn.getAttribute("data-filter") || "all";
        buttons.forEach((b) => b.classList.toggle("active", b === btn));
        applyChoreListFilters();
      });
    });
    if (choreListSearchInput) {
      choreListSearchInput.addEventListener("input", () => {
        searchQuery = choreListSearchInput.value.trim().toLowerCase();
        applyChoreListFilters();
      });
    }
  }

  document.querySelectorAll("[data-table-search]").forEach((input) => {
    const selector = input.getAttribute("data-table-search");
    if (!selector || selector === ".chore-row" || selector === ".member-row" || selector === ".chore-list-row") return;
    const card = input.closest(".card") || document;
    const rows = card.querySelectorAll(selector);
    const emptyMsg = card.querySelector(".filter-empty");

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      let visible = 0;
      rows.forEach((row) => {
        const show = !q || (row.textContent || "").toLowerCase().includes(q);
        row.hidden = !show;
        if (show) visible += 1;
      });
      if (emptyMsg) {
        emptyMsg.hidden = visible > 0;
      }
    });
  });

  // 17. Searchable + Scrollable Select Combobox (Principle 11)
  const chevronSvg =
    '<svg class="combo-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

  document.querySelectorAll("select[data-searchable-select]").forEach((select) => {
    const options = Array.from(select.options).map((opt) => ({
      value: opt.value,
      label: opt.textContent.trim(),
    }));
    const placeholder = select.getAttribute("data-search-placeholder") || "Type to search or scroll...";

    const wrap = document.createElement("div");
    wrap.className = "combo-wrap";

    const inputWrap = document.createElement("div");
    inputWrap.className = "combo-input-wrap";

    const input = document.createElement("input");
    input.type = "text";
    input.id = (select.id || select.name || "combo") + "_combo";
    input.className = "combo-input";
    input.autocomplete = "off";
    input.placeholder = placeholder;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");

    const selectedOpt = options.find((o) => o.value === select.value) || options[0];
    if (selectedOpt) input.value = selectedOpt.label;

    inputWrap.appendChild(input);
    inputWrap.insertAdjacentHTML("beforeend", chevronSvg);

    const menu = document.createElement("ul");
    menu.className = "combo-menu";
    menu.setAttribute("role", "listbox");
    menu.hidden = true;

    wrap.appendChild(inputWrap);
    wrap.appendChild(menu);

    select.classList.add("sr-only-select");
    select.tabIndex = -1;
    select.parentNode.insertBefore(wrap, select.nextSibling);

    let filtered = options.slice();
    let activeIdx = -1;

    const getCurrentLabel = () => {
      const match = options.find((o) => o.value === select.value);
      return match ? match.label : "";
    };

    const renderOptions = (query) => {
      const q = (query || "").trim().toLowerCase();
      filtered = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options.slice();
      activeIdx = -1;
      menu.innerHTML = "";

      if (!filtered.length) {
        const empty = document.createElement("li");
        empty.className = "combo-empty";
        empty.textContent = "No matching options";
        menu.appendChild(empty);
        return;
      }

      filtered.forEach((opt, idx) => {
        const li = document.createElement("li");
        li.className = "combo-option";
        if (opt.value === select.value) li.classList.add("is-selected");
        li.textContent = opt.label;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", String(opt.value === select.value));
        li.addEventListener("mousedown", (e) => {
          e.preventDefault();
          chooseOption(opt);
        });
        li.addEventListener("mouseenter", () => setActive(idx));
        menu.appendChild(li);
      });
    };

    const setActive = (idx) => {
      const items = menu.querySelectorAll(".combo-option");
      if (!items.length) return;
      activeIdx = (idx + items.length) % items.length;
      items.forEach((el, i) => {
        el.classList.toggle("is-active", i === activeIdx);
      });
      items[activeIdx].scrollIntoView({ block: "nearest" });
    };

    const openMenu = (showAll) => {
      renderOptions(showAll ? "" : input.value);
      menu.hidden = false;
      wrap.classList.add("is-open");
      input.setAttribute("aria-expanded", "true");
    };

    const closeMenu = (restore) => {
      menu.hidden = true;
      wrap.classList.remove("is-open");
      input.setAttribute("aria-expanded", "false");
      if (restore) input.value = getCurrentLabel();
    };

    const chooseOption = (opt) => {
      const changed = select.value !== opt.value;
      select.value = opt.value;
      input.value = opt.label;
      closeMenu(false);
      if (changed) {
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
    };

    input.addEventListener("focus", () => {
      input.select();
      openMenu(true);
    });

    input.addEventListener("click", () => {
      if (menu.hidden) openMenu(true);
    });

    input.addEventListener("input", () => {
      openMenu(false);
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (menu.hidden) openMenu(true);
        setActive(activeIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (menu.hidden) openMenu(true);
        setActive(activeIdx - 1);
      } else if (e.key === "Enter") {
        if (!menu.hidden && filtered.length) {
          e.preventDefault();
          chooseOption(filtered[activeIdx >= 0 ? activeIdx : 0]);
        }
      } else if (e.key === "Escape") {
        closeMenu(true);
        input.blur();
      }
    });

    document.addEventListener("click", (e) => {
      if (!wrap.contains(e.target) && !menu.hidden) {
        closeMenu(true);
      }
    });
  });

  // 18. Animated Loading Bar & Theme-Aware Skeleton Screen on Navigation (Principle 12)
  const pageSkeleton = document.getElementById("pageSkeleton");
  const pageContent = document.getElementById("pageContent");
  const skelStatusLabel = document.getElementById("skelStatusLabel");
  let skelTimer = null;

  const resolveLoadingLabel = (targetText) => {
    const clean = (targetText || "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length > 26 || /log\s*out/i.test(clean)) return "Loading…";
    return `Loading ${clean}…`;
  };

  const startTopLoader = () => {
    document.body.classList.remove("is-navigating");
    void document.body.offsetWidth;
    document.body.classList.add("is-navigating");
  };

  const scheduleSkeleton = (labelText) => {
    startTopLoader();
    if (!pageSkeleton || !pageContent) return;
    if (skelStatusLabel) {
      skelStatusLabel.textContent = resolveLoadingLabel(labelText);
    }
    window.clearTimeout(skelTimer);
    skelTimer = window.setTimeout(() => {
      pageContent.hidden = true;
      pageSkeleton.hidden = false;
    }, 120);
  };

  const resetSkeleton = () => {
    window.clearTimeout(skelTimer);
    document.body.classList.remove("is-navigating");
    if (pageSkeleton) pageSkeleton.hidden = true;
    if (pageContent) pageContent.hidden = false;
    document.querySelectorAll('form[method="post"]').forEach((form) => {
      delete form.dataset.submitted;
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-submitting");
      }
    });
  };

  window.addEventListener("pageshow", resetSkeleton);

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    const link = e.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("javascript:") || link.target === "_blank" || link.hasAttribute("download")) {
      return;
    }
    if (link.origin === window.location.origin) {
      const label = link.getAttribute("data-loading-label") || link.textContent;
      scheduleSkeleton(label);
    }
  });

  document.querySelectorAll("form").forEach((form) => {
    form.addEventListener("submit", (e) => {
      if (e.defaultPrevented) return;
      const method = (form.getAttribute("method") || "get").toLowerCase();
      if (method === "get") {
        scheduleSkeleton("results");
      } else {
        startTopLoader();
      }
    });
  });

  // 19. Conceptzilla Workspace Shell: Sidebar Collapse, Mobile Drawer & Gliding Underline Tabs
  const appSidebar = document.getElementById("appSidebar");
  const sidebarScrim = document.getElementById("sidebarScrim");
  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");
  const sidebarCollapseBtn = document.getElementById("sidebarCollapseBtn");

  if (appSidebar) {
    const setDrawer = (open) => {
      if (!open && typeof window.__hcCloseProfilePopover === "function") {
        window.__hcCloseProfilePopover(false);
      }
      appSidebar.classList.toggle("is-open", open);
      if (sidebarScrim) sidebarScrim.hidden = !open;
      if (sidebarToggle) sidebarToggle.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    };

    if (sidebarToggle) {
      sidebarToggle.addEventListener("click", () => setDrawer(!appSidebar.classList.contains("is-open")));
    }
    if (sidebarCloseBtn) {
      sidebarCloseBtn.addEventListener("click", () => setDrawer(false));
    }
    if (sidebarScrim) {
      sidebarScrim.addEventListener("click", () => setDrawer(false));
    }
    if (sidebarCollapseBtn) {
      sidebarCollapseBtn.addEventListener("click", () => {
        if (typeof window.__hcCloseProfilePopover === "function") {
          window.__hcCloseProfilePopover(false);
        }
        const next = document.documentElement.getAttribute("data-sidebar") === "collapsed" ? "expanded" : "collapsed";
        if (next === "collapsed") {
          document.documentElement.setAttribute("data-sidebar", "collapsed");
          localStorage.setItem("hc-sidebar", "collapsed");
        } else {
          document.documentElement.removeAttribute("data-sidebar");
          localStorage.setItem("hc-sidebar", "expanded");
        }
      });
    }
    window.addEventListener("resize", () => {
      if (window.innerWidth > 960 && appSidebar.classList.contains("is-open")) {
        setDrawer(false);
      }
    }, { passive: true });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && appSidebar.classList.contains("is-open")) {
        const pop = document.getElementById("profilePopover");
        if (pop && pop.getAttribute("data-open") === "true") return;
        setDrawer(false);
      }
    });
  }

  // 19b. Sidebar Floating Profile Account Popover (trigger-anchored, keyboard-accessible)
  const profileTrigger = document.getElementById("profileMenuTrigger");
  const profilePopover = document.getElementById("profilePopover");
  const profileThemeToggle = document.getElementById("profileThemeToggle");

  if (profileTrigger && profilePopover) {
    const profileMenuItems = Array.from(profilePopover.querySelectorAll('[role="menuitem"]'));
    const isProfileOpen = () => profilePopover.getAttribute("data-open") === "true";

    const positionProfilePopover = () => {
      const rect = profileTrigger.getBoundingClientRect();
      const sidebarRect = appSidebar ? appSidebar.getBoundingClientRect() : rect;
      const isMobile = window.innerWidth <= 960;
      const margin = 12;

      if (isMobile) {
        profilePopover.setAttribute("data-placement", "above");
        const popW = Math.min(296, window.innerWidth - margin * 2);
        const left = Math.max(margin, Math.min(rect.left, window.innerWidth - popW - margin));
        const bottom = Math.max(margin, Math.round(window.innerHeight - rect.top + 8));
        profilePopover.style.left = `${Math.round(left)}px`;
        profilePopover.style.bottom = `${bottom}px`;
      } else {
        profilePopover.setAttribute("data-placement", "side");
        const left = Math.min(
          Math.round(sidebarRect.right + 14),
          Math.max(margin, window.innerWidth - 310)
        );
        const bottom = Math.max(14, Math.round(window.innerHeight - rect.bottom));
        profilePopover.style.left = `${left}px`;
        profilePopover.style.bottom = `${bottom}px`;
      }
    };

    const setProfileOpen = (open, restoreFocus = false) => {
      if (open) {
        if (palettePopover && palettePopover.getAttribute("data-open") === "true") {
          palettePopover.setAttribute("data-open", "false");
          palettePopover.setAttribute("inert", "");
          if (paletteToggle) paletteToggle.setAttribute("aria-expanded", "false");
        }
        positionProfilePopover();
        profilePopover.removeAttribute("inert");
        profilePopover.setAttribute("data-open", "true");
        profileTrigger.setAttribute("aria-expanded", "true");
      } else {
        profilePopover.setAttribute("data-open", "false");
        profilePopover.setAttribute("inert", "");
        profileTrigger.setAttribute("aria-expanded", "false");
        if (restoreFocus) {
          profileTrigger.focus();
        }
      }
    };

    window.__hcCloseProfilePopover = (restoreFocus = false) => {
      if (isProfileOpen()) setProfileOpen(false, restoreFocus);
    };

    profileTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      setProfileOpen(!isProfileOpen(), false);
    });

    profileTrigger.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setProfileOpen(true, false);
        const target = e.key === "ArrowUp" ? profileMenuItems[profileMenuItems.length - 1] : profileMenuItems[0];
        if (target) target.focus();
      }
    });

    profilePopover.addEventListener("keydown", (e) => {
      if (!isProfileOpen()) return;
      const idx = profileMenuItems.indexOf(document.activeElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = profileMenuItems[(idx + 1) % profileMenuItems.length];
        if (next) next.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = profileMenuItems[(idx - 1 + profileMenuItems.length) % profileMenuItems.length];
        if (prev) prev.focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        if (profileMenuItems[0]) profileMenuItems[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        if (profileMenuItems[profileMenuItems.length - 1]) profileMenuItems[profileMenuItems.length - 1].focus();
      }
    });

    if (profileThemeToggle) {
      profileThemeToggle.addEventListener("click", () => {
        const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
        const next = current === "dark" ? "light" : "dark";
        applyTheme(next, true, true);
      });
    }

    document.addEventListener("click", (e) => {
      if (isProfileOpen() && !profilePopover.contains(e.target) && !profileTrigger.contains(e.target)) {
        setProfileOpen(false, false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isProfileOpen()) {
        e.stopPropagation();
        setProfileOpen(false, true);
      }
    });

    window.addEventListener("resize", () => {
      if (isProfileOpen()) positionProfilePopover();
    }, { passive: true });

    if (appSidebar) {
      appSidebar.addEventListener("scroll", () => {
        if (isProfileOpen()) positionProfilePopover();
      }, { passive: true });
    }
  }

  // Gliding 2px underline indicator for Workspace Tabs & CRM Filter Tabs
  document.querySelectorAll(".ws-tabs, .crm-underline-tabs").forEach((bar) => {
    const items = Array.from(bar.querySelectorAll("a, button"));
    if (items.length < 2) return;
    const glider = document.createElement("span");
    glider.className = "ws-tab-glider";
    glider.setAttribute("aria-hidden", "true");
    bar.appendChild(glider);
    bar.classList.add("has-underline-glider");

    const moveTo = (el) => {
      if (!el || !el.offsetWidth) {
        glider.style.opacity = "0";
        return;
      }
      const pad = 6;
      glider.style.width = `${Math.max(12, el.offsetWidth - pad * 2)}px`;
      glider.style.transform = `translateX(${el.offsetLeft + pad}px)`;
      glider.style.opacity = "1";
    };

    const syncActive = () => {
      const active = bar.querySelector(".active") || items[0];
      moveTo(active);
    };

    items.forEach((el) => {
      el.addEventListener("mouseenter", () => moveTo(el));
      el.addEventListener("click", () => requestAnimationFrame(syncActive));
    });
    bar.addEventListener("mouseleave", syncActive);
    window.addEventListener("resize", syncActive, { passive: true });
    window.addEventListener("load", syncActive);
    requestAnimationFrame(syncActive);
  });

  // 20. Progressive-Disclosure Floating Chore Overview Popover (Conceptzilla 15.6s–17.5s)
  const peekModal = document.getElementById("chorePeekModal");
  const peekCard = document.getElementById("chorePeekCard");
  const peekExpandBtn = document.getElementById("peekExpandBtn");
  const peekCloseBtn = document.getElementById("peekCloseBtn");
  const peekDetails = document.getElementById("peekDetails");

  if (peekModal && peekCard) {
    const peekAvatar = document.getElementById("peekAvatar");
    const peekName = document.getElementById("peekName");
    const peekMember = document.getElementById("peekMember");
    const peekStatus = document.getElementById("peekStatus");
    const peekDesc = document.getElementById("peekDesc");
    const peekNext = document.getElementById("peekNext");
    const peekCompleted = document.getElementById("peekCompleted");
    const peekDetailLink = document.getElementById("peekDetailLink");
    const peekCompleteForm = document.getElementById("peekCompleteForm");

    let peekReturnFocus = null;
    const isPeekOpen = () => peekModal.getAttribute("data-open") === "true";

    const closePeek = () => {
      peekModal.setAttribute("data-open", "false");
      peekModal.setAttribute("inert", "");
      peekCard.classList.remove("is-expanded");
      if (peekExpandBtn) peekExpandBtn.setAttribute("aria-expanded", "false");
      if (peekReturnFocus && typeof peekReturnFocus.focus === "function") {
        peekReturnFocus.focus();
        peekReturnFocus = null;
      }
    };

    const openPeek = (host, triggerEl) => {
      if (!host) return;
      peekReturnFocus = triggerEl || document.activeElement;
      if (peekAvatar) peekAvatar.textContent = host.getAttribute("data-preview-initial") || "?";
      if (peekName) peekName.textContent = host.getAttribute("data-preview-name") || "Chore";
      if (peekMember) peekMember.textContent = `Assigned to ${host.getAttribute("data-preview-member") || "—"}`;
      if (peekStatus) {
        const key = host.getAttribute("data-preview-status-key") || "pending";
        peekStatus.textContent = host.getAttribute("data-preview-status") || "Pending";
        peekStatus.className = `status ${key}`;
      }
      if (peekDesc) peekDesc.textContent = host.getAttribute("data-preview-desc") || "—";
      if (peekNext) peekNext.textContent = host.getAttribute("data-preview-next") || "—";
      if (peekCompleted) peekCompleted.textContent = host.getAttribute("data-preview-completed") || "—";
      if (peekDetailLink) peekDetailLink.setAttribute("href", host.getAttribute("data-preview-detail-url") || "#");
      const completeUrl = host.getAttribute("data-preview-complete-url") || "";
      if (peekCompleteForm) {
        if (completeUrl) {
          peekCompleteForm.setAttribute("action", completeUrl);
          peekCompleteForm.hidden = false;
        } else {
          peekCompleteForm.hidden = true;
        }
      }
      peekCard.classList.remove("is-expanded");
      if (peekExpandBtn) peekExpandBtn.setAttribute("aria-expanded", "false");
      peekModal.removeAttribute("inert");
      peekModal.setAttribute("data-open", "true");
      requestAnimationFrame(() => {
        if (peekCloseBtn) peekCloseBtn.focus();
      });
    };

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-open-preview]");
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      openPeek(btn.closest("[data-preview-name]"), btn);
    });

    if (peekExpandBtn && peekDetails) {
      peekExpandBtn.addEventListener("click", () => {
        const expanding = !peekCard.classList.contains("is-expanded");
        peekCard.classList.toggle("is-expanded", expanding);
        peekExpandBtn.setAttribute("aria-expanded", String(expanding));
      });
    }
    if (peekCloseBtn) peekCloseBtn.addEventListener("click", closePeek);
    peekModal.addEventListener("click", (e) => {
      if (e.target === peekModal) closePeek();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isPeekOpen()) closePeek();
    });
  }

  // 21. Command Palette Modal (Ctrl+K / Cmd+K / Sidebar Search)
  const cmdModal = document.getElementById("cmdModal");
  const cmdInput = document.getElementById("cmdInput");
  const cmdList = document.getElementById("cmdList");
  const cmdEmpty = document.getElementById("cmdEmpty");

  if (cmdModal && cmdInput && cmdList) {
    const cmdItems = Array.from(cmdList.querySelectorAll(".cmd-item"));
    let selectedIdx = 0;

    const getVisible = () => cmdItems.filter((i) => !i.hidden);

    const highlightCmd = (idx) => {
      const visible = getVisible();
      visible.forEach((el, i) => el.classList.toggle("is-selected", i === idx));
      selectedIdx = idx;
    };

    const filterCmd = () => {
      const q = cmdInput.value.trim().toLowerCase();
      let count = 0;
      cmdItems.forEach((item) => {
        const hay = `${item.textContent} ${item.getAttribute("data-cmd-keywords") || ""}`.toLowerCase();
        const show = !q || hay.includes(q);
        item.hidden = !show;
        if (show) count += 1;
      });
      if (cmdEmpty) cmdEmpty.hidden = count > 0;
      highlightCmd(0);
    };

    let cmdReturnFocus = null;

    const openCmd = () => {
      cmdReturnFocus = document.activeElement;
      cmdModal.hidden = false;
      cmdInput.value = "";
      filterCmd();
      cmdInput.focus();
    };

    const closeCmd = () => {
      cmdModal.hidden = true;
      if (cmdReturnFocus && typeof cmdReturnFocus.focus === "function") {
        cmdReturnFocus.focus();
        cmdReturnFocus = null;
      }
    };

    document.querySelectorAll("[data-open-cmd]").forEach((trigger) => {
      trigger.addEventListener("click", openCmd);
    });

    cmdInput.addEventListener("input", filterCmd);

    cmdItems.forEach((item) => {
      if (item.getAttribute("data-cmd-action") === "toggle-theme") {
        item.addEventListener("click", () => {
          closeCmd();
          const cur = document.documentElement.getAttribute("data-theme") || "light";
          applyTheme(cur === "dark" ? "light" : "dark", true, true);
        });
      }
    });

    cmdModal.addEventListener("click", (e) => {
      if (e.target === cmdModal) closeCmd();
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (cmdModal.hidden) openCmd();
        else closeCmd();
        return;
      }
      if (cmdModal.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeCmd();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const vis = getVisible();
        if (!vis.length) return;
        const delta = e.key === "ArrowDown" ? 1 : -1;
        highlightCmd((selectedIdx + delta + vis.length) % vis.length);
      } else if (e.key === "Enter") {
        const vis = getVisible();
        const active = vis[selectedIdx];
        if (active) {
          e.preventDefault();
          active.click();
        }
      }
    });
  }
})();
