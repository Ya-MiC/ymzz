// SPDX-License-Identifier: MIT · 湛箴_ymzz official site (no telemetry)
(function () {
  "use strict";
  const cfg = window.YMZZ_SITE || {};
  // Navigation only: no cross-origin API calls or tokens on GitHub Pages.
  if (cfg.accountUrl) {
    try {
      const account = new URL(cfg.accountUrl);
      if (account.protocol === "https:" && !account.username && !account.password &&
          account.pathname === "/account" && !account.search && !account.hash) {
        document.querySelectorAll("[data-account-link]").forEach((link) => {
          link.href = account.href;
          link.hidden = false;
        });
      }
    } catch { /* Invalid or missing configuration stays hidden. */ }
  }
  const THEMES = {
    "cloud-light": { theme: "light", palette: "cloud" },
    "cloud-dark": { theme: "dark", palette: "cloud" },
    "earth-light": { theme: "light", palette: "earth" },
    "wood-dark": { theme: "dark", palette: "wood" }
  };
  const LANGS = ["zh-Hant", "zh-CN", "en"];
  // No tracker uses storage. Language and theme are preferences, so they are
  // written only after an explicit choice; "essential" keeps the session only.
  const CONSENT_KEY = "ymzz-site-consent";

  function rawGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function rawSet(key, value) {
    try { localStorage.setItem(key, value); } catch { /* private mode */ }
  }
  function consentChoice() {
    const value = rawGet(CONSENT_KEY);
    return value === "all" || value === "essential" ? value : null;
  }
  function mayPersist() {
    return consentChoice() === "all";
  }

  function stored(key) {
    if (key !== CONSENT_KEY && !mayPersist()) return null;
    return rawGet(key);
  }
  function store(key, value) {
    if (key !== CONSENT_KEY && !mayPersist()) return;
    rawSet(key, value);
  }

  function preferDark() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function currentThemeKey() {
    const raw = stored(cfg.storageTheme);
    if (raw && THEMES[raw]) return raw;
    return preferDark() ? "cloud-dark" : "cloud-light";
  }

  function applyTheme(key) {
    const pair = THEMES[key] || THEMES["cloud-light"];
    const root = document.documentElement;
    root.setAttribute("data-theme", pair.theme);
    root.setAttribute("data-palette", pair.palette);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const bg = getComputedStyle(root).getPropertyValue("--ground").trim() || "#F8F6EF";
      meta.setAttribute("content", bg);
    }
    const sel = document.getElementById("theme");
    if (sel && sel.value !== key) sel.value = key;
    store(cfg.storageTheme, key);
  }

  function normalizeLang(code) {
    if (!code) return cfg.defaultLang || "zh-Hant";
    if (LANGS.includes(code)) return code;
    const lower = code.toLowerCase();
    if (lower.startsWith("zh-tw") || lower.startsWith("zh-hk") || lower.startsWith("zh-hant")) return "zh-Hant";
    if (lower.startsWith("zh")) return "zh-CN";
    if (lower.startsWith("en")) return "en";
    return cfg.defaultLang || "zh-Hant";
  }

  let dict = {};
  function applyDict() {
    document.documentElement.lang = document.documentElement.lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key && dict[key] != null) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (key && dict[key] != null) el.setAttribute("aria-label", dict[key]);
    });
    if (typeof spyRelabel === "function") spyRelabel();
  }

  async function loadLang(lang) {
    const code = normalizeLang(lang);
    document.documentElement.lang = code;
    const sel = document.getElementById("lang");
    if (sel) sel.value = code;
    store(cfg.storageLang, code);
    try {
      const res = await fetch("i18n/" + code + ".json", { credentials: "same-origin" });
      if (!res.ok) throw new Error("PUBLIC_RELEASE_LOOKUP_FAILED");
      dict = await res.json();
      applyDict();
      const file = (location.pathname.split("/").pop() || "index.html") || "index.html";
      const titleKey = file === "start.html" ? "start.doc.title"
        : file === "family.html" ? "family.doc.title"
        : file === "privacy.html" ? "privacy.doc.title"
        : "doc.title";
      if (dict[titleKey]) document.title = dict[titleKey];
    } catch { /* keep server-rendered zh-Hant */ }
  }

  function bootChrome() {
    applyTheme(currentThemeKey());
    const themeSel = document.getElementById("theme");
    if (themeSel) {
      themeSel.value = currentThemeKey();
      themeSel.addEventListener("change", () => applyTheme(themeSel.value));
    }
    const langSel = document.getElementById("lang");
    const initial = stored(cfg.storageLang) || normalizeLang(navigator.language);
    if (langSel) {
      langSel.value = normalizeLang(initial);
      langSel.addEventListener("change", () => loadLang(langSel.value));
    }
    loadLang(initial);
  }

  function hidePre() {
    const pre = document.getElementById("pre");
    if (!pre) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const done = () => pre.classList.add("is-done");
    if (reduce) done();
    else window.setTimeout(done, 700);
  }

  function readbar() {
    const bar = document.querySelector(".readbar > i");
    const host = document.querySelector(".readbar");
    if (!bar || !host) return;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const n = max <= 0 ? 0 : Math.min(100, Math.round((window.scrollY / max) * 100));
      bar.style.width = n + "%";
      host.setAttribute("aria-valuenow", String(n));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }


  // Loop editorial chrome (wenrun references/loop-editorial.md, from ymzz-loop app.js:575-715).
  // Nav capsule keeps the first-screen width, then eases to the content width
  // over ~96px once the first screen has scrolled past. Reduced motion: content width, no easing.
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function navCapsule() {
    const nav = document.querySelector(".nav");
    const hero = document.querySelector("[data-hero], .hero, .subhero, main > section:first-child");
    if (!nav || !hero) return;
    let ticking = false, frozen = 0;
    const measure = (resize) => {
      if (!resize && window.scrollY > 8 && frozen) return;
      const w = Math.round(hero.getBoundingClientRect().width);
      if (w > 160) { frozen = w; nav.style.setProperty("--nav-hero-w", w + "px"); }
    };
    const apply = () => {
      ticking = false; measure(false);
      const hb = hero.getBoundingClientRect().bottom;
      const p = reduceMotion ? 1 : hb > 0 ? 0 : Math.min(1, -hb / 96);
      nav.style.setProperty("--nav-p", p.toFixed(4));
      nav.classList.toggle("is-scrolled", p > 0.02);
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { frozen = 0; measure(true); onScroll(); }, { passive: true });
    apply();
  }
  // Bottom "where am I" capsule. Labels are the sections' own existing .label text,
  // so no new copy is introduced; they follow the language switch via applyDict().
  let spyRelabel = null;
  function sectionSpy() {
    const spy = document.getElementById("secSpy");
    const secs = [...document.querySelectorAll("[data-spy]")];
    if (!spy) return;
    if (!secs.length || !("IntersectionObserver" in window)) { spy.hidden = true; return; }
    const list = spy.querySelector("ol");
    const labelOf = (s) => { const el = s.querySelector(s.getAttribute("data-spy-from") || ".label"); return el ? el.textContent.trim() : s.id; };
    const links = secs.map((s) => {
      const li = document.createElement("li"), a = document.createElement("a"), dot = document.createElement("i"), tx = document.createElement("span");
      a.href = "#" + s.id; dot.setAttribute("aria-hidden", "true"); tx.textContent = labelOf(s);
      a.append(dot, tx); li.append(a); list.append(li); return a;
    });
    spyRelabel = () => secs.forEach((s, i) => { links[i].lastChild.textContent = labelOf(s); });
    const paint = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      links.forEach((a, i) => a.style.setProperty("--spy-fill", Math.min(1, Math.max(0, p * links.length - i)).toFixed(3)));
      spy.style.setProperty("--spy-glass", (0.42 + p * 0.48).toFixed(3));
    };
    const setActive = (id) => links.forEach((a) => (a.getAttribute("href") === "#" + id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    const ratios = new Map();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => ratios.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
      let best = null, r = 0; ratios.forEach((v, k) => { if (v > r) { r = v; best = k; } });
      if (best) setActive(best);
    }, { rootMargin: "-28% 0px -45% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    secs.forEach((s) => io.observe(s));
    let t = false;
    window.addEventListener("scroll", () => { if (!t) { t = true; requestAnimationFrame(() => { t = false; paint(); }); } }, { passive: true });
    setActive(secs[0].id); paint();
  }

  let releaseRequest;
  const message = (key, fallback) => document.querySelector('[data-i18n="'+key+'"]')?.textContent || fallback;
  function safeReleaseAsset(a) {
    if(!a || typeof a.name!=="string" || a.name.length>255 || a.state!=="uploaded")return false;
    try { const u=new URL(a.browser_download_url);return u.origin==="https://github.com" && !u.username && !u.password && !u.search && !u.hash && /^\/Ya-MiC\/ymzz\/releases\/download\//i.test(u.pathname); }catch{return false}
  }
  function assetLooksLikeInstaller(name) {
    return /\.(exe|msi|msix|dmg|pkg|appimage|deb|rpm|zip|7z)$/i.test(name || "");
  }
  function isWindowsAsset(name) {
    return /\.(exe|msi|msix)$/i.test(name || "") || /win(dows)?/i.test(name || "");
  }

  async function hydrateReleases() {
    const box = document.getElementById("download");
    const status = document.getElementById("release-status");
    const cta = document.getElementById("cta-primary");
    if (cfg.releasesApi!=="https://api.github.com/repos/Ya-MiC/ymzz/releases?per_page=10" || !box) return;
    releaseRequest?.abort(); releaseRequest=new AbortController();
    try {
      const res = await fetch(cfg.releasesApi, {
        headers: { Accept: "application/vnd.github+json" }, redirect: "error",
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.any([AbortSignal.timeout(8000),releaseRequest.signal])
      });
      if (!res.ok) throw new Error("PUBLIC_RELEASE_LOOKUP_FAILED");
      const list = await res.json();
      if (!Array.isArray(list)) return;
      const published = list.filter((r) => r && r.draft === false);
      const stable = published.filter((r) => r.prerelease === false);
      const assets = [];
      stable.forEach((r) => {
        (r.assets || []).forEach((a) => {
          if (safeReleaseAsset(a)) {
            assets.push({ release: r, asset: a });
          }
        });
      });
      if (!assets.length) { if(status)status.textContent=message("release.none","尚無公開正式產品安裝包；保留未發佈狀態。"); return; }
      const listEl = document.createElement("ul");
      listEl.className = "facts"; listEl.id="ymzz-public-releases";
      assets.forEach(({ release, asset }) => {
        const li = document.createElement("li");
        li.className = "fact";
        const h = document.createElement("h3");
        h.textContent = asset.name;
        const p = document.createElement("p");
        p.textContent = (release.name || release.tag_name || "") + " · " + asset.size + " bytes";
        const a = document.createElement("a");
        a.className = "btn ghost";
        a.href = asset.browser_download_url;
        a.rel = "noopener noreferrer";
        a.textContent = asset.name;
        li.append(h, p, a);
        listEl.append(li);
      });
      const note = box.querySelector(".status-note");
      document.getElementById("ymzz-public-releases")?.remove();
      box.prepend(listEl);
      const win = assets.find(({ asset }) => /^湛箴_ymzz[-_]/u.test(asset.name) && isWindowsAsset(asset.name) && assetLooksLikeInstaller(asset.name));
      if(win && note)note.remove();
      if (win && cta) {
        cta.href = win.asset.browser_download_url;
        cta.rel = "noopener noreferrer";
        cta.textContent = win.asset.name;
      }
      if (status && win) {
        status.textContent = "已找到公開（非草稿、非預發佈）Release 資產。請自行核對發版說明與校驗值；本頁不把其他產品的安裝包算進來。";
      }
    } catch {
      if(status)status.textContent=message("release.error","GitHub 查詢失敗或已停用；保留未發佈狀態。");
    }
  }

  // Canary installer listing: strictly opt-in, clearly labelled 未驗收, and
  // never promoted into the main call to action. Prerelease assets only.
  async function hydrateCanary() {
    const box = document.getElementById("canary");
    const listHost = document.getElementById("canary-list");
    if (cfg.releasesApi!=="https://api.github.com/repos/Ya-MiC/ymzz/releases?per_page=10" || !box || !listHost) return;
    releaseRequest?.abort(); releaseRequest=new AbortController();
    try {
      const res = await fetch(cfg.releasesApi, {
        headers: { Accept: "application/vnd.github+json" }, redirect: "error",
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.any([AbortSignal.timeout(8000),releaseRequest.signal])
      });
      if (!res.ok) throw new Error("PUBLIC_RELEASE_LOOKUP_FAILED");
      const list = await res.json();
      if (!Array.isArray(list)) return;
      const canary = list.filter((r) => r && r.draft === false && r.prerelease === true);
      const assets = [];
      canary.forEach((r) => {
        (r.assets || []).forEach((a) => {
          if (safeReleaseAsset(a)) assets.push({ release: r, asset: a });
        });
      });
      listHost.replaceChildren();
      const empty = document.getElementById("canary-empty");
      if (!assets.length) {
        if (empty) empty.hidden = false;
        return;
      }
      if (empty) empty.hidden = true;
      const listEl = document.createElement("ul");
      listEl.className = "facts";
      listEl.id = "ymzz-canary-releases";
      assets.forEach(({ release, asset }) => {
        const li = document.createElement("li");
        li.className = "fact";
        const h = document.createElement("h3");
        h.textContent = asset.name;
        const p = document.createElement("p");
        p.textContent = (release.name || release.tag_name || "") + " · " + asset.size + " bytes";
        const badge = document.createElement("span");
        badge.className = "tag wait";
        badge.dataset.i18n = "canary.badge";
        badge.textContent = "未驗收 canary";
        const a = document.createElement("a");
        a.className = "btn ghost";
        a.href = asset.browser_download_url;
        a.rel = "noopener noreferrer";
        a.textContent = asset.name;
        li.append(h, p, badge, a);
        listEl.append(li);
      });
      listHost.append(listEl);
    } catch {
      const failed = document.getElementById("canary-empty");
      if (failed) {
        failed.hidden = false;
        failed.textContent = message("canary.error", "GitHub 查詢失敗或已停用；保留未發佈狀態。");
      }
    }
  }

  // Ask once. "essential" keeps the current session readable but persists nothing.
  function mountConsent() {
    if (consentChoice()) return;
    // The privacy page explains the choice; it must not cover its own text.
    if (location.pathname.endsWith("privacy.html")) return;
    const bar = document.createElement("aside");
    bar.className = "consent";
    bar.setAttribute("role", "dialog");
    bar.setAttribute("aria-label", "Cookie 與本機儲存選擇");
    const text = document.createElement("p");
    const body = document.createElement("span");
    body.dataset.i18n = "consent.text";
    body.textContent = "本站不使用追蹤 Cookie，也沒有第三方分析腳本。只有語言與主題偏好會寫入你的瀏覽器；選擇「僅必要」時不保存任何偏好。";
    const more = document.createElement("a");
    more.href = "privacy.html";
    more.dataset.i18n = "consent.more";
    more.textContent = "隱私與 Cookie 說明";
    text.append(body, " ", more);
    const actions = document.createElement("div");
    actions.className = "consent-actions";
    const allow = document.createElement("button");
    allow.type = "button";
    allow.className = "btn primary";
    allow.dataset.i18n = "consent.all";
    allow.textContent = "允許保存偏好";
    const essential = document.createElement("button");
    essential.type = "button";
    essential.className = "btn ghost";
    essential.dataset.i18n = "consent.essential";
    essential.textContent = "僅必要";
    const decide = (choice) => {
      rawSet(CONSENT_KEY, choice);
      bar.remove();
      // Persist the preferences that were blocked while the choice was pending.
      if (choice === "all") {
        const themeSel = document.getElementById("theme");
        applyTheme(themeSel && THEMES[themeSel.value] ? themeSel.value : currentThemeKey());
        const langSel = document.getElementById("lang");
        store(cfg.storageLang, normalizeLang(langSel ? langSel.value : navigator.language));
      }
    };
    allow.addEventListener("click", () => decide("all"));
    essential.addEventListener("click", () => decide("essential"));
    actions.append(allow, essential);
    bar.append(text, actions);
    document.body.append(bar);
    applyDict();
  }

  function mountConsentReset() {
    document.querySelectorAll("[data-consent-reset]").forEach((button) => {
      button.addEventListener("click", () => {
        try { localStorage.removeItem(CONSENT_KEY); } catch { /* private mode */ }
        location.reload();
      });
    });
  }

  bootChrome();
  mountConsent();
  mountConsentReset();
  hidePre();
  readbar();
  navCapsule();
  sectionSpy();
  // No automatic third-party request: one explicit user-triggered check, with an off switch.
  const download=document.getElementById("download");
  if(download){
    const preferences=document.createElement("div"),label=document.createElement("label"),allow=document.createElement("input"),button=document.createElement("button");
    preferences.className="release-controls";
    allow.type="checkbox";allow.checked=false;allow.setAttribute("aria-label","允許手動連線 GitHub 公開發佈 API");allow.setAttribute("data-i18n-aria","release.consent");
    const consent=document.createElement("span");consent.dataset.i18n="release.consent";consent.textContent=" 允許本次手動連線 GitHub 公開發佈 API（可隨時關閉）";label.append(allow,consent);
    button.type="button";button.className="btn ghost";button.textContent="手動檢查公開發佈";button.dataset.i18n="release.check";button.disabled=true;
    allow.addEventListener("change",()=>{button.disabled=!allow.checked;if(!allow.checked)releaseRequest?.abort()});
    button.addEventListener("click",()=>{if(allow.checked)void hydrateReleases()});
    for(const [key,text]of [["release.none","尚無公開正式產品安裝包；保留未發佈狀態。"],["release.error","GitHub 查詢失敗或已停用；保留未發佈狀態。"]]){const span=document.createElement("span");span.hidden=true;span.dataset.i18n=key;span.textContent=text;preferences.append(span)}
    preferences.append(label,button);download.append(preferences);
  }
  // Canary listing is a second, separate opt-in with its own off switch.
  const canary=document.getElementById("canary");
  if(canary){
    const controls=document.createElement("div"),label=document.createElement("label"),allow=document.createElement("input"),button=document.createElement("button");
    controls.className="release-controls";
    allow.type="checkbox";allow.checked=false;allow.setAttribute("aria-label","允許列出未驗收 canary 安裝包");allow.setAttribute("data-i18n-aria","canary.allow");
    const consent=document.createElement("span");consent.dataset.i18n="canary.allow";consent.textContent=" 我知道這些是未驗收的 canary 安裝包，列出它們";label.append(allow,consent);
    button.type="button";button.className="btn ghost";button.textContent="列出 canary 安裝包";button.dataset.i18n="canary.check";button.disabled=true;
    allow.addEventListener("change",()=>{button.disabled=!allow.checked;if(!allow.checked)releaseRequest?.abort()});
    button.addEventListener("click",()=>{if(allow.checked)void hydrateCanary()});
    controls.append(label,button);canary.append(controls);
  }
})();
