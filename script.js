/* ============================================================
   znysttf · 原神元素图标字体
   ============================================================ */

const ELEMENTS = [
  { cn: "风", en: "Anemo",   pua: 0xE000, color: "#74C2A8" },
  { cn: "岩", en: "Geo",     pua: 0xE001, color: "#FAB632" },
  { cn: "雷", en: "Electro", pua: 0xE002, color: "#AF8EC1" },
  { cn: "草", en: "Dendro",  pua: 0xE003, color: "#A5C83B" },
  { cn: "水", en: "Hydro",   pua: 0xE004, color: "#4CC2F1" },
  { cn: "火", en: "Pyro",    pua: 0xE005, color: "#EF7938" },
  { cn: "冰", en: "Cryo",    pua: 0xE006, color: "#9FD6E3" }
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const hex = (n, pad = 4) => "U+" + n.toString(16).toUpperCase().padStart(pad, "0");

/* ── Toast ── */
const toastEl = $("#toast");
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1500);
}

async function copyText(text, msg = "已复制") {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast(msg);
}

/* ── Hero 环形元素 ── */
(function buildOrbit() {
  const orbit = $("#orbit");
  const core = $("#heroCore");
  if (!orbit || !core) return;

  ELEMENTS.forEach((el, i) => {
    const angle = (360 / ELEMENTS.length) * i - 90;
    const rad = (angle * Math.PI) / 180;
    const radius = 40; // 百分比，相对容器
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = el.cn;
    chip.style.color = el.color;
    chip.style.left = 50 + Math.cos(rad) * radius + "%";
    chip.style.top = 50 + Math.sin(rad) * radius + "%";
    chip.title = `${el.en} ${hex(el.cn.codePointAt(0))}`;
    chip.style.animationDelay = `-${i * 4.8}s`;
    chip.addEventListener("mouseenter", () => {
      core.style.color = el.color;
      core.style.filter = `drop-shadow(0 0 26px ${el.color}88)`;
      core.textContent = el.cn;
    });
    orbit.appendChild(chip);
  });

  // 自动轮播核心元素
  let idx = 5;
  setInterval(() => {
    idx = (idx + 1) % ELEMENTS.length;
    const el = ELEMENTS[idx];
    core.style.color = el.color;
    core.style.filter = `drop-shadow(0 0 26px ${el.color}88)`;
    core.textContent = el.cn;
  }, 2600);
})();

/* ── 字形卡片 ── */
(function buildGlyphs() {
  const grid = $("#glyphGrid");
  if (!grid) return;

  ELEMENTS.forEach((el) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "glyph-card glass";
    card.dataset.glass = "control";
    card.style.setProperty("--c", el.color);
    card.style.setProperty("--glow", `${el.color}55`);
    card.innerHTML = `
      <span class="g">${el.cn}</span>
      <span class="n">${el.cn}元素<small>${el.en}</small></span>`;
    card.addEventListener("click", () => {
      copyText(el.cn, `已复制「${el.cn}」`);
      card.classList.add("copied");
      setTimeout(() => card.classList.remove("copied"), 1100);
    });
    grid.appendChild(card);
  });
})();

/* ── 码位表 ── */
(function buildTable() {
  const body = $("#mapBody");
  if (!body) return;

  ELEMENTS.forEach((el) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="g" style="color:${el.color}">${el.cn}</td>
      <td class="el">${el.cn}元素<small>${el.en}</small></td>
      <td><code>${hex(el.cn.codePointAt(0))}</code></td>
      <td><code>${hex(el.pua)}</code></td>
      <td><span class="swatch" style="background:${el.color}"></span><code>${el.color}</code></td>`;
    body.appendChild(tr);
  });
})();

/* ── 试用台 ── */
(function playground() {
  const stage = $("#stage");
  const size = $("#size");
  const sizeVal = $("#sizeVal");
  const color = $("#color");
  const pua = $("#pua");
  const glow = $("#glow");
  const btnFont = $("#btnFont");
  const swatches = $("#swatches");
  const presets = $("#presets");
  const charInfo = $("#charInfo");
  const btnCopy = $("#btnCopyStage");
  if (!stage) return;

  const toPua = (text) =>
    [...text]
      .map((ch) => {
        const hit = ELEMENTS.find((e) => e.cn === ch);
        return hit ? String.fromCodePoint(hit.pua) : ch;
      })
      .join("");

  const fromPua = (text) =>
    [...text]
      .map((ch) => {
        const code = ch.codePointAt(0);
        const hit = ELEMENTS.find((e) => e.pua === code);
        return hit ? hit.cn : ch;
      })
      .join("");

  // 编辑框里始终保存“汉字原文”，预览时再按需转 PUA
  function renderStage() {
    const raw = stage.textContent;
    const source = fromPua(raw);
    stage.textContent = pua.checked ? toPua(source) : source;
    updateInfo(source);
  }

  function updateInfo(text) {
    if (!charInfo) return;
    charInfo.textContent = `字符 ${text.length} · 元素 ${[...text].filter((c) => ELEMENTS.some((e) => e.cn === c)).length}`;
  }

  // 元素色按钮
  ELEMENTS.forEach((el) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.setProperty("--c", el.color);
    b.title = `${el.en} ${el.color}`;
    b.addEventListener("click", () => {
      stage.style.color = el.color;
      color.value = el.color;
      $$("button", swatches).forEach((x) => x.classList.remove("is-active"));
      b.classList.add("is-active");
    });
    swatches.appendChild(b);
  });

  // 字号
  size.addEventListener("input", () => {
    sizeVal.textContent = size.value;
    stage.style.fontSize = size.value + "px";
  });

  // 自定义颜色
  color.addEventListener("input", () => {
    stage.style.color = color.value;
    $$("button", swatches).forEach((x) => x.classList.remove("is-active"));
  });

  // PUA 切换
  pua.addEventListener("change", renderStage);

  // 辉光
  glow.addEventListener("change", () => stage.classList.toggle("glow-on", glow.checked));

  // 字体开关
  btnFont.addEventListener("click", () => {
    const on = btnFont.getAttribute("aria-pressed") !== "false";
    btnFont.setAttribute("aria-pressed", String(!on));
    btnFont.textContent = on ? "元素字体：关" : "元素字体：开";
    stage.classList.toggle("font-off", on);
  });

  // 预设文案
  presets.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-text]");
    if (!btn) return;
    stage.textContent = btn.dataset.text;
    renderStage();
  });

  // 输入时（预览区可直接编辑），保留汉字原文
  stage.addEventListener("input", () => {
    const clean = pua.checked ? fromPua(stage.textContent) : stage.textContent;
    updateInfo(clean);
    if (pua.checked) renderStage();
  });

  // 粘贴时去掉富文本
  stage.addEventListener("paste", (e) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData("text");
    document.execCommand("insertText", false, text);
  });

  btnCopy.addEventListener("click", () => copyText(stage.textContent, "已复制预览文字"));

  stage.style.color = "#ff9f0a";
  stage.classList.add("glow-on");
  renderStage();
  $$("button", swatches)[5].classList.add("is-active");
})();

/* ── Tabs ── */
(function tabs() {
  const tabBtns = $$(".tab");
  const panels = $$(".code-card");
  if (!tabBtns.length) return;

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      panels.forEach((p) => p.classList.toggle("is-active", p.dataset.panel === btn.dataset.tab));
    });
  });
})();

/* ── 代码复制 ── */
$$(".copy-code").forEach((btn) => {
  btn.addEventListener("click", () => {
    const code = btn.closest(".code-card").querySelector("code").innerText;
    copyText(code, "代码已复制");
  });
});

/* ── 底部 Dock 滚动高亮 ── */
(function dockSpy() {
  const links = $$(".dock a");
  if (!links.length) return;
  const sections = links
    .map((a) => document.getElementById(a.dataset.sec))
    .filter(Boolean);

  const setActive = (id) => {
    links.forEach((a) => a.classList.toggle("is-active", a.dataset.sec === id));
  };

  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) setActive(e.target.id);
      });
    },
    { rootMargin: "-45% 0px -45% 0px" }
  );
  sections.forEach((s) => io.observe(s));
})();

/* ── 液态玻璃：为 [data-glass] 生成折射贴图 ── */
if (window.LiquidGlass) {
  window.LiquidGlass.init();
}

/* ── 字体就绪 ── */
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => document.documentElement.classList.add("font-ready"));
}
