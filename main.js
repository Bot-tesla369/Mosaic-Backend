/*
 * Mosaic-Backend — selector interactivo de bóvedas para Obsidian (sin dashboard).
 * JavaScript plano (CommonJS), sin paso de compilación.
 * Autor: Daniel. Coautores: Claude (Anthropic) y ChatGPT (OpenAI).
 * Licencia MIT.
 */
"use strict";

const obsidian = require("obsidian");

/* ---------- Utilidades de saneado y color ---------- */
const TRANSITION_MODES = ["slide", "fade", "stack"];
const VIEW_MODES = ["carousel", "grid"];
const BG_TYPES = ["animated", "image", "color"];
const ANIM_PRESETS = [
  { id: "aurora", label: "Aurora fluida" },
  { id: "mesh", label: "Malla cromática" },
  { id: "pulse", label: "Pulso radial" },
  { id: "waves", label: "Ondas suaves" },
  { id: "grid", label: "Retícula orbital" },
];
const ANIM_IDS = ANIM_PRESETS.map((a) => a.id);

function clamp(v, def, min, max) {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def;
}

function normHex(v, fallback = null) {
  if (typeof v !== "string") return fallback;
  let s = v.trim().toLowerCase();
  if (!s.startsWith("#")) s = "#" + s;
  if (/^#[0-9a-f]{3}$/.test(s)) s = "#" + s.slice(1).split("").map((c) => c + c).join("");
  return /^#[0-9a-f]{6}$/.test(s) ? s : fallback;
}

function cleanText(v, maxLen = 180) {
  if (typeof v !== "string") return "";
  return v.replace(/[\r\n\t]+/g, " ").replace(/[<>]/g, "").trim().slice(0, maxLen);
}

function sanitizeImageRef(v) {
  if (typeof v !== "string") return "";
  const s = v.trim();
  if (!s || s.length > 4 * 1024 * 1024 + 128) return "";
  if (/["'<>\\]/.test(s)) return "";
  if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(s)) return s;
  if (/^https:\/\/[^\s]+$/i.test(s)) return s.slice(0, 500);
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) || /(^|\/)\.\.(\/|$)/.test(s)) return "";
  return s.replace(/^\/+/, "").slice(0, 300);
}

const MAX_TAGS = 8;
const MAX_TAG_LENGTH = 28;

function sanitizeTags(tags) {
  const unique = new Map();
  for (const value of tags) {
    const tag = cleanText(value, MAX_TAG_LENGTH);
    const key = tag.toLowerCase();
    if (tag && !unique.has(key)) unique.set(key, tag);
    if (unique.size === MAX_TAGS) break;
  }
  return [...unique.values()];
}

function sanitizeVaultProfile(raw) {
  const o = raw && typeof raw === "object" ? raw : {};
  return {
    title: cleanText(o.title, 80),
    description: cleanText(o.description, 180),
    tags: sanitizeTags(Array.isArray(o.tags) ? o.tags : [o.tag]),
    bgType: BG_TYPES.includes(o.bgType) ? o.bgType : "animated",
    bgAnim: ANIM_IDS.includes(o.bgAnim) ? o.bgAnim : "aurora",
    bgImage: sanitizeImageRef(o.bgImage),
    bgColor: normHex(o.bgColor, "#0a0a0e"),
    accent: o.accent ? normHex(o.accent, "") : "",
    bgBlur: clamp(o.bgBlur, 8, 0, 40),
    bgDim: clamp(o.bgDim, 45, 0, 95),
  };
}

function defaultProfileFromSettings(s, index = 0) {
  const anim = s.bgAnim && ANIM_IDS.includes(s.bgAnim) ? s.bgAnim : ANIM_IDS[index % ANIM_IDS.length];
  return {
    title: "",
    description: "",
    tags: [],
    bgType: BG_TYPES.includes(s.bgMode) ? s.bgMode : "animated",
    bgAnim: anim,
    bgImage: sanitizeImageRef(s.bgImage || ""),
    bgColor: normHex(s.bgColor, "#09090d"),
    accent: "",
    bgBlur: clamp(s.bgBlur, 8, 0, 40),
    bgDim: clamp(s.bgDim, 48, 0, 95),
  };
}

/* ---------- Ajustes ---------- */
var DEFAULT_SETTINGS = {
  showSelectorOnStartup: false,
  closeOnVaultSwitch: true,
  transitionMode: "slide",
  viewMode: "carousel",
  showDescriptions: true,
  enableSwipe: true,
  bgMode: "animated",
  bgAnim: "aurora",
  bgColor: "#09090d",
  bgImage: "",
  bgBlur: 8,
  bgDim: 48,
  accent: "#ff1744",
  vaultProfiles: {},
};

function sanitizeSettings(data) {
  const src = data && typeof data === "object" ? data : {};
  const profiles = Object.create(null);
  if (src.vaultProfiles && typeof src.vaultProfiles === "object") {
    for (const [id, p] of Object.entries(src.vaultProfiles)) {
      const key = String(id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
      if (key) profiles[key] = sanitizeVaultProfile(p);
    }
  }
  return {
    showSelectorOnStartup: src.showSelectorOnStartup === true,
    closeOnVaultSwitch: typeof src.closeOnVaultSwitch === "boolean" ? src.closeOnVaultSwitch : DEFAULT_SETTINGS.closeOnVaultSwitch,
    transitionMode: TRANSITION_MODES.includes(src.transitionMode) ? src.transitionMode : DEFAULT_SETTINGS.transitionMode,
    viewMode: VIEW_MODES.includes(src.viewMode) ? src.viewMode : DEFAULT_SETTINGS.viewMode,
    showDescriptions: typeof src.showDescriptions === "boolean" ? src.showDescriptions : DEFAULT_SETTINGS.showDescriptions,
    enableSwipe: typeof src.enableSwipe === "boolean" ? src.enableSwipe : DEFAULT_SETTINGS.enableSwipe,
    bgMode: BG_TYPES.includes(src.bgMode) ? src.bgMode : DEFAULT_SETTINGS.bgMode,
    bgAnim: ANIM_IDS.includes(src.bgAnim) ? src.bgAnim : DEFAULT_SETTINGS.bgAnim,
    bgColor: normHex(src.bgColor, DEFAULT_SETTINGS.bgColor),
    bgImage: sanitizeImageRef(src.bgImage || ""),
    bgBlur: clamp(src.bgBlur, DEFAULT_SETTINGS.bgBlur, 0, 40),
    bgDim: clamp(src.bgDim, DEFAULT_SETTINGS.bgDim, 0, 95),
    accent: normHex(src.accent, DEFAULT_SETTINGS.accent),
    vaultProfiles: profiles,
  };
}

/* ---------- Ajustes de Obsidian ---------- */
const SHARED_PREFERENCES = Object.keys(DEFAULT_SETTINGS).filter(
  key => key !== "vaultProfiles" && key !== "showSelectorOnStartup"
);
const SHARED_PROFILE_KEY = /^vault-[a-zA-Z0-9_-]{1,64}$/;
const IMAGE_MIME_TYPES = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif",
};
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

function sharedDirectory(path, os, { platform, env }) {
  const home = os.homedir();
  const base = platform === "darwin" ? path.join(home, "Library", "Application Support")
    : platform === "win32" ? env.LOCALAPPDATA || path.join(home, "AppData", "Local")
    : env.XDG_CONFIG_HOME || path.join(home, ".config");
  return path.join(base, "mosaic-backend");
}

class SharedSettingsStore {
  constructor(fs, path, directory) {
    this.fs = fs;
    this.path = path;
    this.directory = directory;
    this.records = new Map();
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  }

  accepts(key) {
    return SHARED_PREFERENCES.includes(key) || SHARED_PROFILE_KEY.test(key);
  }

  write(key, value, importOnly = false) {
    const { fs, path, directory } = this;
    if (!this.accepts(key)) throw new Error("Clave de ajustes de Mosaic no válida.");
    const target = path.join(directory, `${key}.json`);
    const staging = fs.mkdtempSync(path.join(directory, ".mosaic-"));
    const temp = path.join(staging, "data.json");
    try {
      fs.writeFileSync(temp, JSON.stringify(value), { mode: 0o600 });
      // En migraciones simultáneas, gana el primer archivo que logra crearse.
      if (importOnly) fs.linkSync(temp, target);
      else fs.renameSync(temp, target);
    } catch (error) {
      if (!(importOnly && error.code === "EEXIST")) throw error;
    } finally {
      fs.rmSync(staging, { recursive: true, force: true });
    }
  }

  refresh() {
    const entries = new Map();
    for (const filename of this.fs.readdirSync(this.directory)) {
      if (!filename.endsWith(".json")) continue;
      const key = filename.slice(0, -5);
      if (!this.accepts(key)) continue;
      const text = this.fs.readFileSync(this.path.join(this.directory, filename), "utf8");
      const cached = this.records.get(key);
      entries.set(key, cached?.text === text ? cached : { text, value: JSON.parse(text) });
    }
    const changed = entries.size !== this.records.size
      || [...entries].some(([key, entry]) => this.records.get(key) !== entry);
    this.records = entries;
    return changed;
  }

  watch(callback) {
    return this.fs.watch(this.directory, (_event, filename) => {
      if (!filename || (filename.endsWith(".json") && this.accepts(filename.slice(0, -5)))) callback();
    });
  }
}

var DashboardSettingTab = class extends obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    const s = this.plugin.settings;
    const save = async key => {
      try {
        await this.plugin.saveSettings(key);
      } catch (error) {
        new obsidian.Notice("Mosaic no pudo guardar el ajuste. Comprueba el archivo o vuelve a intentarlo.");
        this.plugin.reportError(error);
      }
    };
    containerEl.empty();

    new obsidian.Setting(containerEl).setName("Mosaic-Backend · Selector de bóvedas").setHeading();
    new obsidian.Setting(containerEl)
      .setName("Abrir al iniciar")
      .setDesc("Muestra el selector automáticamente al abrir esta bóveda. Desactivado por defecto.")
      .addToggle((t) => t.setValue(s.showSelectorOnStartup).onChange(async (v) => { s.showSelectorOnStartup = v; await save("showSelectorOnStartup"); }));

    new obsidian.Setting(containerEl)
      .setName("Cerrar la ventana anterior al cambiar de bóveda")
      .setDesc("Se cierra solo después de que Obsidian acepte abrir el destino. Desactívalo para conservar ambas ventanas.")
      .addToggle((t) => t.setValue(s.closeOnVaultSwitch).onChange(async (v) => { s.closeOnVaultSwitch = v; await save("closeOnVaultSwitch"); }));

    new obsidian.Setting(containerEl).setName("Navegación y transiciones").setHeading();
    new obsidian.Setting(containerEl)
      .setName("Efecto al cambiar de bóveda")
      .setDesc("Estilo de transición interactiva en el selector.")
      .addDropdown((d) =>
        d.addOptions({ slide: "Deslizamiento (carrusel)", fade: "Desvanecimiento suave", stack: "Tarjetas apiladas" })
          .setValue(s.transitionMode)
          .onChange(async (v) => { s.transitionMode = v; await save("transitionMode"); })
      );

    new obsidian.Setting(containerEl)
      .setName("Vista inicial")
      .addDropdown((d) =>
        d.addOptions({ carousel: "Carrusel interactivo", grid: "Cuadrícula rápida" })
          .setValue(s.viewMode)
          .onChange(async (v) => { s.viewMode = v; await save("viewMode"); })
      );

    new obsidian.Setting(containerEl)
      .setName("Mostrar descripciones en las tarjetas")
      .addToggle((t) => t.setValue(s.showDescriptions).onChange(async (v) => { s.showDescriptions = v; await save("showDescriptions"); }));

    new obsidian.Setting(containerEl)
      .setName("Gestos de arrastre y rueda")
      .setDesc("Permite deslizar las tarjetas como en el teléfono o navegar con el trackpad.")
      .addToggle((t) => t.setValue(s.enableSwipe).onChange(async (v) => { s.enableSwipe = v; await save("enableSwipe"); }));

    new obsidian.Setting(containerEl).setName("Apariencia por defecto").setHeading();
    new obsidian.Setting(containerEl)
      .setName("Color de acento global")
      .addColorPicker((c) => c.setValue(s.accent).onChange(async (v) => { s.accent = normHex(v, s.accent); await save("accent"); }));

    new obsidian.Setting(containerEl)
      .setName("Fondo predeterminado de tarjetas")
      .setDesc("Cada bóveda puede sobrescribir este fondo con el botón «Personalizar» dentro del selector.")
      .addDropdown((d) =>
        d.addOptions({ animated: "Animación fluida", image: "Imagen", color: "Color sólido" })
          .setValue(s.bgMode)
          .onChange(async (v) => { s.bgMode = v; await save("bgMode"); this.display(); })
      );

    if (s.bgMode === "animated") {
      const opts = Object.fromEntries(ANIM_PRESETS.map((p) => [p.id, p.label]));
      new obsidian.Setting(containerEl)
        .setName("Estilo de animación")
        .addDropdown((d) => d.addOptions(opts).setValue(s.bgAnim).onChange(async (v) => { s.bgAnim = v; await save("bgAnim"); }));
    } else if (s.bgMode === "color") {
      new obsidian.Setting(containerEl)
        .setName("Color de fondo")
        .addColorPicker((c) => c.setValue(s.bgColor).onChange(async (v) => { s.bgColor = normHex(v, s.bgColor); await save("bgColor"); }));
    } else {
      new obsidian.Setting(containerEl)
        .setName("Imagen de fondo predeterminada")
        .setDesc("Ruta dentro de la bóveda actual (p. ej. Adjuntos/fondo.jpg) o URL https://…")
        .addText((t) => {
          const embedded = s.bgImage.startsWith("data:");
          t.setPlaceholder(embedded ? "Imagen local guardada" : "Adjuntos/fondo.jpg o https://…");
          t.setValue(embedded ? "" : s.bgImage);
          t.inputEl.addEventListener("change", async () => {
            s.bgImage = sanitizeImageRef(t.getValue());
            await save("bgImage");
          });
        });
      new obsidian.Setting(containerEl)
        .setName("Desenfoque ambiental (px)")
        .addSlider((sl) => sl.setLimits(0, 40, 1).setValue(s.bgBlur).setDynamicTooltip().onChange(async (v) => { s.bgBlur = v; await save("bgBlur"); }));
      new obsidian.Setting(containerEl)
        .setName("Oscurecimiento ambiental (%)")
        .addSlider((sl) => sl.setLimits(0, 95, 5).setValue(s.bgDim).setDynamicTooltip().onChange(async (v) => { s.bgDim = v; await save("bgDim"); }));
    }

    new obsidian.Setting(containerEl)
      .setName("Personalizar tarjetas de bóveda")
      .setDesc("Edita título, descripción, etiquetas e imagen o animación de cada bóveda.")
      .addButton((b) => b.setButtonText("Abrir selector").setCta().onClick(() => this.plugin.activateView()));
  }
};

/* ---------- Vista principal del selector ---------- */
var VIEW_TYPE_DASHBOARD = "dashboard-view";

function filterVaults(vaults, profiles, query) {
  const q = String(query || "").trim().toLocaleLowerCase();
  if (!q) return vaults;
  return vaults.filter((v) => {
    const p = profiles && profiles[v.id];
    const tags = Array.isArray(p?.tags) ? p.tags : [p?.tag];
    const hay = [v.name, p?.title, p?.description, ...tags].join(" ").toLocaleLowerCase();
    return hay.includes(q);
  });
}

function nextIndex(current, delta, total) {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(total - 1, current + delta));
}

var DashboardView = class extends obsidian.Component {
  constructor(app, plugin, contentEl) {
    super();
    this.app = app;
    this.contentEl = contentEl;
    this.plugin = plugin;
    this.cleanups = [];
    this.dirty = false;
    this.activeIndex = 0;
    this.query = "";
    this.editingId = null;
    this.viewMode = plugin.settings.viewMode || "carousel";
    this.transitionMode = plugin.settings.transitionMode || "slide";
    this.backdropLayer = 0;
    this.renderSoon = obsidian.debounce(() => {
      void this.render();
    }, 250, true);
  }

  onload() {
    void this.render();
  }

  onunload() {
    this.generation = (this.generation || 0) + 1;
    this.renderSoon.cancel();
    this.runCleanups();
  }

  runCleanups() {
    for (const fn of this.cleanups) {
      try {
        fn();
      } catch (e) {
        console.error(e);
      }
    }
    this.cleanups = [];
  }

  resolveImageUrl(src) {
    if (!src) return null;
    if (/^(https:\/\/|data:)/i.test(src)) return src;
    const f = this.app.vault.getAbstractFileByPath(src);
    return f instanceof obsidian.TFile ? this.app.vault.getResourcePath(f) : null;
  }

  effectiveProfile(vault, index, stored = this.plugin.settings.vaultProfiles?.[vault.id]) {
    const s = this.plugin.settings;
    const profile = stored || defaultProfileFromSettings(s, index);
    return {
      ...profile,
      displayTitle: profile.title || vault.name,
      displayAccent: profile.accent || s.accent,
    };
  }

  applyMedia(layerEl, profile) {
    layerEl.style.backgroundImage = "";
    layerEl.style.backgroundColor = "";
    layerEl.removeAttribute("data-anim");
    layerEl.style.setProperty("--mosaic-card-accent", profile.displayAccent);

    const url = profile.bgType === "image" ? this.resolveImageUrl(profile.bgImage) : null;
    if (url) {
      layerEl.style.backgroundImage = `url("${url.replace(/"/g, '\\"')}")`;
    } else if (profile.bgType === "color") {
      layerEl.style.backgroundColor = profile.bgColor;
    } else {
      layerEl.setAttribute("data-anim", profile.bgAnim || "aurora");
    }
  }

  async openVaultCard(vault, cardEl) {
    if (this.plugin.switching) return;
    if (cardEl) cardEl.disabled = true;
    try {
      if (vault.current) this.plugin.closeModal();
      else await this.plugin.switchVault(vault.id);
    } catch (error) {
      new obsidian.Notice("No se pudo abrir la bóveda. La ventana actual permanece abierta.");
      this.plugin.reportError(error);
    } finally {
      if (cardEl) cardEl.disabled = false;
    }
  }

  async render() {
    this.generation = (this.generation || 0) + 1;
    const generation = this.generation;
    this.runCleanups();
    this.editingId = null;
    this.dirty = false;
    const s = this.plugin.settings;
    const root = this.contentEl;
    root.empty();
    root.addClass("mosaic-root");
    root.style.setProperty("--mosaic-accent", s.accent);

    /* ---------- Fondo ambiental con crossfade ---------- */
    const backdrop = root.createDiv({ cls: "mosaic-backdrop", attr: { "aria-hidden": "true" } });
    const bgA = backdrop.createDiv({ cls: "mosaic-bg-layer" });
    const bgB = backdrop.createDiv({ cls: "mosaic-bg-layer" });
    const bgDim = backdrop.createDiv({ cls: "mosaic-bg-dim" });
    const layers = [bgA, bgB];
    let backdropMedia = [];

    /* ---------- Carga de bóvedas ---------- */
    let allVaults = [];
    let loadError = false;
    try {
      allVaults = this.plugin.backend.list();
    } catch (error) {
      loadError = true;
      this.plugin.reportError(error);
    }

    const shell = root.createDiv({ cls: "mosaic-shell" });

    /* ---------- Barra superior minimalista ---------- */
    const topbar = shell.createDiv({ cls: "mosaic-topbar" });
    const brand = topbar.createDiv({ cls: "mosaic-brand" });
    obsidian.setIcon(brand.createSpan({ cls: "mosaic-brand-icon" }), "layers");
    const brandMeta = brand.createDiv({ cls: "mosaic-brand-meta" });
    brandMeta.createSpan({ cls: "mosaic-brand-title", text: "Mosaic" });
    brandMeta.createSpan({ cls: "mosaic-brand-sub", text: `${allVaults.length} ${allVaults.length === 1 ? "bóveda" : "bóvedas"}` });

    const searchWrap = topbar.createDiv({ cls: "mosaic-search-wrap" });
    obsidian.setIcon(searchWrap.createSpan({ cls: "mosaic-search-icon" }), "search");
    const searchInput = searchWrap.createEl("input", {
      cls: "mosaic-search",
      attr: { type: "search", placeholder: "Buscar bóveda, etiqueta o descripción…", "aria-label": "Buscar bóveda" },
    });
    searchInput.value = this.query;

    const topActions = topbar.createDiv({ cls: "mosaic-top-actions" });

    const segTransition = topActions.createDiv({ cls: "mosaic-seg", attr: { role: "group", "aria-label": "Modo de transición" } });
    const transitionButtons = {};
    for (const [mode, label] of [["slide", "Deslizar"], ["fade", "Desvanecer"], ["stack", "Apilado"]]) {
      const b = segTransition.createEl("button", { cls: "mosaic-seg-btn", text: label, attr: { type: "button" } });
      if (this.transitionMode === mode) b.addClass("is-active");
      b.addEventListener("click", () => {
        this.transitionMode = mode;
        s.transitionMode = mode;
        for (const [m, el] of Object.entries(transitionButtons)) el.toggleClass("is-active", m === mode);
        stage?.setAttribute("data-transition", mode);
        updateCarousel(0);
        void this.plugin.saveSettings("transitionMode", false).catch(error => this.plugin.reportError(error));
      });
      transitionButtons[mode] = b;
    }

    const viewBtn = topActions.createEl("button", {
      cls: "mosaic-icon-btn",
      attr: { type: "button", "aria-label": this.viewMode === "carousel" ? "Cambiar a cuadrícula" : "Cambiar a carrusel" },
    });
    obsidian.setIcon(viewBtn, this.viewMode === "carousel" ? "layout-grid" : "gallery-horizontal");
    viewBtn.addEventListener("click", () => {
      this.viewMode = this.viewMode === "carousel" ? "grid" : "carousel";
      s.viewMode = this.viewMode;
      void this.plugin.saveSettings("viewMode", false).catch(error => this.plugin.reportError(error));
      void this.render();
    });

    const settingsBtn = topActions.createEl("button", {
      cls: "mosaic-icon-btn",
      attr: { type: "button", "aria-label": "Ajustes de Mosaic" },
    });
    obsidian.setIcon(settingsBtn, "settings");
    settingsBtn.addEventListener("click", () => {
      this.plugin.closeModal();
      const setting = this.app.setting;
      if (setting?.open) {
        setting.open();
        setting.openTabById?.(this.plugin.manifest.id);
      }
    });

    /* ---------- Estado de error o lista filtrada ---------- */
    const body = shell.createDiv({ cls: "mosaic-body" });
    if (loadError) {
      const errBox = body.createDiv({ cls: "mosaic-empty-box" });
      errBox.createEl("p", { text: "No se pudo leer el registro de bóvedas de Obsidian." });
      const nativeBtn = errBox.createEl("button", { cls: "mosaic-cta", text: "Abrir gestor nativo de Obsidian" });
      nativeBtn.addEventListener("click", () => {
        this.plugin.closeModal();
        window.open("obsidian://choose-vault");
      });
      return;
    }

    let filtered = filterVaults(allVaults, s.vaultProfiles, this.query);
    if (this.activeIndex >= filtered.length) this.activeIndex = Math.max(0, filtered.length - 1);

    let stage = null;
    let slideCards = [];
    let dotsWrap = null;
    let prevBtn = null;
    let nextBtn = null;
    let counterEl = null;
    let closeEditor;
    let releaseStage;
    let savingProfile = false;
    const updateCards = new Map();
    this.cleanups.push(() => releaseStage?.());

    const updateBackdrop = (vault, idx, profile = vault ? this.effectiveProfile(vault, idx) : {
        ...defaultProfileFromSettings(s),
        displayAccent: s.accent,
      }) => {
      const { bgType, bgImage, bgColor, bgAnim, bgBlur, bgDim: dim, displayAccent } = profile;
      const media = [bgType, bgImage, bgColor, bgAnim];
      if (media.some((value, index) => value !== backdropMedia[index])) {
        backdropMedia = media;
        const incoming = layers[1 - this.backdropLayer];
        this.applyMedia(incoming, profile);
        incoming.addClass("is-visible");
        layers[this.backdropLayer].removeClass("is-visible");
        this.backdropLayer = 1 - this.backdropLayer;
      }
      const layer = layers[this.backdropLayer];
      root.style.setProperty("--mosaic-accent", displayAccent);
      layer.style.setProperty("--mosaic-card-accent", displayAccent);
      layer.style.filter = layer.style.backgroundImage && bgBlur > 0 ? `blur(${bgBlur}px)` : "";
      const opacity = bgType === "color" ? Math.min(dim, 35) : dim;
      bgDim.style.backgroundColor = `rgba(0, 0, 0, ${opacity / 100})`;
    };

    const updateCarousel = (dragPx = 0) => {
      if (!stage || !filtered.length) return;
      const total = filtered.length;
      this.activeIndex = nextIndex(this.activeIndex, 0, total);
      const mode = this.transitionMode;
      stage.setAttribute("data-transition", mode);
      const activeVault = filtered[this.activeIndex];
      if (!dragPx && !this.editingId) updateBackdrop(activeVault, this.activeIndex);

      const width = stage.clientWidth || 760;
      const dragRatio = Math.max(-0.45, Math.min(0.45, dragPx / Math.max(320, width * 0.6)));

      slideCards.forEach((card, i) => {
        const offset = i - this.activeIndex + dragRatio;
        const abs = Math.abs(offset);
        card.toggleClass("is-active", i === this.activeIndex);
        card.toggleClass("is-adjacent", abs > 0.2 && abs <= 1.3);
        card.setAttr("aria-hidden", i === this.activeIndex ? "false" : "true");

        if (mode === "fade") {
          const opacity = Math.max(0, 1 - abs * 1.15);
          const scale = 1 - Math.min(0.12, abs * 0.08);
          const shiftX = offset * 28;
          card.style.transform = `translate3d(calc(-50% + ${shiftX}px), -50%, 0) scale(${scale})`;
          card.style.opacity = String(opacity);
          card.style.zIndex = String(100 - Math.round(abs * 20));
          card.style.pointerEvents = i === this.activeIndex ? "auto" : "none";
        } else if (mode === "stack") {
          const clamped = Math.max(-2.2, Math.min(2.2, offset));
          const tx = offset < 0 ? offset * 110 : clamped * 44;
          const scale = Math.max(0.78, 1 - abs * 0.085);
          const rot = offset * -1.8;
          const opacity = offset < -0.95 ? Math.max(0, 1 + (offset + 0.95) * 1.3) : Math.max(0, 1 - Math.max(0, abs - 1.5) * 0.7);
          card.style.transform = `translate3d(calc(-50% + ${tx}%), -50%, 0) scale(${scale}) rotate(${rot}deg)`;
          card.style.opacity = String(opacity);
          card.style.zIndex = String(100 - Math.round(abs * 15));
          card.style.pointerEvents = abs <= 1.2 ? "auto" : "none";
        } else {
          // slide: carrusel horizontal estilo teléfono con perspectiva suave
          const tx = offset * 84;
          const scale = Math.max(0.84, 1 - abs * 0.11);
          const opacity = Math.max(0, 1 - Math.max(0, abs - 0.1) * 0.55);
          card.style.transform = `translate3d(calc(-50% + ${tx}%), -50%, 0) scale(${scale})`;
          card.style.opacity = String(opacity);
          card.style.zIndex = String(100 - Math.round(abs * 15));
          card.style.pointerEvents = abs <= 1.4 ? "auto" : "none";
        }
      });

      if (dotsWrap) {
        const dots = dotsWrap.querySelectorAll(".mosaic-dot");
        dots.forEach((dot, idx) => dot.toggleClass("is-active", idx === this.activeIndex));
      }
      if (prevBtn) prevBtn.disabled = this.activeIndex <= 0;
      if (nextBtn) nextBtn.disabled = this.activeIndex >= total - 1;
      if (counterEl) counterEl.setText(`${this.activeIndex + 1} / ${total}`);
    };

    const goTo = (index) => {
      if (!filtered.length) return;
      this.activeIndex = Math.max(0, Math.min(filtered.length - 1, index));
      updateCarousel(0);
    };

    const buildCardVisual = (cardEl, vault, index) => {
      const media = cardEl.createDiv({ cls: "mosaic-card-media" });
      const bg = media.createDiv({ cls: "mosaic-card-bg" });
      let previousMedia = [];
      let previousTags = "";

      const content = cardEl.createDiv({ cls: "mosaic-card-content" });
      const badges = content.createDiv({ cls: "mosaic-card-badges" });
      if (vault.current) {
        badges.createSpan({ cls: "mosaic-pill is-current", text: "Bóveda actual" });
      }
      const tags = badges.createSpan({ cls: "mosaic-card-tags" });
      const editBtn = badges.createEl("button", {
        cls: "mosaic-edit-chip",
        attr: { type: "button" },
      });
      obsidian.setIcon(editBtn, "sliders-horizontal");
      editBtn.createSpan({ text: "Personalizar" });
      editBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openEditor(vault, index);
      });

      const titleWrap = content.createDiv({ cls: "mosaic-card-text" });
      const title = titleWrap.createEl("h2", { cls: "mosaic-card-title" });
      const realName = titleWrap.createSpan({ cls: "mosaic-card-realname", text: vault.name });
      const description = s.showDescriptions ? titleWrap.createEl("p", { cls: "mosaic-card-desc" }) : null;
      const defaultDescription = vault.current
        ? "Espacio activo en esta ventana. Pulsa para volver a tus notas o personaliza su fondo."
        : "Pulsa para cambiar a esta bóveda o desliza para explorar las demás.";

      const updateCard = (profile) => {
        const { bgType, bgImage, bgColor, bgAnim, displayAccent, displayTitle } = profile;
        const values = [bgType, bgImage, bgColor, bgAnim];
        if (values.some((value, i) => value !== previousMedia[i])) {
          this.applyMedia(bg, profile);
          previousMedia = values;
        }
        bg.style.setProperty("--mosaic-card-accent", displayAccent);
        cardEl.style.setProperty("--mosaic-card-accent", displayAccent);
        title.setText(displayTitle);
        realName.hidden = displayTitle === vault.name;
        description?.setText(profile.description || defaultDescription);
        editBtn.setAttr("aria-label", `Personalizar ${displayTitle}`);

        const tagKey = profile.tags.join("\n");
        if (tagKey !== previousTags) {
          tags.empty();
          for (const tag of profile.tags) tags.createSpan({ cls: "mosaic-pill", text: tag });
          previousTags = tagKey;
        }
      };
      updateCards.set(vault.id, updateCard);
      updateCard(this.effectiveProfile(vault, index));

      const cardFoot = content.createDiv({ cls: "mosaic-card-foot" });
      const cta = cardFoot.createEl("button", {
        cls: "mosaic-cta",
        text: vault.current ? "Ir a mis notas" : "Abrir bóveda →",
        attr: { type: "button" },
      });
      cta.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void this.openVaultCard(vault, cta);
      });
      return cardEl;
    };

    const renderBody = () => {
      releaseStage?.();
      releaseStage = undefined;
      updateCards.clear();
      body.empty();
      stage = null;
      filtered = filterVaults(allVaults, s.vaultProfiles, this.query);
      if (this.activeIndex >= filtered.length) this.activeIndex = Math.max(0, filtered.length - 1);

      if (!filtered.length) {
        updateBackdrop(null, 0);
        const empty = body.createDiv({ cls: "mosaic-empty-box" });
        empty.createEl("p", { text: this.query ? "No hay bóvedas que coincidan con la búsqueda." : "No hay otras bóvedas registradas." });
        return;
      }

      if (this.viewMode === "grid") {
        updateBackdrop(filtered[this.activeIndex], this.activeIndex);
        const grid = body.createDiv({ cls: "mosaic-grid" });
        filtered.forEach((vault, idx) => {
          const card = grid.createDiv({ cls: "mosaic-grid-card", attr: { tabindex: "0" } });
          if (vault.current) card.addClass("is-current");
          buildCardVisual(card, vault, idx);
          card.addEventListener("mouseenter", () => {
            if (!this.editingId) updateBackdrop(vault, idx);
          });
          card.addEventListener("click", () => void this.openVaultCard(vault));
        });
      } else {
        stage = body.createDiv({ cls: "mosaic-stage", attr: { "data-transition": this.transitionMode } });
        const track = stage.createDiv({ cls: "mosaic-track" });
        slideCards = filtered.map((vault, idx) => {
          const card = track.createDiv({ cls: "mosaic-slide-card", attr: { tabindex: "0" } });
          if (vault.current) card.addClass("is-current");
          buildCardVisual(card, vault, idx);
          card.addEventListener("click", () => {
            if (idx !== this.activeIndex) {
              goTo(idx);
              return;
            }
            void this.openVaultCard(vault);
          });
          return card;
        });

        /* Controles laterales e indicadores tipo teléfono */
        prevBtn = stage.createEl("button", { cls: "mosaic-nav-arrow is-prev", attr: { type: "button", "aria-label": "Bóveda anterior" } });
        obsidian.setIcon(prevBtn, "chevron-left");
        prevBtn.addEventListener("click", (ev) => { ev.stopPropagation(); goTo(this.activeIndex - 1); });

        nextBtn = stage.createEl("button", { cls: "mosaic-nav-arrow is-next", attr: { type: "button", "aria-label": "Bóveda siguiente" } });
        obsidian.setIcon(nextBtn, "chevron-right");
        nextBtn.addEventListener("click", (ev) => { ev.stopPropagation(); goTo(this.activeIndex + 1); });

        const pager = body.createDiv({ cls: "mosaic-pager" });
        dotsWrap = pager.createDiv({ cls: "mosaic-dots" });
        filtered.forEach((v, idx) => {
          const dot = dotsWrap.createEl("button", {
            cls: "mosaic-dot",
            attr: { type: "button", "aria-label": `Ir a ${this.effectiveProfile(v, idx).displayTitle}` },
          });
          dot.addEventListener("click", () => goTo(idx));
        });
        counterEl = pager.createSpan({ cls: "mosaic-counter" });

        /* Gestos de arrastre táctil / ratón */
        if (s.enableSwipe) {
          let drag = null;
          const onPointerDown = (ev) => {
            if (ev.button !== 0 && ev.pointerType === "mouse") return;
            if (ev.target.closest("button, input, textarea, select")) return;
            drag = { id: ev.pointerId, startX: ev.clientX, startT: performance.now(), dx: 0 };
            stage.addClass("is-dragging");
          };
          const onPointerMove = (ev) => {
            if (!drag || ev.pointerId !== drag.id) return;
            drag.dx = ev.clientX - drag.startX;
            if (Math.abs(drag.dx) > 4) updateCarousel(drag.dx);
          };
          const onPointerUp = (ev) => {
            if (!drag || ev.pointerId !== drag.id) return;
            const dx = drag.dx;
            const dt = Math.max(1, performance.now() - drag.startT);
            const velocity = Math.abs(dx) / dt;
            drag = null;
            stage.removeClass("is-dragging");
            if (Math.abs(dx) > 55 || (Math.abs(dx) > 22 && velocity > 0.35)) {
              goTo(this.activeIndex + (dx < 0 ? 1 : -1));
            } else {
              updateCarousel(0);
            }
          };
          stage.addEventListener("pointerdown", onPointerDown);
          window.addEventListener("pointermove", onPointerMove);
          window.addEventListener("pointerup", onPointerUp);
          window.addEventListener("pointercancel", onPointerUp);

          let lastWheel = 0;
          const onWheel = (ev) => {
            if (this.editingId) return;
            const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
            if (Math.abs(delta) < 16) return;
            ev.preventDefault();
            const now = performance.now();
            if (now - lastWheel < 260) return;
            lastWheel = now;
            goTo(this.activeIndex + (delta > 0 ? 1 : -1));
          };
          stage.addEventListener("wheel", onWheel, { passive: false });
          releaseStage = () => {
            stage.removeEventListener("pointerdown", onPointerDown);
            stage.removeEventListener("wheel", onWheel);
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerup", onPointerUp);
            window.removeEventListener("pointercancel", onPointerUp);
          };
        }

        updateCarousel(0);
      }
    };

    /* ---------- Panel deslizable de personalización por bóveda ---------- */
    const drawer = root.createDiv({ cls: "mosaic-editor-drawer", attr: { inert: "" } });
    const openEditor = (vault, index) => {
      if (savingProfile) return;
      closeEditor?.();
      this.editingId = vault.id;
      drawer.empty();
      drawer.inert = false;
      drawer.addClass("is-open");
      const draft = this.effectiveProfile(vault, index);
      const preview = (profile) => {
        updateCards.get(vault.id)?.(profile);
        updateBackdrop(vault, index, profile);
      };
      const finish = () => {
        this.editingId = null;
        closeEditor = undefined;
        drawer.inert = true;
        drawer.removeClass("is-open");
        const active = filtered[this.activeIndex];
        updateCards.get(vault.id)?.(this.effectiveProfile(vault, index));
        updateBackdrop(active, this.activeIndex);
        if (this.refreshWhenClosed) {
          this.refreshWhenClosed = false;
          this.plugin.refreshViews();
        }
      };
      closeEditor = finish;

      const head = drawer.createDiv({ cls: "mosaic-drawer-head" });
      head.createEl("h3", { text: `Personalizar · ${vault.name}` });
      const closeDrawerBtn = head.createEl("button", { cls: "mosaic-icon-btn", attr: { type: "button", "aria-label": "Cerrar editor" } });
      obsidian.setIcon(closeDrawerBtn, "x");
      closeDrawerBtn.addEventListener("click", finish);

      const form = drawer.createDiv({ cls: "mosaic-drawer-form" });
      const addField = (label, build) => {
        const group = form.createDiv({ cls: "mosaic-field" });
        group.createEl("label", { text: label });
        build(group);
        return group;
      };

      const applyPreview = () => preview(this.effectiveProfile(vault, index, draft));
      applyPreview();

      addField("Título de la tarjeta", (g) => {
        const inp = g.createEl("input", { attr: { type: "text", placeholder: vault.name, maxlength: "80", "aria-label": "Título de la tarjeta" } });
        inp.value = draft.title;
        inp.addEventListener("input", () => { draft.title = cleanText(inp.value, 80); applyPreview(); });
      });

      addField("Descripción breve", (g) => {
        const ta = g.createEl("textarea", { attr: { rows: "2", placeholder: "Ej. Notas de arquitectura, diario y proyectos activos", maxlength: "180", "aria-label": "Descripción breve" } });
        ta.value = draft.description;
        ta.addEventListener("input", () => { draft.description = cleanText(ta.value, 180); applyPreview(); });
      });

      addField("Etiquetas cortas", (g) => {
        const inp = g.createEl("input", {
          attr: {
            type: "text", placeholder: "Personal, Skill",
            maxlength: String(MAX_TAGS * (MAX_TAG_LENGTH + 2)),
            "aria-label": "Etiquetas cortas", "aria-describedby": "mosaic-tag-hint",
          },
        });
        g.createEl("small", {
          cls: "mosaic-field-hint", text: "Separa las etiquetas con comas o punto y coma.",
          attr: { id: "mosaic-tag-hint" },
        });
        inp.value = draft.tags.join(", ");
        inp.addEventListener("input", () => {
          draft.tags = sanitizeTags(inp.value.split(/[,;]/, 100));
          applyPreview();
        });
      });

      addField("Tipo de fondo", (g) => {
        const row = g.createDiv({ cls: "mosaic-seg is-full" });
        const btns = {};
        for (const [val, txt] of [["animated", "Animación"], ["image", "Imagen"], ["color", "Color"]]) {
          const b = row.createEl("button", { cls: "mosaic-seg-btn", text: txt, attr: { type: "button" } });
          if (draft.bgType === val) b.addClass("is-active");
          b.addEventListener("click", () => {
            draft.bgType = val;
            for (const [k, el] of Object.entries(btns)) el.toggleClass("is-active", k === val);
            refreshConditional();
            applyPreview();
          });
          btns[val] = b;
        }
      });

      const condBox = form.createDiv({ cls: "mosaic-field-group" });
      const refreshConditional = () => {
        condBox.empty();
        if (draft.bgType === "animated") {
          const g = condBox.createDiv({ cls: "mosaic-field" });
          g.createEl("label", { text: "Animación de fondo" });
          const sel = g.createEl("select");
          for (const preset of ANIM_PRESETS) {
            const opt = sel.createEl("option", { text: preset.label, attr: { value: preset.id } });
            if (preset.id === draft.bgAnim) opt.selected = true;
          }
          sel.addEventListener("change", () => { draft.bgAnim = sel.value; applyPreview(); });
        } else if (draft.bgType === "image") {
          const g = condBox.createDiv({ cls: "mosaic-field" });
          g.createEl("label", { text: "Imagen (ruta local, archivo o URL https://)" });
          const inp = g.createEl("input", { attr: { type: "text", placeholder: "Adjuntos/portada.jpg o https://…" } });
          inp.value = draft.bgImage.startsWith("data:") ? "(imagen local cargada)" : draft.bgImage;
          inp.addEventListener("change", () => {
            if (!inp.value.startsWith("(imagen")) {
              draft.bgImage = sanitizeImageRef(inp.value);
              applyPreview();
            }
          });
          const fileInput = g.createEl("input", { cls: "mosaic-hidden-input", attr: { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif" } });
          const pickBtn = g.createEl("button", { cls: "mosaic-ghost-btn", text: "Elegir imagen del equipo…", attr: { type: "button" } });
          pickBtn.addEventListener("click", () => fileInput.click());
          fileInput.addEventListener("change", async () => {
            const file = fileInput.files?.[0];
            fileInput.value = "";
            if (!file) return;
            if (!Object.values(IMAGE_MIME_TYPES).includes(file.type) || file.size > MAX_IMAGE_BYTES) {
              new obsidian.Notice("Elige una imagen PNG, JPEG, WebP o GIF de hasta 3 MiB.");
              return;
            }
            const bytes = new Uint8Array(await file.arrayBuffer());
            if (this.generation !== generation || closeEditor !== finish || draft.bgType !== "image") return;
            draft.bgImage = sanitizeImageRef(`data:${file.type};base64,${obsidian.arrayBufferToBase64(bytes.buffer)}`);
            inp.value = "(imagen local cargada)";
            applyPreview();
          });
        } else {
          const g = condBox.createDiv({ cls: "mosaic-field" });
          g.createEl("label", { text: "Color sólido de fondo" });
          const col = g.createEl("input", { attr: { type: "color", value: draft.bgColor } });
          col.addEventListener("input", () => { draft.bgColor = normHex(col.value, draft.bgColor); applyPreview(); });
        }
      };
      refreshConditional();

      addField("Color de acento propio", (g) => {
        const row = g.createDiv({ cls: "mosaic-color-row" });
        const col = row.createEl("input", { attr: { type: "color", value: draft.accent || s.accent } });
        col.addEventListener("input", () => { draft.accent = normHex(col.value, s.accent); applyPreview(); });
        const clear = row.createEl("button", { cls: "mosaic-ghost-btn", text: "Usar global", attr: { type: "button" } });
        clear.addEventListener("click", () => { draft.accent = ""; col.value = s.accent; applyPreview(); });
      });

      addField(`Desenfoque ambiental (${draft.bgBlur} px)`, (g) => {
        const lbl = g.querySelector("label");
        const sl = g.createEl("input", { attr: { type: "range", min: "0", max: "40", step: "1", value: String(draft.bgBlur) } });
        sl.addEventListener("input", () => {
          draft.bgBlur = clamp(sl.value, 8, 0, 40);
          lbl.setText(`Desenfoque ambiental (${draft.bgBlur} px)`);
          applyPreview();
        });
      });

      addField(`Oscurecimiento ambiental (${draft.bgDim}%)`, (g) => {
        const lbl = g.querySelector("label");
        const sl = g.createEl("input", { attr: { type: "range", min: "0", max: "95", step: "5", value: String(draft.bgDim) } });
        sl.addEventListener("input", () => {
          draft.bgDim = clamp(sl.value, 48, 0, 95);
          lbl.setText(`Oscurecimiento ambiental (${draft.bgDim}%)`);
          applyPreview();
        });
      });

      const actions = drawer.createDiv({ cls: "mosaic-drawer-actions" });
      const resetBtn = actions.createEl("button", { cls: "mosaic-ghost-btn", text: "Restablecer", attr: { type: "button" } });
      const saveBtn = actions.createEl("button", { cls: "mosaic-cta", text: "Guardar tarjeta", attr: { type: "button" } });
      const saveProfile = async (profile) => {
        if (savingProfile) return;
        savingProfile = resetBtn.disabled = saveBtn.disabled = true;
        try {
          await this.plugin.saveProfile(vault.id, profile);
          if (this.generation === generation && closeEditor === finish) {
            finish();
            if (this.query) renderBody();
          }
          if (profile) new obsidian.Notice(`Tarjeta «${profile.title || vault.name}» guardada.`);
        } catch (error) {
          new obsidian.Notice("No se pudieron guardar los cambios en la tarjeta.");
          this.plugin.reportError(error);
        } finally {
          savingProfile = resetBtn.disabled = saveBtn.disabled = false;
        }
      };
      resetBtn.addEventListener("click", () => void saveProfile(null));
      saveBtn.addEventListener("click", () => void saveProfile(sanitizeVaultProfile(draft)));
    };

    /* ---------- Pie compacto ---------- */
    const footer = shell.createDiv({ cls: "mosaic-footer" });
    footer.createSpan({ cls: "mosaic-hints", text: "← → o deslizar para cambiar · Enter abre · E personaliza · / busca" });
    const manageBtn = footer.createEl("button", { cls: "mosaic-ghost-btn", text: "Gestionar o añadir bóvedas…", attr: { type: "button" } });
    manageBtn.addEventListener("click", () => {
      this.plugin.closeModal();
      window.open("obsidian://choose-vault");
    });

    /* ---------- Búsqueda y atajos de teclado ---------- */
    searchInput.addEventListener("input", () => {
      closeEditor?.();
      this.query = searchInput.value;
      this.activeIndex = 0;
      renderBody();
    });

    const onKeyDown = (ev) => {
      if (this.editingId) {
        if (ev.key === "Escape") {
          ev.stopPropagation();
          closeEditor?.();
        }
        return;
      }
      if (root.ownerDocument.activeElement === searchInput) {
        if (ev.key === "Enter" && filtered[this.activeIndex]) {
          ev.preventDefault();
          void this.openVaultCard(filtered[this.activeIndex]);
        } else if (ev.key === "Escape" && searchInput.value) {
          ev.stopPropagation();
          searchInput.value = "";
          this.query = "";
          renderBody();
        }
        return;
      }
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
        ev.preventDefault();
        goTo(this.activeIndex + 1);
      } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
        ev.preventDefault();
        goTo(this.activeIndex - 1);
      } else if (ev.key === "Enter" && filtered[this.activeIndex]) {
        ev.preventDefault();
        void this.openVaultCard(filtered[this.activeIndex]);
      } else if (ev.key === "/") {
        ev.preventDefault();
        searchInput.focus();
      } else if ((ev.key === "e" || ev.key === "E") && filtered[this.activeIndex]) {
        ev.preventDefault();
        openEditor(filtered[this.activeIndex], this.activeIndex);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    this.cleanups.push(() => window.removeEventListener("keydown", onKeyDown));

    renderBody();
  }
};

/* ---------- Acceso local a las bóvedas (backend) ---------- */
// Desktop-only IPC: these channels are internal to Obsidian, not public plugin API.
// No filesystem registry is edited and no notes from other vaults are read here.
class VaultBackend {
  constructor(app, ipc) {
    this.app = app;
    this.ipc = ipc;
  }
  list() {
    if (!this.ipc) return [{ id: "current", name: this.app.vault.getName(), current: true }];
    const current = this.ipc.sendSync("vault");
    const registry = this.ipc.sendSync("vault-list");
    if (!current || typeof current.path !== "string" || !registry || typeof registry !== "object") {
      throw new Error("Obsidian no devolvió un registro de bóvedas válido.");
    }
    return Object.entries(registry).filter(([, v]) => v && typeof v.path === "string").map(([id, v]) => ({
      id, path: v.path, current: v.path === current.path,
      name: v.path.replace(/\\/g, "/").replace(/\/$/, "").split("/").pop() || v.path,
      lastOpened: Number(v.ts) || 0,
    })).sort((a, b) => Number(b.current) - Number(a.current) || b.lastOpened - a.lastOpened || a.name.localeCompare(b.name));
  }
  open(id) {
    const vault = this.list().find((v) => v.id === id);
    if (!vault) throw new Error("La bóveda ya no está registrada.");
    if (vault.current) return false;
    if (!this.ipc || this.ipc.sendSync("vault-open", vault.path, false) !== true) {
      throw new Error("Obsidian no aceptó la apertura de la bóveda.");
    }
    return true;
  }
}

class DashboardModal extends obsidian.Modal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    this.hasInitialInputFocus = false;
    this.modalEl.addClass("mosaic-modal");
    this.modalEl.setAttr("aria-label", "Mosaic: selector interactivo de bóvedas");
    this.modalEl.setAttr("tabindex", "-1");
    this.setTitle("Mosaic-Backend");
  }
  onOpen() {
    this.renderer = new DashboardView(this.app, this.plugin, this.contentEl);
    this.renderer.load();
    this.modalEl.focus({ preventScroll: true });
  }
  onClose() {
    this.renderer?.unload();
    this.contentEl.empty();
    if (this.plugin.modal === this) this.plugin.modal = null;
  }
}

var DashboardPlugin = class extends obsidian.Plugin {
  async onload() {
    this.modal = null;
    this.switching = false;
    this.disposed = false;
    let ipc = null;
    if (obsidian.Platform.isDesktopApp) {
      try { ipc = window.require("electron").ipcRenderer; }
      catch (error) { this.reportError(error); }
      try {
        const fs = window.require("fs");
        const path = window.require("path");
        if (fs?.mkdirSync && path?.join) {
          this.sharedStore = new SharedSettingsStore(fs, path, sharedDirectory(
            path, window.require("os"), window.require("process")
          ));
        }
      } catch (error) {
        this.sharedUnavailable = true;
        this.reportError(error);
        new obsidian.Notice("No se pudo acceder a los ajustes compartidos de Mosaic.");
      }
    }
    this.backend = new VaultBackend(this.app, ipc);
    try {
      await this.loadSettings();
    } catch (error) {
      if (!this.sharedStore || !this.settings) throw error;
      this.sharedStore = null;
      this.sharedUnavailable = true;
      this.reportError(error);
      new obsidian.Notice("No se pudieron cargar los ajustes compartidos de Mosaic.");
    }
    if (this.sharedStore) {
      const reload = () => {
        if (this.syncSharedSafely()) this.refreshViews();
      };
      try {
        const watcher = this.sharedStore.watch(reload);
        watcher.on("error", error => this.reportError(error));
        this.register(() => watcher.close());
      } catch (error) {
        this.reportError(error);
      }
      this.registerDomEvent(window, "focus", reload);
    }

    // Retira pestañas antiguas `dashboard-view` heredadas de 0.1.0 sin perder notas ni Canvas.
    const plugin = this;
    this.registerView(VIEW_TYPE_DASHBOARD, (leaf) => new class extends obsidian.ItemView {
      getViewType() { return VIEW_TYPE_DASHBOARD; }
      getDisplayText() { return "Mosaic"; }
      async onOpen() {
        this.contentEl.createEl("button", { text: "Abrir Mosaic" }).addEventListener("click", () => plugin.activateView());
      }
    }(leaf));

    this.addRibbonIcon("layers", "Mosaic-Backend: selector de bóvedas", () => this.activateView());
    this.addCommand({ id: "open", name: "Abrir selector de bóvedas", callback: () => this.activateView() });
    this.addCommand({ id: "switch-vault", name: "Cambiar de bóveda", callback: () => this.activateView() });
    this.addSettingTab(new DashboardSettingTab(this.app, this));

    this.app.workspace.onLayoutReady(() => {
      if (this.disposed) return;
      for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_DASHBOARD)) leaf.detach();
      if (this.settings.showSelectorOnStartup) this.activateView();
    });
  }
  reportError(error) {
    console.error("[Mosaic]", error instanceof Error ? error.message : "Error de acceso a bóvedas");
  }
  activateView() {
    if (this.disposed) return;
    if (this.modal) return;
    this.syncSharedSafely();
    this.modal = new DashboardModal(this);
    this.modal.open();
  }
  closeModal() {
    this.modal?.close();
  }
  async switchVault(id) {
    if (this.switching) return;
    this.switching = true;
    try {
      // Save settings before opening a destination; a failed save must keep this window open.
      await this.pendingProfileSave;
      await this.saveData(this.sharedStore ? this.localSettings : this.settings);
      this.syncSharedSafely();
      const opened = this.backend.open(id);
      if (opened && this.settings.closeOnVaultSwitch) window.close();
    } finally {
      this.switching = false;
    }
  }
  refreshViews() {
    const renderer = this.modal?.renderer;
    if (!renderer) return;
    if (renderer.editingId) {
      renderer.refreshWhenClosed = true;
      return;
    }
    renderer.viewMode = this.settings.viewMode;
    renderer.transitionMode = this.settings.transitionMode;
    renderer.renderSoon();
  }
  async portableImage(source) {
    const ref = sanitizeImageRef(source);
    if (!ref || /^(data:|https:\/\/)/i.test(ref)) return ref;
    const file = this.app.vault.getAbstractFileByPath(ref);
    const extension = file instanceof obsidian.TFile ? file.extension.toLowerCase() : "";
    const mime = Object.hasOwn(IMAGE_MIME_TYPES, extension) ? IMAGE_MIME_TYPES[extension] : null;
    if (!mime || file.stat.size > MAX_IMAGE_BYTES) throw new Error("La portada debe ser una imagen PNG, JPEG, WebP o GIF de hasta 3 MiB.");
    const bytes = await this.app.vault.readBinary(file);
    if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE_BYTES) throw new Error("Tamaño de portada no válido.");
    return `data:${mime};base64,${obsidian.arrayBufferToBase64(bytes)}`;
  }
  async legacyImage(source) {
    try {
      return await this.portableImage(source);
    } catch (error) {
      this.reportError(error);
      return "";
    }
  }
  syncShared(force = false) {
    if (!this.sharedStore) return false;
    const changed = this.sharedStore.refresh();
    if (!changed && !force) return false;
    const preferences = Object.fromEntries(SHARED_PREFERENCES.map(key => [
      key, this.sharedStore.records.get(key)?.value ?? DEFAULT_SETTINGS[key],
    ]));
    const vaultProfiles = Object.fromEntries(
      [...this.sharedStore.records]
        .filter(([key, { value }]) => SHARED_PROFILE_KEY.test(key) && value && typeof value === "object")
        .map(([key, { value }]) => [key.slice(6), value])
    );
    Object.assign(this.settings, sanitizeSettings({
      ...preferences, vaultProfiles, showSelectorOnStartup: this.settings.showSelectorOnStartup,
    }));
    return true;
  }
  syncSharedSafely() {
    try {
      return this.syncShared();
    } catch (error) {
      this.reportError(error);
      return false;
    }
  }
  async loadSettings() {
    const data = await this.loadData();
    // Las versiones anteriores guardaban openOnStartup=true incluso sin elección del usuario.
    this.settings = { ...(data || {}), ...sanitizeSettings(data) };
    this.localSettings = { ...(data || {}) };
    if (!this.sharedStore) return;
    const store = this.sharedStore;
    store.refresh();
    for (const key of SHARED_PREFERENCES) {
      if (store.records.has(key)) continue;
      const value = key === "bgImage" ? await this.legacyImage(this.settings[key]) : this.settings[key];
      store.write(key, value, true);
    }
    for (const [id, profile] of Object.entries(this.settings.vaultProfiles)) {
      const key = `vault-${id}`;
      if (store.records.has(key)) continue;
      const bgImage = await this.legacyImage(profile.bgImage);
      store.write(key, { ...profile, bgImage }, true);
    }
    this.syncShared(true);
  }
  async saveSettings(key, refresh = true) {
    if (this.sharedUnavailable) throw new Error("Los ajustes compartidos de Mosaic no están disponibles.");
    if (!this.sharedStore) {
      await this.saveData(this.settings);
    } else if (key === "showSelectorOnStartup") {
      this.localSettings.showSelectorOnStartup = this.settings.showSelectorOnStartup;
      await this.saveData(this.localSettings);
    } else {
      try {
        const value = key === "bgImage" ? await this.portableImage(this.settings[key]) : this.settings[key];
        this.sharedStore.write(key, value);
      } finally {
        this.syncShared(true);
      }
    }
    if (refresh) this.refreshViews();
  }
  async saveProfile(id, profile) {
    const save = async () => {
      if (this.sharedUnavailable) throw new Error("Los perfiles compartidos de Mosaic no están disponibles.");
      if (this.sharedStore) {
        if (profile) profile = { ...profile, bgImage: await this.portableImage(profile.bgImage) };
        this.sharedStore.write(`vault-${id}`, profile);
        this.syncShared();
      } else {
        const vaultProfiles = { ...this.settings.vaultProfiles };
        if (profile) vaultProfiles[id] = profile;
        else delete vaultProfiles[id];
        await this.saveData({ ...this.settings, vaultProfiles });
        this.settings.vaultProfiles = vaultProfiles;
      }
    };
    const pending = save();
    this.pendingProfileSave = pending;
    try {
      await pending;
    } finally {
      if (this.pendingProfileSave === pending) this.pendingProfileSave = null;
    }
  }
  onunload() {
    this.disposed = true;
    this.closeModal();
  }
};

module.exports = DashboardPlugin;
module.exports._internals = {
  DEFAULT_SETTINGS,
  ANIM_PRESETS,
  TRANSITION_MODES,
  VIEW_MODES,
  sanitizeSettings,
  sanitizeVaultProfile,
  sanitizeImageRef,
  SharedSettingsStore,
  sharedDirectory,
  filterVaults,
  nextIndex,
};
