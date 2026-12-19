/* ============ CUPID — interactions ============ */
(function () {
  "use strict";

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const config = (window.Cupid && window.Cupid.config) || {};

  /* ---------- navbar scroll state ---------- */
  const navbar = $("#navbar");
  const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const hamburger = $("#hamburger");
  const navLinks = $("#navLinks");
  hamburger.addEventListener("click", () => {
    hamburger.classList.toggle("active");
    navLinks.classList.toggle("open");
    document.body.style.overflow = navLinks.classList.contains("open") ? "hidden" : "";
  });
  $$("#navLinks > a").forEach((a) =>
    a.addEventListener("click", () => {
      hamburger.classList.remove("active");
      navLinks.classList.remove("open");
      document.body.style.overflow = "";
    })
  );

  /* ---------- language dropdown ---------- */
  const langDrop = $(".lang-drop");
  const langBtn = $("#langBtn");
  langBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = langDrop.classList.toggle("open");
    langBtn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", () => langDrop.classList.remove("open"));

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("visible");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });

  /* ---------- environment badge (non-production only) ---------- */
  const envBadge = $("#envBadge");
  if (envBadge && config.environment && config.environment !== "production") {
    envBadge.textContent = config.environment === "staging" ? "Staging" : "Development";
    envBadge.hidden = false;
  }

  /* ---------- toast helper ---------- */
  const toastEl = document.createElement("div");
  toastEl.className = "toast";
  document.body.appendChild(toastEl);
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  /* ---------- auth modal ---------- */
  const authModal = $("#authModal");
  const openAuth = (tab) => {
    authModal.hidden = false;
    requestAnimationFrame(() => authModal.classList.add("show"));
    document.body.style.overflow = "hidden";
    setTab(tab || "login");
  };
  const closeAuth = () => {
    authModal.classList.remove("show");
    document.body.style.overflow = "";
    setTimeout(() => (authModal.hidden = true), 300);
  };
  $$(".login-open").forEach((b) => b.addEventListener("click", () => openAuth("login")));
  $$(".signup-open").forEach((b) => b.addEventListener("click", () => openAuth("signup")));
  $("#authClose").addEventListener("click", closeAuth);
  authModal.addEventListener("click", (e) => {
    if (e.target === authModal) closeAuth();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAuth();
      closeMatch();
    }
  });

  const authTitle = $("#authTitle");
  function setTab(tab) {
    $$(".auth-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
    authTitle.textContent = tab === "login" ? "Log in to Cupid" : "Create your account";
  }
  $$(".auth-tab").forEach((t) => t.addEventListener("click", () => setTab(t.dataset.tab)));

  /* identity chips (single-select per group) */
  $$(".chip-group").forEach((group) => {
    $$(".chip", group).forEach((chip) =>
      chip.addEventListener("click", () => {
        $$(".chip", group).forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
      })
    );
  });

  $("#authForm").addEventListener("submit", (e) => {
    e.preventDefault();
    closeAuth();
    toast("This is a UI demo — but looking good! ✨");
    e.target.reset();
  });
  $$(".social-btn").forEach((b) =>
    b.addEventListener("click", () => {
      closeAuth();
      toast("Social sign-in is disabled in this demo");
    })
  );
  $(".trouble").addEventListener("click", () => toast("We'd email you a magic link ✉️"));

  /* ---------- cookie banner ---------- */
  const cookie = $("#cookieBanner");
  if (!localStorage.getItem("cupid-cookies")) {
    setTimeout(() => {
      cookie.hidden = false;
      requestAnimationFrame(() => cookie.classList.add("show"));
    }, 1400);
  }
  const dismissCookie = () => {
    cookie.classList.remove("show");
    localStorage.setItem("cupid-cookies", "1");
    setTimeout(() => (cookie.hidden = true), 550);
  };
  $("#cookieAccept").addEventListener("click", () => {
    dismissCookie();
    toast("Preferences saved");
  });
  $("#cookieClose").addEventListener("click", dismissCookie);

  /* ---------- match overlay ---------- */
  const matchOverlay = $("#matchOverlay");
  const matchImg = $("#matchImg");
  const matchSub = $("#matchSub");
  function openMatch(name, photo, pronouns) {
    matchImg.src = photo;
    matchSub.textContent = pronouns
      ? `You and ${name} (${pronouns}) liked each other`
      : `You and ${name} liked each other`;
    matchOverlay.hidden = false;
    requestAnimationFrame(() => matchOverlay.classList.add("show"));
  }
  function closeMatch() {
    matchOverlay.classList.remove("show");
    setTimeout(() => (matchOverlay.hidden = true), 400);
  }
  $("#matchKeep").addEventListener("click", closeMatch);
  $("#matchMsg").addEventListener("click", () => {
    closeMatch();
    toast("Say hi — it starts with a spark 🔥");
  });

  /* ---------- swipe deck ---------- */
  const deck = $("#deck");
  const cards = $$(".swipe-card", deck);
  const history = [];
  let top = cards[cards.length - 1];
  let zIndex = 10;

  function layout() {
    const visible = cards.filter((c) => !c.dataset.gone);
    visible.forEach((c, i) => {
      const depth = visible.length - 1 - i; // 0 = top
      c.style.zIndex = String(zIndex - depth);
      if (c === top && c.dataset.dragging !== "1" && !c.dataset.anim) {
        c.style.transform = "translate(0,0) rotate(0deg)";
      } else if (c !== top && !c.dataset.anim) {
        const y = depth * 10;
        const s = 1 - depth * 0.045;
        c.style.transform = `translate(0,${y}px) scale(${s})`;
        c.style.filter = `brightness(${1 - depth * 0.12})`;
      }
    });
    top = visible[visible.length - 1];
    if (top) top.style.filter = "none";
  }
  layout();

  function stampsFor(card, x, y) {
    const like = card.querySelector(".stamp-like");
    const nope = card.querySelector(".stamp-nope");
    const sup = card.querySelector(".stamp-super");
    like.style.opacity = String(Math.min(Math.max(x / 110, 0), 1));
    nope.style.opacity = String(Math.min(Math.max(-x / 110, 0), 1));
    sup.style.opacity = String(Math.min(Math.max(-y / 110, 0), 1));
  }

  function fly(card, dir) {
    // dir: 1 like, -1 nope, 2 super, -2 rewind-back
    card.dataset.anim = "1";
    const x = dir === 1 ? 720 : dir === -1 ? -720 : 0;
    const y = dir === 2 ? -760 : dir === -2 ? 0 : 0;
    const rot = dir === 1 ? 28 : dir === -1 ? -28 : 0;
    card.style.transition = "transform .55s cubic-bezier(.3,.7,.3,1), opacity .55s ease";
    card.style.transform = `translate(${x}px,${y}px) rotate(${rot}deg)`;
    card.style.opacity = "0";
    stampsFor(card, 0, 0);

    if (dir === -2) {
      // coming back
      card.dataset.gone = "";
      card.style.opacity = "0";
      card.style.transform = "translate(-60px,20px) rotate(-14deg)";
      requestAnimationFrame(() => {
        card.style.opacity = "1";
        card.style.transform = "translate(0,0) rotate(0deg)";
        setTimeout(() => {
          delete card.dataset.anim;
          layout();
        }, 560);
      });
      return;
    }

    card.dataset.gone = "1";
    setTimeout(() => {
      card.style.transition = "";
      card.style.opacity = "0";
      delete card.dataset.anim;
      layout();
    }, 560);

    if (dir === 1 || dir === 2) {
      const name = card.dataset.name;
      const photo = card.querySelector("img").getAttribute("src");
      const pronouns = card.dataset.pronouns;
      if (Math.random() < 0.6) {
        setTimeout(() => openMatch(name, photo, pronouns), 420);
      } else {
        setTimeout(() => toast(`You liked ${name} 💘`), 350);
      }
    }
    if (dir === -1) {
      setTimeout(() => toast("Passed"), 300);
    }
  }

  function swipeTop(dir) {
    if (!top) {
      // reset deck
      cards.forEach((c) => {
        delete c.dataset.gone;
        c.style.opacity = "1";
      });
      layout();
      toast("Deck reloaded ✨");
      return;
    }
    const card = top;
    history.push(card);
    top = null;
    fly(card, dir);
  }

  /* pointer drag */
  let dragging = null,
    startX = 0,
    startY = 0,
    curX = 0,
    curY = 0;

  function onDown(e) {
    const card = e.target.closest(".swipe-card");
    if (!card || card !== top || card.dataset.anim) return;
    dragging = card;
    card.dataset.dragging = "1";
    card.style.transition = "none";
    const p = e.touches ? e.touches[0] : e;
    startX = p.clientX;
    startY = p.clientY;
    curX = curY = 0;
    card.setPointerCapture && e.pointerId != null && card.setPointerCapture(e.pointerId);
  }

  function onMove(e) {
    if (!dragging) return;
    const p = e.touches ? e.touches[0] : e;
    curX = p.clientX - startX;
    curY = p.clientY - startY;
    const rot = curX / 16;
    dragging.style.transform = `translate(${curX}px,${curY}px) rotate(${rot}deg)`;
    stampsFor(dragging, curX, curY);
    e.preventDefault();
  }

  function onUp() {
    if (!dragging) return;
    const card = dragging;
    dragging = null;
    delete card.dataset.dragging;

    if (curY < -110 && Math.abs(curX) < 110) {
      history.push(card);
      top = null;
      fly(card, 2);
      return;
    }
    if (curX > 110) {
      history.push(card);
      top = null;
      fly(card, 1);
      return;
    }
    if (curX < -110) {
      history.push(card);
      top = null;
      fly(card, -1);
      return;
    }
    // snap back
    card.style.transition = "transform .5s cubic-bezier(.22,1.2,.35,1)";
    card.style.transform = "translate(0,0) rotate(0deg)";
    stampsFor(card, 0, 0);
  }

  deck.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  $("#btnLike").addEventListener("click", () => swipeTop(1));
  $("#btnNope").addEventListener("click", () => swipeTop(-1));
  $("#btnSuper").addEventListener("click", () => swipeTop(2));
  $("#btnBoost").addEventListener("click", () => {
    toast("You're on fire — profile boosted for 30 min 🔥");
    const s = $(".swipe-stage");
    s.animate(
      [{ transform: "scale(1)" }, { transform: "scale(1.02)" }, { transform: "scale(1)" }],
      { duration: 420, easing: "ease-out" }
    );
  });
  $("#btnRewind").addEventListener("click", () => {
    const card = history.pop();
    if (!card) return toast("Nothing to rewind");
    top = card;
    fly(card, -2);
  });

  /* ---------- parallax hero mini cards ---------- */
  const hero = $(".hero");
  const minis = $$(".mini-card");
  hero.addEventListener("mousemove", (e) => {
    const rx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ry = (e.clientY / window.innerHeight - 0.5) * 2;
    minis.forEach((m, i) => {
      const f = (i + 1) * 8;
      m.style.marginLeft = `${-rx * f}px`;
      m.style.marginTop = `${-ry * f}px`;
    });
  });

  /* ---------- smooth anchor offset ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length > 1) {
        const t = document.querySelector(id);
        if (t) {
          e.preventDefault();
          window.scrollTo({ top: t.offsetTop - 70, behavior: "smooth" });
        }
      }
    });
  });
})();
