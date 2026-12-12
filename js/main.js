let WHATSAPP_NUM = "201133509264";
const waLink = (m) => "https://wa.me/" + WHATSAPP_NUM + "?text=" + encodeURIComponent(m);

const esc = (s) =>
  String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

function bindWhatsAppLinks(promoMsg) {
  const wf = document.getElementById("wf");
  const wb = document.getElementById("wb");
  const xmasCta = document.getElementById("xmas-cta");
  const defaultMsg = waLink("مرحباً رواية، عايز أستفسر عن المنتجات");
  if (wf) wf.href = defaultMsg;
  if (wb) wb.href = defaultMsg;
  if (xmasCta) xmasCta.href = waLink(promoMsg || "مرحباً رواية، عايز أستفسر عن عرض الكريسماس 🎅🎄");

  document.querySelectorAll(".ord").forEach((a) => {
    a.href = waLink("مرحباً رواية، عايز أطلب: " + a.dataset.p);
    a.target = "_blank";
    a.rel = "noopener";
  });
}

function bindReveal(scope) {
  const rvEls = (scope || document).querySelectorAll(".rv:not(.on)");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    rvEls.forEach((e) => e.classList.add("on"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((x) => {
        if (x.isIntersecting) {
          x.target.classList.add("on");
          io.unobserve(x.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  rvEls.forEach((e, i) => {
    e.style.transitionDelay = (i % 3) * 0.08 + "s";
    io.observe(e);
  });
}

function bindCardTilt(scope) {
  if (!finePointer || reducedMotion) return;
  (scope || document).querySelectorAll(".card").forEach((c) => {
    if (c.dataset.tiltBound) return;
    c.dataset.tiltBound = "1";
    let rect = null;
    let rafId = 0;
    let tx = 0;
    let ty = 0;

    c.addEventListener("mouseenter", () => {
      rect = c.getBoundingClientRect();
    });

    c.addEventListener(
      "mousemove",
      (e) => {
        if (!rect) rect = c.getBoundingClientRect();
        tx = (e.clientX - rect.left) / rect.width - 0.5;
        ty = (e.clientY - rect.top) / rect.height - 0.5;
        if (!rafId) {
          rafId = requestAnimationFrame(() => {
            c.style.transform = `rotateY(${tx * 16}deg) rotateX(${-ty * 16}deg) scale(1.02)`;
            rafId = 0;
          });
        }
      },
      { passive: true }
    );

    c.addEventListener("mouseleave", () => {
      rect = null;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      c.style.transform = "";
    });
  });
}

function renderSiteData(data) {
  if (!data) return;

  if (data.whatsapp) WHATSAPP_NUM = String(data.whatsapp).replace(/\D/g, "");
  const phoneEl = document.getElementById("display-phone");
  if (phoneEl && data.displayPhone) phoneEl.textContent = data.displayPhone;

  // Promo / Christmas section
  const promo = data.promo || {};
  const promoOn = promo.enabled !== false;
  document.body.classList.toggle("xmas-on", promoOn && promo.christmasTheme !== false);

  const toggleEl = (id, show) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("hidden", !show);
  };
  toggleEl("xmas", promoOn);
  toggleEl("xmas-nav", promoOn);
  toggleEl("hero-xmas-pill", promoOn);
  toggleEl("hero-xmas-btn", promoOn);

  if (promoOn) {
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };
    setText("xmas-badge", promo.badge);
    setText("hero-xmas-pill", promo.badge);
    setText("xmas-title", promo.title);
    setText("xmas-sub", promo.subtitle);
    setText("xmas-deal", promo.discountText);
    setText("xmas-cta", promo.ctaText);
  }

  // Products grid
  const grid = document.getElementById("products-grid");
  if (grid && Array.isArray(data.products) && data.products.length > 0) {
    grid.innerHTML = data.products
      .map((p) => {
        const hasFlip = Boolean(p.imageBack);
        const tagHtml = p.tag
          ? `<span class="tag${p.featured ? " tag-xmas" : ""}">${esc(p.tag)}</span>`
          : "";
        const imgsHtml = hasFlip
          ? `<img class="f" src="${esc(p.image)}" alt="${esc(p.title)}" width="600" height="600" loading="lazy" decoding="async"><img class="f b" src="${esc(p.imageBack)}" alt="${esc(p.title)}" width="600" height="600" loading="lazy" decoding="async">`
          : `<img src="${esc(p.image)}" alt="${esc(p.title)}" width="600" height="600" loading="lazy" decoding="async">`;
        const priceHtml =
          p.price || p.oldPrice
            ? `<div class="price-row">${p.price ? `<span class="price">${esc(p.price)}</span>` : ""}${p.oldPrice ? `<span class="old-price">${esc(p.oldPrice)}</span>` : ""}</div>`
            : "";

        return `<div class="card rv${p.featured ? " featured" : ""}">
          <div class="pic${hasFlip ? " flip" : ""}">${tagHtml}${imgsHtml}</div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.description)}</p>
          ${priceHtml}
          <a class="ord" data-p="${esc(p.title)}">اطلب الآن</a>
        </div>`;
      })
      .join("");

    bindReveal(grid);
    bindCardTilt(grid);
  }

  bindWhatsAppLinks(promo.whatsappMessage);
}

// Initial bindings for static fallback
bindWhatsAppLinks();
bindReveal();
bindCardTilt();

// Load live catalog from data/site-data.json
fetch("data/site-data.json?v=" + Date.now())
  .then((r) => (r.ok ? r.json() : null))
  .then((data) => {
    if (data) renderSiteData(data);
  })
  .catch(() => {});

// Three.js hero (pauses when off-screen or tab hidden, capped pixel ratio)
try {
  if (typeof THREE !== "undefined") {
    const cv = document.getElementById("c");
    const hero = document.querySelector(".hero");
    const isMobile = window.innerWidth < 768;

    const R = new THREE.WebGLRenderer({
      canvas: cv,
      alpha: true,
      antialias: !isMobile,
      powerPreference: "low-power",
    });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5));

    const S = new THREE.Scene();
    const C = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    C.position.z = 9;

    S.add(new THREE.AmbientLight(0xffffff, 0.7));
    const L = new THREE.PointLight(0xffc61a, 1.4, 50);
    L.position.set(5, 5, 8);
    S.add(L);

    const Y = new THREE.MeshStandardMaterial({ color: 0xffc61a, metalness: 0.4, roughness: 0.3 });
    const Ytr = new THREE.MeshStandardMaterial({
      color: 0xffc61a,
      metalness: 0.4,
      roughness: 0.3,
      transparent: true,
      opacity: 0.22,
    });
    const K = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, metalness: 0.5, roughness: 0.25 });
    const Wt = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
    const Br = new THREE.MeshStandardMaterial({ color: 0x5a3220, roughness: 0.5 });

    const G = [];
    const add = (o, x, y, z, s) => {
      o.position.set(x, y, z);
      o.scale.setScalar(s);
      o.userData = { y0: y, p: Math.random() * 6 };
      S.add(o);
      G.push(o);
    };

    // Mug
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 20), K));
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.1, 10, 18), K);
    h.position.x = 0.95;
    m.add(h);
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 8, 22), Y);
    st.rotation.x = Math.PI / 2;
    st.position.y = 0.3;
    m.add(st);
    add(m, -4.2, 1.4, 0, 1.1);

    // Frame
    const f = new THREE.Group();
    f.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2, 0.15), Br));
    f.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.7, 0.18), Wt));
    const fd = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), Y);
    fd.position.z = 0.1;
    f.add(fd);
    add(f, 4.3, 1.2, 0, 1.1);

    // Pillow
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 0.5, 2, 2, 1), Wt);
    add(p, -3.6, -2.2, 1, 1);

    // Necklace pendant
    const n = new THREE.Group();
    n.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 20), K));
    n.add(new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 22), Y));
    add(n, 3.8, -2.1, 1, 1.2);

    // Aperture
    const a = new THREE.Group();
    a.add(new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.18, 10, 32), Ytr));
    const bladeGeo = new THREE.BoxGeometry(0.2, 1.1, 0.1);
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(bladeGeo, Ytr);
      b.position.set(Math.cos(i * 0.785) * 0.75, Math.sin(i * 0.785) * 0.75, 0);
      b.rotation.z = i * 0.785 + 0.4;
      a.add(b);
    }
    add(a, 0, 0, -3, 1.6);

    let mx = 0;
    let my = 0;
    let heroVisible = true;
    let rafId = 0;

    if (finePointer && !reducedMotion) {
      window.addEventListener(
        "mousemove",
        (e) => {
          if (!heroVisible) return;
          mx = e.clientX / window.innerWidth - 0.5;
          my = e.clientY / window.innerHeight - 0.5;
        },
        { passive: true }
      );
    }

    const rs = () => {
      const w = cv.clientWidth || window.innerWidth;
      const h = cv.clientHeight || window.innerHeight;
      R.setSize(w, h, false);
      C.aspect = w / h;
      C.updateProjectionMatrix();
      const hh = 4.2;
      const hw = (hh * w) / h;
      const s = Math.max(0.55, Math.min(1.1, hw / 6));
      const P = w / h < 0.9;
      const layout = P
        ? [
            [-1.4, -3, 0.75],
            [1.4, -2.9, 0.75],
            [-1.8, 2.1, 0.55],
            [1.8, 2.1, 0.55],
            [0, 3.3, 0.6],
          ]
        : [
            [-0.7 * hw, 0.45 * hh, 0.85 * s],
            [0.7 * hw, 0.4 * hh, 0.85 * s],
            [-0.6 * hw, -0.55 * hh, 0.8 * s],
            [0.6 * hw, -0.55 * hh, 0.9 * s],
            [0, 0, 1.1 * s],
          ];
      G.forEach((o, i) => {
        o.position.x = layout[i][0];
        o.userData.y0 = layout[i][1];
        o.scale.setScalar(layout[i][2]);
      });
      a.position.z = P ? -2 : -3;
      if (reducedMotion) R.render(S, C);
    };

    rs();

    let resizeTimer = 0;
    window.addEventListener(
      "resize",
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(rs, 120);
      },
      { passive: true }
    );

    const t0 = performance.now();
    const renderFrame = (now) => {
      const t = (now - t0) / 1000;
      G.forEach((o, i) => {
        o.rotation.y = t * 0.6 + i;
        o.rotation.x = Math.sin(t + i) * 0.3;
        o.position.y = o.userData.y0 + Math.sin(t * 1.2 + o.userData.p) * 0.35;
      });
      a.rotation.set(0, 0, t * 0.4);
      C.position.x += (mx * 2 - C.position.x) * 0.05;
      C.position.y += (-my * 1.5 - C.position.y) * 0.05;
      C.lookAt(0, 0, 0);
      R.render(S, C);
    };

    const loop = (now) => {
      if (!heroVisible || document.hidden) {
        rafId = 0;
        return;
      }
      renderFrame(now);
      rafId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reducedMotion) {
        renderFrame(performance.now());
        return;
      }
      if (!rafId && heroVisible && !document.hidden) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const stop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) start();
          else stop();
        },
        { threshold: 0.01 }
      ).observe(hero);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    start();
  }
} catch (e) {}
