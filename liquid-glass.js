/* ============================================================
   liquid-glass.js — 原生版苹果液态玻璃（SVG 折射）
   ------------------------------------------------------------
   移植自 github.com/xiaojiaenen/liquid-glass (MIT License)
   原实现：Snell 折射一维曲线 → 二维位移贴图 + 镜面高光贴图
           → feDisplacementMap 作用于 backdrop-filter

   用法：
     <div class="glass" data-glass="card"> … </div>
     data-glass: pill | control | card | panel
   仅 Chromium 走真实折射，其余浏览器由 CSS 降级为毛玻璃。
   ============================================================ */
(function (global) {
  "use strict";

  /* ── 表面方程 ── */
  const SURFACE = {
    convex_squircle: (x) => Math.pow(1 - Math.pow(1 - x, 4), 1 / 4),
    flat: (x) => x,
    concave: (x) => 1 - Math.pow(1 - Math.pow(1 - x, 4), 1 / 4),
    pill: (x) => Math.sin((x * Math.PI) / 2),
  };

  /* ── 一维折射位移曲线（沿半径） ── */
  function displacement1D(gt, bw, sf, ri, s = 128) {
    const e = 1 / ri;
    const out = [];
    for (let i = 0; i < s; i++) {
      const x = i / s;
      const y = sf(x);
      const dx = x < 1 ? 0.0001 : -0.0001;
      const d = (sf(Math.max(0, Math.min(1, x + dx))) - y) / dx;
      const m = Math.sqrt(d * d + 1);
      const n = [-d / m, -1 / m];
      const dt = n[1];
      const k = 1 - e * e * (1 - dt * dt);
      if (k < 0) {
        out.push(0);
      } else {
        const rf = [
          -(e * dt + Math.sqrt(k)) * n[0],
          e - (e * dt + Math.sqrt(k)) * n[1],
        ];
        out.push(rf[0] * ((y * bw + gt) / rf[1]));
      }
    }
    return out;
  }

  /* ── 二维位移贴图（圆角矩形距离场） ── */
  function displacement2D(cw, ch, ow, oh, rad, bw, md, pMap) {
    const img = new ImageData(cw, ch);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 128;
      d[i + 1] = 128;
      d[i + 3] = 255;
    }
    const rSq = rad * rad;
    const rp1Sq = (rad + 1) ** 2;
    const rmBwSq = Math.max(0, rad - bw) ** 2;
    const wB = ow - rad * 2;
    const hB = oh - rad * 2;
    const oX = (cw - ow) / 2;
    const oY = (ch - oh) / 2;

    for (let y1 = 0; y1 < oh; y1++) {
      for (let x1 = 0; x1 < ow; x1++) {
        const idx = ((oY + y1) * cw + oX + x1) * 4;
        const x = x1 < rad ? x1 - rad : x1 >= ow - rad ? x1 - rad - wB : 0;
        const y = y1 < rad ? y1 - rad : y1 >= oh - rad ? y1 - rad - hB : 0;
        const dSq = x * x + y * y;
        if (dSq <= rp1Sq && dSq >= rmBwSq) {
          const dist = Math.sqrt(dSq);
          const op = dSq < rSq ? 1 : 1 - (dist - rad) / (Math.sqrt(rp1Sq) - rad);
          const bIdx = Math.floor(
            Math.max(0, Math.min(1, (rad - dist) / bw)) * pMap.length
          );
          const dVal = pMap[Math.max(0, Math.min(bIdx, pMap.length - 1))] || 0;
          const dX = md > 0 ? (-(dist > 0 ? x / dist : 0) * dVal) / md : 0;
          const dY = md > 0 ? (-(dist > 0 ? y / dist : 0) * dVal) / md : 0;
          d[idx] = Math.max(0, Math.min(255, 128 + dX * 127 * op));
          d[idx + 1] = Math.max(0, Math.min(255, 128 + dY * 127 * op));
        }
      }
    }
    return img;
  }

  /* ── 镜面高光（rim light） ── */
  function specularMap(ow, oh, rad, angleDeg, rimWidth) {
    const img = new ImageData(ow, oh);
    const a = (angleDeg * Math.PI) / 180;
    const sVec = [Math.cos(a), Math.sin(a)];
    const rSq = rad * rad;
    const rp1Sq = (rad + 1) ** 2;
    const rmSSq = Math.max(0, (rad - rimWidth) ** 2);

    for (let y1 = 0; y1 < oh; y1++) {
      for (let x1 = 0; x1 < ow; x1++) {
        const x = x1 < rad ? x1 - rad : x1 >= ow - rad ? x1 - rad - (ow - rad * 2) : 0;
        const y = y1 < rad ? y1 - rad : y1 >= oh - rad ? y1 - rad - (oh - rad * 2) : 0;
        const dSq = x * x + y * y;
        if (dSq <= rp1Sq && dSq >= rmSSq) {
          const dist = Math.sqrt(dSq);
          const op = dSq < rSq ? 1 : 1 - (dist - rad) / (Math.sqrt(rp1Sq) - rad);
          const dp = Math.abs(
            (dist > 0 ? x / dist : 0) * sVec[0] +
              (dist > 0 ? -y / dist : 0) * sVec[1]
          );
          const cf =
            dp *
            Math.sqrt(1 - (1 - Math.max(0, Math.min(1, (rad - dist) / rimWidth))) ** 2);
          const c = Math.min(255, 255 * cf);
          const idx = (y1 * ow + x1) * 4;
          img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = c;
          img.data[idx + 3] = Math.min(255, c * cf * op);
        }
      }
    }
    return img;
  }

  function toURL(img) {
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    c.getContext("2d").putImageData(img, 0, 0);
    return c.toDataURL();
  }

  /* ── 参数预设（黄金分割 φ=1.618） ── */
  const PRESETS = {
    pill:    { bezelWidth: 10, glassThickness: 38,  refractionScale: 0.618, blur: 0.2,  radius: 999 },
    control: { bezelWidth: 16, glassThickness: 62,  refractionScale: 0.618, blur: 0.35, radius: 14 },
    card:    { bezelWidth: 26, glassThickness: 100, refractionScale: 0.618, blur: 0.5,  radius: 22 },
    panel:   { bezelWidth: 34, glassThickness: 130, refractionScale: 0.618, blur: 0.6,  radius: 28 },
  };

  /* ── 能力检测：只有 Chromium 允许 SVG 滤镜做 backdrop ── */
  let supported = null;
  function supportsSvgBackdrop() {
    if (supported !== null) return supported;
    const hasBackdrop = CSS.supports("backdrop-filter", "url(#x)") ||
      CSS.supports("-webkit-backdrop-filter", "blur(1px)");
    const ua = navigator.userAgent;
    const isChromium = /Chrome|Chromium|Edg/.test(ua) && !/OPR/.test(ua);
    const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    supported = hasBackdrop && isChromium && !isSafari;
    return supported;
  }

  let uid = 0;
  const jobs = [];

  /**
   * 为单个元素生成贴图并挂上滤镜
   * 大尺寸元素按面积降采样，避免几百万元素逐像素计算
   */
  function build(el, force) {
    if (el.__lgBuilt && !force) return;
    el.__lgBuilt = true;
    const preset = PRESETS[el.dataset.glass] || PRESETS.card;
    const rect = el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;

    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || preset.radius;

    // 贴图分辨率：面积超过 260k 像素时等比缩小
    const area = w * h;
    const k = area > 260000 ? Math.sqrt(260000 / area) : 1;
    const mw = Math.max(32, Math.round(w * k));
    const mh = Math.max(32, Math.round(h * k));

    const bw = Math.max(6, preset.bezelWidth * (mw / w) ** 0.35);
    const rad = Math.min(radius * (mw / w), Math.min(mw, mh) / 2);

    const curve = displacement1D(preset.glassThickness, bw, SURFACE.convex_squircle, 1.5);
    const maxDisp = Math.max.apply(null, curve.map(Math.abs)) || 1;
    const dispURL = toURL(displacement2D(mw, mh, mw, mh, rad, bw, maxDisp, curve));
    const specURL = toURL(specularMap(mw, mh, rad, 60, 1.6));

    const id = "lgf-" + ++uid;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
    svg.innerHTML =
      '<defs><filter id="' + id + '" x="-50%" y="-50%" width="200%" height="200%" ' +
      'color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="' + preset.blur + '" result="b"/>' +
      '<feImage href="' + dispURL + '" x="0" y="0" width="' + w + '" height="' + h +
      '" result="d" preserveAspectRatio="none"/>' +
      '<feDisplacementMap in="b" in2="d" scale="' + 2 * preset.bezelWidth * preset.refractionScale +
      '" xChannelSelector="R" yChannelSelector="G" result="disp"/>' +
      '<feColorMatrix in="disp" type="saturate" values="1.35" result="sat"/>' +
      '<feImage href="' + specURL + '" x="0" y="0" width="' + w + '" height="' + h +
      '" result="s" preserveAspectRatio="none"/>' +
      '<feBlend in="s" in2="sat" mode="screen"/>' +
      "</filter></defs>";

    const old = el.__lgSvg;
    if (old) old.remove();
    document.body.appendChild(svg);
    el.__lgSvg = svg;

    const value = "url(#" + id + ")";
    el.style.backdropFilter = value;
    el.style.webkitBackdropFilter = value;
    el.classList.add("is-glass");
  }

  function observe(el) {
    let timer;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (el.__lgQueued) return;
        el.__lgQueued = true;
        requestAnimationFrame(() => {
          el.__lgQueued = false;
          build(el, true);
        });
      }, 120);
    });
    ro.observe(el);
    el.__lgRo = ro;
  }

  /* 只有主表面（pill / panel）做真实折射；卡片、按钮等用 CSS 毛玻璃，
     避免同时挂太多 backdrop-filter 造成合成层爆炸 */
  const REFRACT = { pill: 1, panel: 1 };

  function init(root = document) {
    const all = [...root.querySelectorAll("[data-glass]")];

    if (!supportsSvgBackdrop()) {
      all.forEach((el) => el.classList.add("is-fallback"));
      return;
    }

    const els = all.filter((el) => REFRACT[el.dataset.glass]);
    all
      .filter((el) => !REFRACT[el.dataset.glass])
      .forEach((el) => el.classList.add("is-fallback"));
    els.forEach((el) => el.classList.add("lg-pending"));

    // 进入视口再生成，首屏之后按空闲时间排队
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          jobs.push(entry.target);
          requestAnimationFrame(() => {
            build(entry.target);
            entry.target.classList.remove("lg-pending");
            observe(entry.target);
          });
        });
      },
      { rootMargin: "120px" }
    );
    els.forEach((el) => io.observe(el));

    // 空闲时把剩下的表面也补齐，避免快速滚动时漏掉
    const idle = (fn) => setTimeout(fn, 70);
    const queue = els.slice();
    (function drain() {
      const el = queue.shift();
      if (!el) return;
      if (!el.__lgBuilt) {
        build(el);
        el.classList.remove("lg-pending");
        observe(el);
      }
      idle(drain);
    })();
  }

  global.LiquidGlass = { init, supportsSvgBackdrop, PRESETS };
})(window);
