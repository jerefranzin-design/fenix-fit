(() => {
  const WA = "5512982243757";
  const WA_TEXT = "Olá! Vim pelo site e quero saber mais sobre a Fênix Fit.";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  $$("[data-wa]").forEach((a) => {
    a.href = `https://wa.me/${WA}?text=${encodeURIComponent(a.dataset.waText || WA_TEXT)}`;
    a.target = "_blank";
    a.rel = "noopener";
  });
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  requestAnimationFrame(() => setTimeout(() => document.body.classList.add("is-ready"), 120));

  // Menu
  const nav = $(".nav"), burger = $(".nav__burger");
  burger.addEventListener("click", () => burger.setAttribute("aria-expanded", nav.classList.toggle("is-open")));
  $$(".nav__mobile a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("is-open")));

  // Manifesto: quebra em palavras que "acendem" com a rolagem
  const burn = $("[data-burn]");
  const hot = new Set(["cinza", "levantar", "forte.", "recomeçar,"]);
  if (burn) {
    burn.innerHTML = burn.textContent.trim().split(/\s+/)
      .map((w) => `<span class="wd${hot.has(w.toLowerCase()) ? " is-hot" : ""}">${w}</span>`).join(" ");
  }
  const words = $$(".manifesto .wd");

  // Entradas
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    $$("[data-count]", e.target).forEach(countUp);
    io.unobserve(e.target);
  }), { threshold: 0.2, rootMargin: "0px 0px -6% 0px" });
  $$(".rv, .clock").forEach((el) => {
    const sib = [...el.parentElement.children].filter((s) => s.classList.contains("rv"));
    const i = sib.indexOf(el);
    if (i > 0) el.style.setProperty("--d", `${Math.min(i, 6) * 0.07}s`);
    io.observe(el);
  });

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = 1;
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
    const fmt = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (reduce) return (el.textContent = fmt(to));
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1600);
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Rolagem
  let tick = false;
  function onScroll() {
    nav.classList.toggle("is-solid", scrollY > 30);
    if (words.length) {
      const r = burn.getBoundingClientRect();
      const p = reduce ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => {
        w.classList.toggle("on", i < n);
        w.classList.toggle("hot", i < n && w.classList.contains("is-hot"));
      });
    }
    tick = false;
  }
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Botões magnéticos
  if (!reduce && matchMedia("(hover: hover)").matches) {
    $$(".magnet").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      b.addEventListener("pointerleave", () => (b.style.transform = ""));
    });
  }

  // Brasas subindo
  const cv = $(".embers");
  if (cv && !reduce) {
    const ctx = cv.getContext("2d");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let W, H, parts = [], visible = true;
    const spawn = (anywhere) => ({
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 10,
      r: Math.random() * 2 + 0.4,
      vy: -(Math.random() * 0.9 + 0.3),
      sway: Math.random() * Math.PI * 2,
      life: 0,
      max: Math.random() * 400 + 260,
      hue: Math.random() * 10 + 12,
    });
    const size = () => {
      W = cv.offsetWidth; H = cv.offsetHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: Math.round(W / 14) }, () => spawn(true));
    };
    size();
    addEventListener("resize", size);
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv);
    const draw = () => {
      if (visible) {
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = "lighter";
        parts.forEach((p, i) => {
          p.life++; p.sway += 0.02;
          p.y += p.vy; p.x += Math.sin(p.sway) * 0.4;
          const a = Math.max(0, 1 - p.life / p.max) * Math.min(1, (H - p.y) / 200 + 0.2);
          if (a <= 0 || p.y < -10) { parts[i] = spawn(false); return; }
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          g.addColorStop(0, `hsla(${p.hue},100%,65%,${a})`);
          g.addColorStop(1, `hsla(${p.hue},100%,50%,0)`);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalCompositeOperation = "source-over";
      }
      requestAnimationFrame(draw);
    };
    draw();
  }

  // Horário (fuso de Jacareí): hoje, aberto agora e linha do "agora"
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", minute: "numeric", hour12: false })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  const h = (+parts.hour % 24) + +parts.minute / 60;
  const sched = { 1: [5, 22], 2: [5, 22], 3: [5, 22], 4: [5, 22], 5: [5, 22], 6: [8, 13] };
  const open = sched[day] && h >= sched[day][0] && h < sched[day][1];
  $$(`.day[data-d="${day}"]`).forEach((d) => d.classList.add("today"));
  const clock = $("[data-clock]");
  if (clock) {
    clock.style.setProperty("--now", (h / 24).toFixed(4));
    const today = $(".day.today", clock), line = $(".clock__now", clock);
    if (today && line) {
      // a linha do "agora" fica só na faixa do dia de hoje
      const place = () => {
        const cr = clock.getBoundingClientRect(), tr = today.getBoundingClientRect();
        line.style.top = `${tr.top - cr.top + 4}px`;
        line.style.bottom = `${cr.bottom - tr.bottom + 4}px`;
      };
      place();
      addEventListener("resize", place);
    }
  }
  const st = $("[data-status]");
  if (st) {
    st.textContent = open ? "● Aberto agora" : "● Fechado agora";
    if (open) st.classList.add("is-open");
  }
  const ho = $("[data-open]");
  if (ho && open) { ho.textContent = "Aberto agora"; ho.classList.add("is-open"); }
})();
