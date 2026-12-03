(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () => motionQuery.matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const scrollBehavior = () => (reduced() ? "auto" : "smooth");

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  /* ---------- Projects, read from the page so the markup stays the source ---------- */

  const grid = $(".work-grid");
  const projects = $$(".work", grid).map((el) => {
    const template = $("template", el);
    const content = template ? template.content : null;
    const cover = $(".cover", el);
    const techItems = [...$$(".tech li", el), ...(content ? $$(".tech li", content) : [])];
    return {
      el,
      id: el.id,
      slug: el.dataset.slug || el.id,
      short: el.dataset.short || $("h3", el).textContent.trim(),
      name: $("h3", el).textContent.trim(),
      kind: $(".work-body .eyebrow", el).textContent.trim(),
      tags: (el.dataset.tags || "").split(/\s+/).filter(Boolean),
      tech: new Set(techItems.map((item) => item.textContent.trim().toLowerCase())),
      shots: content
        ? $$(".case-shots img", content).map((img) => ({
            src: img.getAttribute("src"),
            alt: img.alt,
            wide: img.classList.contains("wide"),
            width: img.getAttribute("width"),
            height: img.getAttribute("height"),
          }))
        : [],
      links: $$(".store-link", el).map((link) => ({ href: link.href, label: link.textContent.trim() })),
      coverClass: [...cover.classList].find((name) => name.startsWith("c-")) || "",
      icon: $(".app-ico", el),
      mock: $(".mock", el),
      template,
    };
  });
  const projectById = new Map(projects.map((project) => [project.id, project]));

  const makeIcon = (project) => {
    const icon = project.icon.cloneNode(true);
    icon.removeAttribute("loading");
    if (icon.tagName === "IMG") icon.draggable = false;
    return icon;
  };

  /* ---------- Header, scroll spy, progress, timeline ---------- */

  const header = $(".site-header");
  const nav = $("#site-nav");
  const navToggle = $(".nav-toggle");
  const navLinks = $$('a[href^="#"]', nav);
  const sections = navLinks.map((link) => $(link.getAttribute("href"))).filter(Boolean);
  const progressBar = $(".scroll-progress span");
  const rolesList = $("[data-roles]");
  const roleItems = $$(".role", rolesList);

  const closeNav = () => {
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  };

  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeNav();
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) closeNav();
  });

  const onScroll = () => {
    const y = window.scrollY;
    const viewport = window.innerHeight;
    const max = document.documentElement.scrollHeight - viewport;

    header.classList.toggle("is-solid", y > 20);
    progressBar.style.setProperty("--p", max > 0 ? clamp(y / max, 0, 1).toFixed(4) : "0");

    let current = null;
    sections.forEach((section) => {
      if (section.getBoundingClientRect().top <= 160) current = section;
    });
    if (max > 0 && y >= max - 4) current = sections[sections.length - 1];
    navLinks.forEach((link) => {
      const active = Boolean(current && link.getAttribute("href") === `#${current.id}`);
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });

    const focusLine = viewport * 0.62;
    const rect = rolesList.getBoundingClientRect();
    const span = Math.max(1, rect.height - 72);
    rolesList.style.setProperty("--progress", clamp((focusLine - rect.top - 36) / span, 0, 1).toFixed(4));
    roleItems.forEach((item) => {
      item.classList.toggle("is-passed", item.getBoundingClientRect().top + 37 < focusLine);
    });
  };

  let scrollQueued = false;
  const queueScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      onScroll();
    });
  };
  window.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", queueScroll);

  /* ---------- Lahore clock ---------- */

  const clocks = $$("[data-clock]");
  const dateLabel = $("[data-date]");
  const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Karachi" });
  const dateFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Karachi" });
  const tick = () => {
    const now = new Date();
    const time = timeFormat.format(now);
    clocks.forEach((clock) => {
      if (clock.textContent !== time) clock.textContent = time;
    });
    if (dateLabel) dateLabel.textContent = dateFormat.format(now);
  };
  tick();
  setInterval(tick, 10000);

  /* ---------- Theme ---------- */

  const themeButton = $("[data-theme-toggle]");
  const themeMeta = $('meta[name="theme-color"]');
  const currentTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  const setTheme = (theme, persist = true) => {
    document.documentElement.dataset.theme = theme;
    themeButton.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} theme`);
    if (themeMeta) themeMeta.setAttribute("content", theme === "dark" ? "#0e0d0b" : "#f4f1ea");
    if (!persist) return;
    try {
      localStorage.setItem("theme", theme);
    } catch (error) {
      /* Storage can be unavailable; the theme still applies for this visit. */
    }
  };
  setTheme(currentTheme(), false);
  themeButton.addEventListener("click", () => setTheme(currentTheme() === "dark" ? "light" : "dark"));

  /* ---------- Reveal on scroll and counters ---------- */

  const reveals = $$(".reveal");
  $$(".principles article").forEach((card, index) => card.style.setProperty("--d", `${index * 80}ms`));
  const counters = $$("[data-count]");

  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || "";
    const finalText = el.textContent;
    const duration = 1400;
    const start = performance.now();
    const format = (value) => value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const step = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      if (t < 1) {
        el.textContent = format(target * eased) + suffix;
        requestAnimationFrame(step);
      } else {
        el.textContent = finalText;
      }
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window && !reduced()) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );
    reveals.forEach((el) => revealObserver.observe(el));

    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          runCounter(entry.target);
          counterObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => counterObserver.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Project dialog ---------- */

  const dialog = $("#caseDialog");
  const dialogBody = $(".dialog-body", dialog);

  const openCase = (project) => {
    if (!project || !project.template) return;
    dialogBody.replaceChildren(project.template.content.cloneNode(true));
    const layout = $(".case-layout", dialogBody);
    let shots = $(".case-shots", layout);
    if (!shots) {
      shots = make("div", "case-shots");
      const mini = $(".mini", project.el).cloneNode(true);
      mini.removeAttribute("style");
      shots.append(make("span", "mock-note", "Illustration"), mini);
      layout.prepend(shots);
      layout.classList.add("has-shots");
    }
    if (project.coverClass) shots.classList.add(project.coverClass);
    const heading = $("h2", dialogBody);
    if (heading) {
      heading.id = "caseTitle";
      dialog.setAttribute("aria-labelledby", "caseTitle");
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };

  grid.addEventListener("click", (event) => {
    if (event.target.closest("a")) return;
    const card = event.target.closest(".work");
    if (card) openCase(projectById.get(card.id));
  });
  $("[data-close]", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  /* ---------- Filters ---------- */

  const filterButtons = $$(".filter[data-filter]");
  const customFilter = $("[data-filter-custom]");
  const countLabel = $("[data-count-label]");
  const emptyState = $("#emptyState");
  const workSection = $("#work");

  projects.forEach((project) => {
    project.el.style.viewTransitionName = `work-${project.id}`;
  });

  filterButtons.forEach((button) => {
    const key = button.dataset.filter;
    const total = key === "all" ? projects.length : projects.filter((project) => project.tags.includes(key)).length;
    const badge = make("i", "", String(total));
    badge.setAttribute("aria-hidden", "true");
    button.append(badge);
  });

  /* filter: { kind: "all" } | { kind: "tag", key } | { kind: "tech", key, label } */
  const applyFilter = (filter, instant = false) => {
    const matches = (project) => {
      if (filter.kind === "tag") return project.tags.includes(filter.key);
      if (filter.kind === "tech") return project.tech.has(filter.key.toLowerCase());
      return true;
    };
    const pressedKey = filter.kind === "all" ? "all" : filter.kind === "tag" ? filter.key : null;
    const update = () => {
      let visible = 0;
      projects.forEach((project) => {
        const show = matches(project);
        project.el.hidden = !show;
        if (show) visible += 1;
      });
      filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === pressedKey)));
      customFilter.hidden = filter.kind !== "tech";
      if (filter.kind === "tech") {
        customFilter.textContent = `${filter.label} ×`;
        customFilter.setAttribute("aria-label", `Clear the ${filter.label} filter`);
      }
      countLabel.textContent = `${visible} project${visible === 1 ? "" : "s"}`;
      emptyState.hidden = visible !== 0;
    };
    if (!instant && document.startViewTransition && !reduced()) document.startViewTransition(update);
    else update();
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.filter;
      applyFilter(key === "all" ? { kind: "all" } : { kind: "tag", key });
    });
  });
  customFilter.addEventListener("click", () => applyFilter({ kind: "all" }));

  const filterAndGo = (filter) => {
    applyFilter(filter, true);
    workSection.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  };

  $$("[data-skill-filter]").forEach((chip) => {
    chip.addEventListener("click", () => {
      filterAndGo({ kind: chip.dataset.kind, key: chip.dataset.skillFilter, label: chip.textContent.trim() });
    });
  });

  /* Proof links jump to a card, so make sure the card is not filtered out. */
  $$(".proof a").forEach((link) => link.addEventListener("click", () => applyFilter({ kind: "all" }, true)));

  /* ---------- Project cards: tilt and screen cycling ---------- */

  const cyclers = [];
  projects.forEach((project) => {
    const cover = $(".cover", project.el);
    const mini = $(".mini", cover);
    const screen = $(".mini-screen", mini);

    if (project.shots.length > 1) {
      const first = $("img", screen);
      const firstSrc = first.getAttribute("src");
      const images = [first];
      project.shots
        .filter((shot) => shot.src !== firstSrc)
        .forEach((shot) => {
          const img = new Image();
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          img.src = shot.src;
          screen.append(img);
          images.push(img);
        });
      first.classList.add("is-on");
      screen.classList.add("has-many");

      const dots = make("div", "cover-dots");
      dots.setAttribute("aria-hidden", "true");
      images.forEach((_, index) => dots.append(make("i", index === 0 ? "is-on" : "")));
      cover.append(dots);

      const cycler = {
        index: 0,
        visible: false,
        hovered: false,
        timer: null,
        advance() {
          images[cycler.index].classList.remove("is-on");
          dots.children[cycler.index].classList.remove("is-on");
          cycler.index = (cycler.index + 1) % images.length;
          images[cycler.index].classList.add("is-on");
          dots.children[cycler.index].classList.add("is-on");
        },
      };
      cyclers.push(cycler);

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          ([entry]) => {
            cycler.visible = entry.isIntersecting;
          },
          { threshold: 0.5 }
        ).observe(cover);
      }

      if (finePointer) {
        project.el.addEventListener("pointerenter", () => {
          if (reduced()) return;
          cycler.hovered = true;
          clearInterval(cycler.timer);
          cycler.timer = setInterval(cycler.advance, 1400);
          setTimeout(() => {
            if (cycler.hovered) cycler.advance();
          }, 250);
        });
        project.el.addEventListener("pointerleave", () => {
          cycler.hovered = false;
          clearInterval(cycler.timer);
        });
      }
    }

    if (finePointer) {
      cover.addEventListener("pointermove", (event) => {
        if (reduced()) return;
        const rect = cover.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        mini.style.setProperty("--rx", (x * 2 - 1).toFixed(3));
        mini.style.setProperty("--ry", (y * 2 - 1).toFixed(3));
        cover.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
        cover.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      });
      cover.addEventListener("pointerleave", () => {
        mini.style.setProperty("--rx", "0");
        mini.style.setProperty("--ry", "0");
      });
    }
  });

  /* One visible card flips to its next screen every few seconds, in turn. */
  let cycleTurn = 0;
  setInterval(() => {
    if (reduced() || document.hidden || dialog.open) return;
    const idle = cyclers.filter((cycler) => cycler.visible && !cycler.hovered);
    if (!idle.length) return;
    cycleTurn = (cycleTurn + 1) % idle.length;
    idle[cycleTurn].advance();
  }, 2400);

  $$(".principles article").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--gx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--gy", `${event.clientY - rect.top}px`);
    });
  });

  /* ---------- The phone ---------- */

  const phone = $("#phone");
  const phoneScreen = $(".d-screen", phone);
  const lock = $(".lock", phone);
  const home = $(".home", phone);
  const appview = $(".appview", phone);
  const appGrid = $("[data-app-grid]", phone);
  const carousel = $("[data-app-carousel]", phone);
  const appDots = $("[data-app-dots]", phone);
  const appLinks = $("[data-app-links]", phone);
  const phoneHint = $("[data-phone-hint]");
  const hints = {
    locked: "It works. Swipe up, or tap, to unlock.",
    home: "Tap an app. The dock has mail, LinkedIn, my resume, and the terminal.",
    app: "Drag through the screens. The bar at the bottom goes home.",
  };

  let phoneState = "locked";
  let currentApp = null;

  const setPhoneState = (state) => {
    const hadFocus = phone.contains(document.activeElement);
    phoneState = state;
    phone.dataset.state = state;
    lock.inert = state !== "locked";
    home.inert = state !== "home";
    appview.inert = state !== "app";
    if (phoneHint.textContent !== hints[state]) phoneHint.textContent = hints[state];
    return hadFocus;
  };

  const iconButton = (project) => $(`.app-icon[data-app="${project.id}"]`, appGrid);

  const slideIndex = () => {
    const slides = [...carousel.children];
    const center = carousel.scrollLeft + carousel.clientWidth / 2;
    let best = 0;
    let bestDistance = Infinity;
    slides.forEach((slide, index) => {
      const distance = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    return best;
  };

  const updateDots = (index = slideIndex()) => {
    [...appDots.children].forEach((dot, i) => {
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };

  const goToSlide = (index, behavior = scrollBehavior()) => {
    const slides = carousel.children;
    const slide = slides[clamp(index, 0, slides.length - 1)];
    if (!slide) return;
    carousel.scrollTo({ left: slide.offsetLeft - (carousel.clientWidth - slide.offsetWidth) / 2, behavior });
  };

  const buildSlides = (project) => {
    if (!project.shots.length) {
      const figure = make("figure", "slide");
      if (project.mock) {
        const mock = project.mock.cloneNode(true);
        mock.setAttribute("aria-hidden", "true");
        figure.append(mock);
      }
      figure.append(make("figcaption", "slide-note", "Illustration · no public screenshots"));
      return [figure];
    }
    return project.shots.map((shot) => {
      const figure = make("figure", "slide");
      const img = new Image();
      img.alt = shot.alt;
      img.draggable = false;
      img.decoding = "async";
      if (shot.width && shot.height) {
        img.width = Number(shot.width);
        img.height = Number(shot.height);
      }
      img.src = shot.src;
      figure.append(img);
      return figure;
    });
  };

  const openApp = (project) => {
    if (!project) return;
    currentApp = project;

    const tile = $(".tile", iconButton(project));
    const screenRect = phoneScreen.getBoundingClientRect();
    const tileRect = tile.getBoundingClientRect();
    const originX = ((tileRect.left + tileRect.width / 2 - screenRect.left) / screenRect.width) * 100;
    const originY = ((tileRect.top + tileRect.height / 2 - screenRect.top) / screenRect.height) * 100;
    appview.style.setProperty("--ox", `${clamp(originX, 0, 100).toFixed(1)}%`);
    appview.style.setProperty("--oy", `${clamp(originY, 0, 100).toFixed(1)}%`);

    appview.className = `appview ${project.coverClass}`.trim();
    $("[data-app-icon]", appview).replaceChildren(makeIcon(project));
    $("[data-app-name]", appview).textContent = project.name;
    $("[data-app-kind]", appview).textContent = project.kind;

    const slides = buildSlides(project);
    carousel.classList.toggle("is-wide", project.shots.some((shot) => shot.wide));
    carousel.replaceChildren(...slides);
    carousel.scrollLeft = 0;

    appDots.replaceChildren(
      ...slides.map((_, index) => {
        const dot = make("button");
        dot.type = "button";
        dot.setAttribute("aria-label", `Screen ${index + 1} of ${slides.length}`);
        dot.addEventListener("click", () => goToSlide(index));
        return dot;
      })
    );
    appDots.style.visibility = slides.length > 1 ? "" : "hidden";
    updateDots(0);

    if (project.links.length) {
      appLinks.replaceChildren(
        ...project.links.map((link) => {
          const anchor = make("a", "", link.label === "App Store" ? "iOS" : "Android");
          anchor.href = link.href;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          anchor.setAttribute("aria-label", `${project.name} on the ${link.label}`);
          return anchor;
        })
      );
    } else {
      appLinks.replaceChildren();
    }

    const hadFocus = setPhoneState("app");
    if (hadFocus) carousel.focus({ preventScroll: true });
  };

  const closeApp = () => {
    if (phoneState !== "app") return;
    const hadFocus = setPhoneState("home");
    if (hadFocus && currentApp) iconButton(currentApp).focus({ preventScroll: true });
  };

  const unlockPhone = () => {
    if (phoneState !== "locked") return;
    const hadFocus = setPhoneState("home");
    if (hadFocus) {
      const first = $(".app-icon", appGrid);
      if (first) first.focus({ preventScroll: true });
    }
  };

  projects.forEach((project) => {
    const item = make("li");
    const button = make("button", "app-icon");
    button.type = "button";
    button.dataset.app = project.id;
    button.setAttribute("aria-label", `Open ${project.name}`);
    const tile = make("span", "tile");
    tile.append(makeIcon(project));
    const label = make("span", "app-label", project.short);
    label.setAttribute("aria-hidden", "true");
    button.append(tile, label);
    button.addEventListener("click", () => openApp(project));
    item.append(button);
    appGrid.append(item);
  });

  /* Swipe up to unlock. Touch only drags from the handle, so the page can still scroll. */
  let lockDrag = null;
  let lastLockDrag = 0;

  lock.addEventListener("pointerdown", (event) => {
    if (phoneState !== "locked") return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.pointerType !== "mouse" && !event.target.closest("[data-unlock]")) return;
    lockDrag = { id: event.pointerId, startY: event.clientY, distance: 0, active: false };
  });
  lock.addEventListener("pointermove", (event) => {
    if (!lockDrag || event.pointerId !== lockDrag.id) return;
    const distance = Math.max(0, lockDrag.startY - event.clientY);
    if (!lockDrag.active && distance > 6) {
      lockDrag.active = true;
      try {
        lock.setPointerCapture(event.pointerId);
      } catch (error) {
        /* Capture is a nicety; the drag still works without it. */
      }
      lock.classList.add("is-dragging");
    }
    if (!lockDrag.active) return;
    lockDrag.distance = distance;
    lock.style.transform = `translateY(${-distance}px)`;
  });
  const endLockDrag = (event) => {
    if (!lockDrag || event.pointerId !== lockDrag.id) return;
    const { active, distance } = lockDrag;
    lockDrag = null;
    if (!active) return;
    lastLockDrag = performance.now();
    lock.classList.remove("is-dragging");
    lock.style.transform = "";
    if (distance > 56) unlockPhone();
  };
  lock.addEventListener("pointerup", endLockDrag);
  lock.addEventListener("pointercancel", endLockDrag);
  lock.addEventListener(
    "click",
    (event) => {
      /* A drag that ends over a button should not also count as a tap on it. */
      if (performance.now() - lastLockDrag < 350) {
        event.stopPropagation();
        event.preventDefault();
      }
    },
    true
  );
  phone.addEventListener("dragstart", (event) => event.preventDefault());

  $("[data-unlock]", phone).addEventListener("click", unlockPhone);
  $$("[data-open-app]", phone).forEach((button) => {
    button.addEventListener("click", () => openApp(projectById.get(button.dataset.openApp)));
  });
  $("[data-phone-home]", phone).addEventListener("click", closeApp);
  $("[data-app-close]", phone).addEventListener("click", closeApp);
  $("[data-phone-lock]", phone).addEventListener("click", () => setPhoneState("locked"));
  $("[data-app-details]", phone).addEventListener("click", () => openCase(currentApp));
  phone.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && phoneState === "app") {
      event.stopPropagation();
      closeApp();
    }
  });

  /* Carousel: native swipe on touch, drag with a mouse, arrows on a keyboard. */
  let dotsQueued = false;
  carousel.addEventListener(
    "scroll",
    () => {
      if (dotsQueued) return;
      dotsQueued = true;
      requestAnimationFrame(() => {
        dotsQueued = false;
        updateDots();
      });
    },
    { passive: true }
  );
  carousel.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    goToSlide(slideIndex() + (event.key === "ArrowRight" ? 1 : -1));
  });

  let slideDrag = null;
  carousel.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    slideDrag = { id: event.pointerId, startX: event.clientX, startLeft: carousel.scrollLeft, startIndex: slideIndex(), moved: false };
  });
  carousel.addEventListener("pointermove", (event) => {
    if (!slideDrag || event.pointerId !== slideDrag.id) return;
    const delta = event.clientX - slideDrag.startX;
    if (!slideDrag.moved && Math.abs(delta) > 4) {
      slideDrag.moved = true;
      carousel.setPointerCapture(event.pointerId);
      carousel.style.scrollSnapType = "none";
      carousel.style.cursor = "grabbing";
    }
    if (slideDrag.moved) carousel.scrollLeft = slideDrag.startLeft - delta;
  });
  const endSlideDrag = (event) => {
    if (!slideDrag || event.pointerId !== slideDrag.id) return;
    const { moved, startX, startIndex } = slideDrag;
    slideDrag = null;
    if (!moved) return;
    const delta = event.clientX - startX;
    const target = Math.abs(delta) > 36 ? startIndex + (delta < 0 ? 1 : -1) : startIndex;
    carousel.style.cursor = "";
    goToSlide(target);
    setTimeout(() => {
      carousel.style.scrollSnapType = "";
    }, 450);
  };
  carousel.addEventListener("pointerup", endSlideDrag);
  carousel.addEventListener("pointercancel", endSlideDrag);

  /* Hero: cursor glow, phone tilt, chip parallax. */
  const hero = $(".hero");
  const stage = $(".phone-stage");
  if (finePointer) {
    hero.addEventListener("pointermove", (event) => {
      if (reduced()) return;
      const heroRect = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", `${event.clientX - heroRect.left}px`);
      hero.style.setProperty("--my", `${event.clientY - heroRect.top}px`);
      hero.style.setProperty("--spot", "1");

      const rect = phone.getBoundingClientRect();
      const x = clamp((event.clientX - (rect.left + rect.width / 2)) / (window.innerWidth / 2), -1, 1);
      const y = clamp((event.clientY - (rect.top + rect.height / 2)) / (window.innerHeight / 2), -1, 1);
      const overPhone = Boolean(event.target.closest && event.target.closest(".device"));
      phone.style.setProperty("--tx", overPhone ? "0" : x.toFixed(3));
      phone.style.setProperty("--ty", overPhone ? "0" : y.toFixed(3));
      stage.style.setProperty("--px", x.toFixed(3));
      stage.style.setProperty("--py", y.toFixed(3));
    });
    hero.addEventListener("pointerleave", () => {
      hero.style.setProperty("--spot", "0");
      phone.style.setProperty("--tx", "0");
      phone.style.setProperty("--ty", "0");
      stage.style.setProperty("--px", "0");
      stage.style.setProperty("--py", "0");
    });
  }

  /* ---------- Terminal ---------- */

  const termBody = $("[data-term-body]");
  const termLog = $("[data-term-log]");
  const termForm = $("[data-term-form]");
  const termInput = $("#termInput");
  const EMAIL = "ammarmuhammad992@gmail.com";
  const RESUME = "Muhammad_Ammar_Resume.pdf";
  const history = [];
  let historyIndex = 0;

  const span = (text, className) => make("span", className || "", text);
  const pad = (text, width) => text + " ".repeat(Math.max(1, width - text.length));
  const print = (...parts) => {
    const row = make("div");
    row.append(...parts);
    termLog.append(row);
    return row;
  };
  const link = (text, href, external) => {
    const anchor = make("a", "", text);
    anchor.href = href;
    if (external) {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    return anchor;
  };
  const commandLink = (text, command) => {
    const button = make("button", "t-link", text);
    button.type = "button";
    button.addEventListener("click", () => run(command));
    return button;
  };
  const echo = (command) => print(span("ammar@lahore", "tp-user"), " ", span("~/apps", "tp-path"), ` % ${command}`);
  const scrollTerm = () => {
    termBody.scrollTop = termBody.scrollHeight;
  };

  const normalize = (text) => text.toLowerCase().replace(/[^a-z0-9+]/g, "");
  const findProject = (query) => {
    const key = normalize(query);
    if (!key) return null;
    return (
      projects.find((project) => project.slug === key || project.id === key) ||
      projects.find((project) => normalize(project.name).startsWith(key)) ||
      null
    );
  };

  const helpRows = [
    ["whoami", "who you are talking to"],
    ["ls apps", "all thirteen products"],
    ["open <app>", "open a project, e.g. open pando"],
    ["flutter doctor", "the stack, checked"],
    ["experience", "roles and dates"],
    ["contact", "email, phone, LinkedIn"],
    ["resume", "download the PDF"],
    ["hire", "start an email to me"],
    ["theme", "switch between dark and light"],
    ["clear", "clear the screen"],
  ];

  const doctorRows = [
    ["Flutter", "Dart · Riverpod, Bloc, Provider"],
    ["React Native", "TypeScript · Redux, Zustand, Context"],
    ["iOS toolchain", "Swift, SwiftUI, UIKit, Combine, Core Data"],
    ["Firebase", "Authentication, Cloud Messaging, Crashlytics"],
    ["Architecture", "Clean Architecture, MVVM"],
    ["Tooling", "Xcode, Android Studio, Git, Docker, GitHub Actions"],
    ["Backend & APIs", "Node.js, Django, Python, REST"],
  ];

  const showContact = () => {
    print(span(pad("email", 10), "t-dim"), link(EMAIL, `mailto:${EMAIL}`));
    print(span(pad("phone", 10), "t-dim"), link("(+92) 322 625 8404", "tel:+923226258404"));
    print(span(pad("linkedin", 10), "t-dim"), link("linkedin.com/in/mammar2826", "https://linkedin.com/in/mammar2826/", true));
    print(span(pad("based in", 10), "t-dim"), "Lahore, Pakistan");
  };

  const showExperience = () => {
    roleItems.forEach((item) => {
      const when = $(".role-when strong", item).textContent.trim();
      const title = $(".role-title", item).textContent.trim();
      const company = $(".role-company", item).textContent.trim();
      print(span(pad(when, 28), "t-dim"), span(title, "t-strong"), span(` · ${company}`, "t-accent"));
    });
  };

  const showDoctor = () => {
    print("Doctor summary (to see every project, run ", commandLink("ls apps", "ls apps"), "):");
    doctorRows.forEach(([name, detail]) => print(span("[✓] ", "t-ok"), span(name, "t-strong"), span(` (${detail})`, "t-dim")));
    print(span("• No issues found!", "t-ok"));
  };

  const commands = {
    help() {
      helpRows.forEach(([name, description]) => print("  ", span(pad(name, 17), "t-accent"), span(description, "t-dim")));
    },
    whoami() {
      print(span("Muhammad Ammar", "t-strong"), " — Staff Mobile Engineer at AlhadiTech");
      print(span("Lahore, Pakistan · 4+ years · Flutter, React Native, SwiftUI", "t-dim"));
    },
    ls(args) {
      if (args.length && normalize(args[0]) !== "apps") {
        print(span(`ls: ${args[0]}: No such file or directory`, "t-err"));
        print(span("There is one folder here. Try ls apps.", "t-dim"));
        return;
      }
      projects.forEach((project) => {
        print(commandLink(project.slug, `open ${project.slug}`), " ".repeat(Math.max(1, 11 - project.slug.length)), span(pad(project.name, 30)), span(project.kind, "t-dim"));
      });
      print(span(`${projects.length} apps. Run open <app>, or pick a name above.`, "t-dim"));
    },
    open(args) {
      if (!args.length) {
        print(span("usage: open <app>   e.g. open pando", "t-dim"));
        return;
      }
      const project = findProject(args.join(" "));
      if (!project) {
        print(span(`open: no app named "${args.join(" ")}"`, "t-err"));
        print(span("Run ls apps to see the names.", "t-dim"));
        return;
      }
      print(span(`Opening ${project.name}…`, "t-ok"));
      openCase(project);
    },
    flutter(args) {
      if (normalize(args[0] || "") !== "doctor") {
        print(span("Only flutter doctor is wired up here.", "t-dim"));
        return;
      }
      showDoctor();
    },
    experience: showExperience,
    contact: showContact,
    cat(args) {
      const target = normalize(args[0] || "");
      if (target === "contact") showContact();
      else if (target === "experience") showExperience();
      else if (target === "stack") showDoctor();
      else print(span(`cat: ${args[0] || ""}: No such file. Try cat contact, cat experience, or cat stack.`, "t-err"));
    },
    resume() {
      print(span(`Downloading ${RESUME}…`, "t-ok"));
      const anchor = make("a");
      anchor.href = RESUME;
      anchor.download = "";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
    },
    hire() {
      print(span("Good call. Opening your mail client…", "t-ok"));
      print(span("If nothing opens, write to ", "t-dim"), link(EMAIL, `mailto:${EMAIL}`));
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Mobile engineering role")}`;
    },
    theme(args) {
      const wanted = normalize(args[0] || "");
      const next = wanted === "light" || wanted === "dark" ? wanted : currentTheme() === "dark" ? "light" : "dark";
      setTheme(next);
      print(span(`Theme set to ${next}.`, "t-ok"));
    },
    sudo(args) {
      if (!args.length) {
        print(span("usage: sudo <command>", "t-dim"));
        return;
      }
      print(span("[sudo] password for recruiter: ", "t-dim"), "********");
      execute(args.join(" "));
    },
    pwd() {
      print("/Users/ammar/apps");
    },
    date() {
      print(`${dateFormat.format(new Date())}, ${timeFormat.format(new Date())} in Lahore`);
    },
    echo(args) {
      print(args.join(" "));
    },
    clear() {
      termLog.replaceChildren();
    },
  };
  const aliases = { cv: "resume", apps: "ls apps", stack: "flutter doctor", skills: "flutter doctor", doctor: "flutter doctor", email: "contact", roles: "experience", "?": "help" };

  function execute(input) {
    const expanded = Object.prototype.hasOwnProperty.call(aliases, input.toLowerCase()) ? aliases[input.toLowerCase()] : input;
    const [name, ...args] = expanded.split(/\s+/);
    const key = name.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(commands, key)) {
      commands[key](args);
    } else {
      print(span(`zsh: command not found: ${name}`, "t-err"));
      print(span("Type help to see what works.", "t-dim"));
    }
  }

  function run(raw) {
    const input = raw.trim();
    echo(input);
    if (input) {
      if (history[history.length - 1] !== input) history.push(input);
      historyIndex = history.length;
      execute(input);
    }
    scrollTerm();
  }

  const completions = () => [
    ...Object.keys(commands).filter((name) => !["sudo", "pwd", "date", "echo", "cat"].includes(name)),
    "ls apps",
    "flutter doctor",
    ...projects.map((project) => `open ${project.slug}`),
  ];

  termForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = termInput.value;
    termInput.value = "";
    run(value);
  });

  termInput.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (!history.length) return;
      event.preventDefault();
      historyIndex = clamp(historyIndex + (event.key === "ArrowUp" ? -1 : 1), 0, history.length);
      termInput.value = history[historyIndex] || "";
      requestAnimationFrame(() => termInput.setSelectionRange(termInput.value.length, termInput.value.length));
    } else if (event.key === "Tab" && termInput.value.trim()) {
      const typed = termInput.value.toLowerCase();
      const matches = completions().filter((candidate) => candidate.startsWith(typed) && candidate !== typed);
      if (!matches.length) return;
      event.preventDefault();
      if (matches.length === 1) {
        termInput.value = matches[0];
      } else {
        let prefix = matches[0];
        matches.forEach((candidate) => {
          while (!candidate.startsWith(prefix)) prefix = prefix.slice(0, -1);
        });
        if (prefix.length > typed.length) {
          termInput.value = prefix;
        } else {
          echo(termInput.value);
          print(span(matches.join("   "), "t-dim"));
          scrollTerm();
        }
      }
    } else if (event.key.toLowerCase() === "l" && event.ctrlKey) {
      event.preventDefault();
      commands.clear();
    }
  });

  termBody.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) return;
    if (String(window.getSelection())) return;
    termInput.focus({ preventScroll: true });
  });

  $$("[data-cmd]").forEach((chip) => {
    chip.addEventListener("click", () => run(chip.dataset.cmd));
  });

  print(span(`Last login: ${dateFormat.format(new Date())} on ttys001`, "t-dim"));
  echo("whoami");
  commands.whoami();
  print(span("Type help, or pick a command below.", "t-dim"));

  /* ---------- Experience ---------- */

  const rolesToggle = $("[data-roles-toggle]");
  const roleDetails = $$("details", rolesList);
  const syncRolesToggle = () => {
    const allOpen = roleDetails.every((details) => details.open);
    rolesToggle.textContent = allOpen ? "Collapse all" : "Expand all";
    rolesToggle.setAttribute("aria-expanded", String(allOpen));
  };
  rolesToggle.addEventListener("click", () => {
    const open = !roleDetails.every((details) => details.open);
    roleDetails.forEach((details) => {
      details.open = open;
    });
  });
  roleDetails.forEach((details) => {
    details.addEventListener("toggle", () => {
      syncRolesToggle();
      queueScroll();
    });
  });
  syncRolesToggle();

  /* Pull the measurable results forward in each bullet. */
  const numberPattern = /(\d+(?:\.\d+)?%|\d{1,3}(?:,\d{3})+\+?|\d+\+|\d\.\d-star)/g;
  $$(".role-list li", rolesList).forEach((item) => {
    const parts = item.textContent.split(numberPattern);
    if (parts.length < 2) return;
    item.replaceChildren(...parts.map((part, index) => (index % 2 ? make("span", "num", part) : part)));
  });

  /* ---------- Skills that link back to the work ---------- */

  $$("[data-skills] .tags li").forEach((item) => {
    const label = item.textContent.trim();
    const key = label.toLowerCase();
    const total = projects.filter((project) => project.tech.has(key)).length;
    if (!total) return;
    const button = make("button", "tag-btn", label);
    button.type = "button";
    button.setAttribute("aria-label", `${label}: show ${total} project${total === 1 ? "" : "s"}`);
    const badge = make("i", "", String(total));
    badge.setAttribute("aria-hidden", "true");
    button.append(badge);
    button.addEventListener("click", () => filterAndGo({ kind: "tech", key, label }));
    item.classList.add("has-btn");
    item.replaceChildren(button);
  });

  /* ---------- Copy email ---------- */

  $$("[data-copy]").forEach((button) => {
    const label = $("[data-copy-label]", button);
    const idleText = label.textContent;
    let resetTimer = null;
    button.addEventListener("click", async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        copied = true;
      } catch (error) {
        const field = make("textarea");
        field.value = button.dataset.copy;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.append(field);
        field.select();
        try {
          copied = document.execCommand("copy");
        } catch (fallbackError) {
          copied = false;
        }
        field.remove();
      }
      label.textContent = copied ? "Copied" : "Select and copy it";
      button.classList.toggle("is-done", copied);
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        label.textContent = idleText;
        button.classList.remove("is-done");
      }, 2000);
    });
  });

  /* ---------- Start ---------- */

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      closeNav();
      navToggle.focus();
    }
  });

  setPhoneState("locked");
  onScroll();
})();
