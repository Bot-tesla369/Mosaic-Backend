/*
 * Dashboard — panel con notas recientes, carpetas y red neuronal del vault.
 * JavaScript plano (CommonJS), sin paso de compilación.
 * Autor: Daniel. Coautores: Claude (Anthropic) y ChatGPT (OpenAI).
 * Licencia MIT.
 */
"use strict";

const obsidian = require("obsidian");

/* ---------- Registro de secciones ---------- */
var registry = [];
function registerSection(s) {
  const i = registry.findIndex((r) => r.id === s.id);
  if (i >= 0) registry[i] = s;
  else registry.push(s);
}
function getSections() {
  return [...registry].sort((a, b) => a.order - b.order);
}

/* ---------- Ajustes ---------- */
var DEFAULT_SETTINGS = {
  recentCount: 10,
  hiddenFolders: "",
  bgMode: "color",
  bgColor: "#000000",
  bgImage: "",
  bgBlur: 8,
  bgDim: 60,
  accent: "#ff1744",
  openOnStartup: true,
  closeOnVaultSwitch: true,
  enabledSections: {},
  graphMaxNodes: 150
};
function hiddenFolderList(s) {
  return s.hiddenFolders.split("\n").map((l) => l.trim().replace(/\/$/, "")).filter(Boolean);
}
var userIgnored = () => false;
function setUserIgnored(fn) {
  userIgnored = fn;
}
function isHidden(path, s) {
  if (path === "node_modules" || path.startsWith("node_modules/") || path.includes("/node_modules")) return true;
  if (userIgnored(path)) return true;
  return hiddenFolderList(s).some((f) => path === f || path.startsWith(f + "/"));
}
var DashboardSettingTab = class extends obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    const s = this.plugin.settings;
    const save = async () => this.plugin.saveSettings();
    containerEl.empty();
    new obsidian.Setting(containerEl).setName("Abrir al iniciar").setDesc("Abre el dashboard al arrancar Obsidian.").addToggle((t) => t.setValue(s.openOnStartup).onChange(async (v) => {
      s.openOnStartup = v;
      await save();
    }));
    new obsidian.Setting(containerEl).setName("Cerrar la ventana anterior al cambiar de bóveda").setDesc("Se cierra solo después de que Obsidian acepte abrir el destino. Desactívalo para conservar ambas ventanas.").addToggle((t) => t.setValue(s.closeOnVaultSwitch).onChange(async (v) => {
      s.closeOnVaultSwitch = v;
      await save();
    }));
    new obsidian.Setting(containerEl).setName("Notas recientes").setDesc("Cu\xE1ntas notas modificadas mostrar.").addSlider((sl) => sl.setLimits(3, 50, 1).setValue(s.recentCount).setDynamicTooltip().onChange(async (v) => {
      s.recentCount = v;
      await save();
    }));
    new obsidian.Setting(containerEl).setName("Carpetas ocultas").setDesc("Una ruta por l\xEDnea. Se excluyen de todas las secciones.").addTextArea((t) => t.setPlaceholder("Plantillas\nArchivo/Viejo").setValue(s.hiddenFolders).onChange(async (v) => {
      s.hiddenFolders = v;
      await save();
    }));
    new obsidian.Setting(containerEl).setName("Nodos m\xE1ximos del grafo").setDesc("Limita la red neuronal a las notas con m\xE1s enlaces.").addSlider((sl) => sl.setLimits(20, 600, 10).setValue(s.graphMaxNodes).setDynamicTooltip().onChange(async (v) => {
      s.graphMaxNodes = v;
      await save();
    }));
    new obsidian.Setting(containerEl).setName("Apariencia").setHeading();
    new obsidian.Setting(containerEl).setName("Color de acento").addColorPicker((c) => c.setValue(s.accent).onChange(async (v) => {
      s.accent = v;
      await save();
    }));
    new obsidian.Setting(containerEl).setName("Tipo de fondo").addDropdown((d) => d.addOption("color", "Color s\xF3lido").addOption("image", "Imagen").setValue(s.bgMode).onChange(async (v) => {
      s.bgMode = v;
      await save();
      this.display();
    }));
    if (s.bgMode === "color") {
      new obsidian.Setting(containerEl).setName("Color de fondo").addColorPicker((c) => c.setValue(s.bgColor).onChange(async (v) => {
        s.bgColor = v;
        await save();
      }));
    } else {
      new obsidian.Setting(containerEl).setName("Imagen de fondo").setDesc("Ruta dentro del vault (p. ej. Adjuntos/fondo.jpg) o URL https://\u2026").addText((t) => t.setValue(s.bgImage).onChange(async (v) => {
        s.bgImage = v.trim();
        await save();
      }));
      new obsidian.Setting(containerEl).setName("Desenfoque (px)").addSlider((sl) => sl.setLimits(0, 40, 1).setValue(s.bgBlur).setDynamicTooltip().onChange(async (v) => {
        s.bgBlur = v;
        await save();
      }));
      new obsidian.Setting(containerEl).setName("Oscurecimiento (%)").addSlider((sl) => sl.setLimits(0, 95, 5).setValue(s.bgDim).setDynamicTooltip().onChange(async (v) => {
        s.bgDim = v;
        await save();
      }));
    }
    new obsidian.Setting(containerEl).setName("Secciones").setHeading();
    for (const sec of getSections()) {
      new obsidian.Setting(containerEl).setName(sec.title).addToggle((t) => {
        var _a;
        return t.setValue((_a = s.enabledSections[sec.id]) != null ? _a : true).onChange(async (v) => {
          s.enabledSections[sec.id] = v;
          await save();
        });
      });
    }
  }
};

/* ---------- Vista ---------- */
var VIEW_TYPE_DASHBOARD = "dashboard-view";
var DashboardView = class extends obsidian.Component {
  constructor(app, plugin, contentEl) {
    super();
    this.app = app;
    this.contentEl = contentEl;
    this.plugin = plugin;
    this.cleanups = [];
    this.dirty = false;
    this.renderSoon = obsidian.debounce(() => {
      void this.render();
    }, 1500, true);
  }
  onload() {
    const changed = () => this.onVaultChanged();
    this.registerEvent(this.app.vault.on("modify", changed));
    this.registerEvent(this.app.vault.on("create", changed));
    this.registerEvent(this.app.vault.on("delete", changed));
    this.registerEvent(this.app.vault.on("rename", changed));
    this.registerEvent(this.app.metadataCache.on("resolved", changed));
    void this.render();
  }
  onunload() {
    this.generation = (this.generation || 0) + 1;
    this.renderSoon.cancel();
    this.runCleanups();
  }
  onVaultChanged() {
    this.dirty = true;
    this.renderSoon();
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
  renderVaults(wrap) {
    const section = wrap.createEl("section", { cls: "mosaic-vaults", attr: { "aria-label": "Selector de bóvedas" } });
    section.createEl("h2", { text: "🗂️ Tus bóvedas" });
    const filter = section.createEl("input", { cls: "dash-filter", attr: {
      type: "search", placeholder: "Buscar una bóveda…", "aria-label": "Buscar una bóveda"
    } });
    const grid = section.createDiv({ cls: "mosaic-vault-grid" });
    let vaults;
    try {
      vaults = this.plugin.backend.list();
    } catch (error) {
      section.createEl("p", { cls: "dash-empty", text: "No se pudo leer la lista de bóvedas. Puedes usar el selector de Obsidian." });
      this.plugin.reportError(error);
      vaults = [];
    }
    const draw = () => {
      grid.empty();
      const query = filter.value.trim().toLocaleLowerCase();
      const matches = vaults.filter((v) => v.name.toLocaleLowerCase().includes(query));
      for (const vault of matches) {
        const card = grid.createEl("button", { cls: "mosaic-vault-card", attr: {
          "aria-label": vault.current ? `${vault.name}: bóveda actual` : `Abrir bóveda ${vault.name}`,
          "aria-current": vault.current ? "true" : "false"
        } });
        obsidian.setIcon(card.createSpan({ cls: "mosaic-vault-icon" }), vault.current ? "folder-open" : "vault");
        card.createSpan({ cls: "mosaic-vault-name", text: vault.name });
        card.createSpan({ cls: "mosaic-vault-status", text: vault.current ? "Actual · Ir a mis notas" : "Abrir bóveda →" });
        card.addEventListener("click", async () => {
          if (this.plugin.switching) return;
          card.disabled = true;
          try {
            if (vault.current) this.plugin.closeModal();
            else await this.plugin.switchVault(vault.id);
          } catch (error) {
            new obsidian.Notice("No se pudo abrir la bóveda. La ventana actual permanece abierta.");
            this.plugin.reportError(error);
          } finally {
            card.disabled = false;
          }
        });
      }
      if (!matches.length) grid.createEl("p", { cls: "dash-empty", text: query ? "No hay bóvedas con ese nombre." : "No hay otras bóvedas disponibles." });
    };
    filter.addEventListener("input", draw);
    draw();
    const manage = section.createEl("button", { text: "Gestionar o añadir bóvedas…" });
    manage.addEventListener("click", () => {
      this.plugin.closeModal();
      window.open("obsidian://choose-vault");
    });
  }
  backgroundUrl() {
    const src = this.plugin.settings.bgImage;
    if (!src) return null;
    if (/^(https?|data|app):/i.test(src)) return src;
    const f = this.app.vault.getAbstractFileByPath(src);
    return f instanceof obsidian.TFile ? this.app.vault.getResourcePath(f) : null;
  }
  async render() {
    const generation = this.generation = (this.generation || 0) + 1;
    this.runCleanups();
    this.dirty = false;
    const s = this.plugin.settings;
    const root = this.contentEl;
    root.empty();
    root.addClass("dash-root");
    root.style.setProperty("--dash-accent", s.accent);
    const bg = root.createDiv({ cls: "dash-bg" });
    const url = s.bgMode === "image" ? this.backgroundUrl() : null;
    if (url) {
      bg.style.backgroundImage = `url("${url.replace(/"/g, '\\"')}")`;
      bg.style.filter = `blur(${s.bgBlur}px)`;
      root.createDiv({ cls: "dash-dim" }).style.background = `rgba(0,0,0,${s.bgDim / 100})`;
    } else {
      bg.style.background = s.bgColor;
    }
    const wrap = root.createDiv({ cls: "dash-scroll" }).createDiv({ cls: "dash-wrap" });
    const head = wrap.createDiv({ cls: "dash-header" });
    const titles = head.createDiv();
    titles.createEl("h1", { text: this.app.vault.getName() });
    const notes = this.app.vault.getMarkdownFiles().length;
    titles.createDiv({ cls: "dash-sub-title", text: `${window.moment().locale("es").format("dddd, D [de] MMMM")} \xB7 ${notes} notas` });
    const actions = head.createDiv({ cls: "dash-actions" });
    const btn = (icon, label, fn) => {
      const b = actions.createEl("button", { cls: "dash-btn", attr: { "aria-label": label } });
      obsidian.setIcon(b, icon);
      b.onClickEvent(fn);
    };
    btn("vault", "Cambiar de bóveda", () => this.plugin.openVaultSwitcher());
    btn("arrow-left", "Volver a las notas", () => this.plugin.closeModal());
    btn("refresh-cw", "Actualizar", () => {
      void this.render();
    });
    btn("settings", "Ajustes", () => {
      const setting = this.app.setting;
      setting.open();
      setting.openTabById(this.plugin.manifest.id);
    });
    this.renderVaults(wrap);
    const grid = wrap.createDiv({ cls: "dash-grid" });
    const ctx = {
      app: this.app,
      settings: s,
      openFile: (path, newLeaf) => {
        const f = this.app.vault.getAbstractFileByPath(path);
        if (f instanceof obsidian.TFile) {
          this.plugin.closeModal();
          void this.app.workspace.getLeaf(newLeaf ? "tab" : false).openFile(f);
        }
      },
      onCleanup: (fn) => this.cleanups.push(fn)
    };
    for (const sec of getSections()) {
      if (generation !== this.generation || !this.plugin.modal) return;
      if (s.enabledSections[sec.id] === false) continue;
      const card = grid.createDiv({ cls: `dash-card${sec.size === "wide" ? " dash-wide" : ""}` });
      const h = card.createDiv({ cls: "dash-card-head" });
      obsidian.setIcon(h.createSpan({ cls: "dash-card-icon" }), sec.icon);
      h.createSpan({ text: sec.title });
      const body = card.createDiv({ cls: "dash-card-body" });
      try {
        await sec.render(body, ctx);
      } catch (e) {
        console.error(`[Dashboard] secci\xF3n ${sec.id}`, e);
        body.createDiv({ cls: "dash-empty", text: "Error al cargar esta secci\xF3n." });
      }
    }
  }
};

function makeKeyboardAction(el) {
  el.setAttr("tabindex", "0");
  el.setAttr("role", "button");
  el.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      el.dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: event.ctrlKey, metaKey: event.metaKey }));
    }
  });
}

/* ---------- Sección: notas recientes ---------- */
var recentSection = {
  id: "recent",
  title: "Notas recientes",
  icon: "clock",
  order: 10,
  render(el, ctx) {
    const files = ctx.app.vault.getMarkdownFiles().filter((f) => !isHidden(f.path, ctx.settings)).sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, ctx.settings.recentCount);
    if (!files.length) {
      el.createDiv({ cls: "dash-empty", text: "No hay notas todav\xEDa." });
      return;
    }
    const list = el.createEl("ul", { cls: "dash-list" });
    for (const f of files) {
      const li = list.createEl("li", { cls: "dash-item" });
      li.createSpan({ cls: "dash-item-name", text: f.basename });
      li.createSpan({ cls: "dash-item-meta", text: window.moment(f.stat.mtime).locale("es").fromNow() });
      if (f.parent && f.parent.path !== "/") li.setAttr("title", f.path);
      makeKeyboardAction(li);
      li.onClickEvent((e) => ctx.openFile(f.path, e.ctrlKey || e.metaKey || e.button === 1));
    }
  }
};

/* ---------- Sección: carpetas ---------- */
function countNotes(folder) {
  let n = 0;
  for (const c of folder.children) {
    if (c instanceof obsidian.TFile && c.extension === "md") n++;
    else if (c instanceof obsidian.TFolder) n += countNotes(c);
  }
  return n;
}
var foldersSection = {
  id: "folders",
  title: "Carpetas",
  icon: "folder",
  order: 20,
  render(el, ctx) {
    const s = ctx.settings;
    const filter = el.createEl("input", { cls: "dash-filter", attr: { type: "search", placeholder: "Filtrar notas\u2026" } });
    const list = el.createEl("ul", { cls: "dash-list" });
    const renderFolder = (parent, folder, depth) => {
      const subs = folder.children.filter((c) => c instanceof obsidian.TFolder && !isHidden(c.path, s)).sort((a, b) => a.name.localeCompare(b.name));
      for (const sub of subs) {
        const li = parent.createEl("li", { cls: "dash-folder" });
        const head = li.createDiv({ cls: "dash-item" });
        head.style.paddingLeft = `${8 + depth * 14}px`;
        const caret = head.createSpan({ cls: "dash-caret", text: "\u25B8" });
        head.createSpan({ cls: "dash-item-name", text: sub.name });
        head.createSpan({ cls: "dash-badge", text: String(countNotes(sub)) });
        const body = li.createEl("ul", { cls: "dash-list dash-sub" });
        body.hide();
        let built = false;
        makeKeyboardAction(head);
        head.setAttr("aria-expanded", "false");
        head.onClickEvent(() => {
          if (!built) {
            renderFolder(body, sub, depth + 1);
            const notes = sub.children.filter((c) => c instanceof obsidian.TFile && c.extension === "md").sort((a, b) => b.stat.mtime - a.stat.mtime);
            for (const f of notes) {
              const n = body.createEl("li", { cls: "dash-item dash-note" });
              n.style.paddingLeft = `${22 + depth * 14}px`;
              n.createSpan({ cls: "dash-item-name", text: f.basename });
              makeKeyboardAction(n);
              n.onClickEvent((e) => ctx.openFile(f.path, e.ctrlKey || e.metaKey));
            }
            built = true;
          }
          const open = !body.isShown();
          body.toggle(open);
          head.setAttr("aria-expanded", String(open));
          caret.setText(open ? "\u25BE" : "\u25B8");
        });
      }
    };
    renderFolder(list, ctx.app.vault.getRoot(), 0);
    const results = el.createEl("ul", { cls: "dash-list" });
    results.hide();
    filter.addEventListener("input", () => {
      var _a, _b, _c;
      const q = filter.value.trim().toLowerCase();
      results.empty();
      list.toggle(!q);
      results.toggle(!!q);
      if (!q) return;
      const hits = ctx.app.vault.getMarkdownFiles().filter((f) => !isHidden(f.path, s) && f.path.toLowerCase().includes(q)).slice(0, 30);
      for (const f of hits) {
        const li = results.createEl("li", { cls: "dash-item dash-note" });
        li.createSpan({ cls: "dash-item-name", text: f.basename });
        li.createSpan({ cls: "dash-item-meta", text: ((_a = f.parent) == null ? void 0 : _a.path) === "/" ? "" : (_c = (_b = f.parent) == null ? void 0 : _b.path) != null ? _c : "" });
        makeKeyboardAction(li);
        li.onClickEvent((e) => ctx.openFile(f.path, e.ctrlKey || e.metaKey));
      }
      if (!hits.length) results.createDiv({ cls: "dash-empty", text: "Sin resultados." });
    });
  }
};

/* ---------- Sección: red neuronal ---------- */
var graphSection = {
  id: "graph",
  title: "Red neuronal",
  icon: "brain-circuit",
  order: 30,
  size: "wide",
  render(el, ctx) {
    var _a, _b;
    const s = ctx.settings;
    const links = ctx.app.metadataCache.resolvedLinks;
    const deg = /* @__PURE__ */ new Map();
    const pairs = [];
    for (const src in links) {
      if (isHidden(src, s)) continue;
      for (const dst in links[src]) {
        if (dst === src || isHidden(dst, s) || !dst.endsWith(".md")) continue;
        pairs.push([src, dst]);
        deg.set(src, ((_a = deg.get(src)) != null ? _a : 0) + 1);
        deg.set(dst, ((_b = deg.get(dst)) != null ? _b : 0) + 1);
      }
    }
    const top = [...deg.entries()].sort((a, b) => b[1] - a[1]).slice(0, s.graphMaxNodes);
    if (!top.length) {
      el.createDiv({ cls: "dash-empty", text: "A\xFAn no hay enlaces entre notas." });
      return;
    }
    const index = /* @__PURE__ */ new Map();
    const nodes = top.map(([id, d], i) => {
      index.set(id, i);
      const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 150;
      return { id, label: id.replace(/^.*\//, "").replace(/\.md$/, ""), x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, deg: d };
    });
    const edges = [];
    const seen = /* @__PURE__ */ new Set();
    for (const [a, b] of pairs) {
      const ia = index.get(a), ib = index.get(b);
      if (ia === void 0 || ib === void 0) continue;
      const k = ia < ib ? `${ia}-${ib}` : `${ib}-${ia}`;
      if (seen.has(k)) continue;
      seen.add(k);
      edges.push({ a: ia, b: ib });
    }
    el.createDiv({ cls: "dash-item-meta", text: `${nodes.length} notas \xB7 ${edges.length} conexiones` });
    const canvas = el.createEl("canvas", { cls: "dash-graph" });
    const c2d = canvas.getContext("2d");
    if (!c2d) return;
    const g = c2d;
    const fontFamily = getComputedStyle(el).getPropertyValue("--font-interface").trim() || "sans-serif";
    let W = 600, H = 380, alpha = 1, hover = -1, raf = 0;
    let panX = 0, panY = 0, zoom = 1;
    const radius = (n) => 2.5 + Math.sqrt(n.deg) * 1.4;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      W = canvas.clientWidth || 600;
      H = canvas.clientHeight || 380;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const step = () => {
      for (let i = 0; i < nodes.length; i++) {
        const p = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const q = nodes[j];
          let dx = p.x - q.x, dy = p.y - q.y;
          const d2 = dx * dx + dy * dy + 0.01;
          if (d2 > 9e4) continue;
          const f = 900 / d2 * alpha;
          dx *= f;
          dy *= f;
          p.vx += dx;
          p.vy += dy;
          q.vx -= dx;
          q.vy -= dy;
        }
      }
      for (const e of edges) {
        const p = nodes[e.a], q = nodes[e.b];
        const dx = q.x - p.x, dy = q.y - p.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = (d - 45) / d * 0.04 * alpha;
        p.vx += dx * f;
        p.vy += dy * f;
        q.vx -= dx * f;
        q.vy -= dy * f;
      }
      for (const n of nodes) {
        n.vx -= n.x * 4e-3 * alpha;
        n.vy -= n.y * 4e-3 * alpha;
        n.vx *= 0.6;
        n.vy *= 0.6;
        n.x += n.vx;
        n.y += n.vy;
      }
      alpha *= 0.985;
    };
    const toScreen = (n) => [W / 2 + (n.x + panX) * zoom, H / 2 + (n.y + panY) * zoom];
    const draw = () => {
      g.clearRect(0, 0, W, H);
      const neigh = /* @__PURE__ */ new Set();
      if (hover >= 0) for (const e of edges) {
        if (e.a === hover) neigh.add(e.b);
        if (e.b === hover) neigh.add(e.a);
      }
      g.lineWidth = 1;
      for (const e of edges) {
        const [x1, y1] = toScreen(nodes[e.a]), [x2, y2] = toScreen(nodes[e.b]);
        const hot = hover >= 0 && (e.a === hover || e.b === hover);
        g.strokeStyle = hot ? s.accent : "rgba(255,255,255,0.12)";
        g.globalAlpha = hover >= 0 && !hot ? 0.4 : 1;
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
      }
      g.globalAlpha = 1;
      nodes.forEach((n, i) => {
        const [x, y] = toScreen(n);
        const r = radius(n) * Math.sqrt(zoom);
        const hot = i === hover || neigh.has(i);
        g.fillStyle = hot || hover < 0 ? s.accent : "rgba(255,255,255,0.25)";
        g.shadowColor = s.accent;
        g.shadowBlur = i === hover ? 14 : 0;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      });
      g.shadowBlur = 0;
      g.font = `11px ${fontFamily}`;
      g.fillStyle = "rgba(255,255,255,0.85)";
      nodes.forEach((n, i) => {
        if (i !== hover && !neigh.has(i) && (n.deg < 6 || zoom < 0.9)) return;
        const [x, y] = toScreen(n);
        g.fillText(n.label, x + radius(n) + 3, y + 4);
      });
    };
    const loop = () => {
      step();
      draw();
      raf = alpha > 0.02 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      alpha = Math.max(alpha, 0.3);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const pick = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const mx = ev.clientX - rect.left, my = ev.clientY - rect.top;
      let best = -1, bd = 144;
      nodes.forEach((n, i) => {
        const [x, y] = toScreen(n);
        const d = (x - mx) ** 2 + (y - my) ** 2;
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    let drag = null;
    canvas.addEventListener("mousedown", (ev) => {
      drag = { x: ev.clientX, y: ev.clientY, moved: false };
    });
    canvas.addEventListener("mousemove", (ev) => {
      if (drag && ev.buttons) {
        const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
        panX += dx / zoom;
        panY += dy / zoom;
        drag.x = ev.clientX;
        drag.y = ev.clientY;
        draw();
        return;
      }
      const h = pick(ev);
      if (h !== hover) {
        hover = h;
        canvas.classList.toggle("is-pointer", h >= 0);
        draw();
      }
    });
    canvas.addEventListener("mouseup", (ev) => {
      const moved = drag == null ? void 0 : drag.moved;
      drag = null;
      if (moved) return;
      const i = pick(ev);
      if (i >= 0) ctx.openFile(nodes[i].id, ev.ctrlKey || ev.metaKey || ev.button === 1);
    });
    canvas.addEventListener("mouseleave", () => {
      drag = null;
      hover = -1;
      draw();
    });
    canvas.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      zoom = Math.min(4, Math.max(0.25, zoom * (ev.deltaY < 0 ? 1.1 : 0.9)));
      draw();
    }, { passive: false });
    canvas.addEventListener("dblclick", () => {
      panX = panY = 0;
      zoom = 1;
      kick();
    });
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    resize();
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    });
  }
};

/* ---------- Secciones incluidas ---------- */
function registerBuiltinSections() {
  registerSection(recentSection);
  registerSection(foldersSection);
  registerSection(graphSection);
}

/* ---------- Acceso local a las bóvedas ---------- */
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
      lastOpened: Number(v.ts) || 0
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
    this.modalEl.addClass("mosaic-modal");
    this.modalEl.setAttr("aria-label", "Mosaic: dashboard y selector de bóvedas");
    this.setTitle("Mosaic · Tu espacio de trabajo");
  }
  onOpen() {
    this.renderer = new DashboardView(this.app, this.plugin, this.contentEl);
    this.renderer.load();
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
    await this.loadSettings();
    registerBuiltinSections();
    const mc = this.app.metadataCache;
    if (typeof mc.isUserIgnored === "function") setUserIgnored((p) => mc.isUserIgnored(p));
    let ipc = null;
    if (obsidian.Platform.isDesktopApp) {
      try { ipc = window.require("electron").ipcRenderer; }
      catch (error) { this.reportError(error); }
    }
    this.backend = new VaultBackend(this.app, ipc);
    // Old workspace tabs can be restored once, then replaced by the modal.
    const plugin = this;
    this.registerView(VIEW_TYPE_DASHBOARD, (leaf) => new class extends obsidian.ItemView {
      getViewType() { return VIEW_TYPE_DASHBOARD; }
      getDisplayText() { return "Mosaic"; }
      async onOpen() {
        this.contentEl.createEl("button", { text: "Abrir Mosaic" }).addEventListener("click", () => plugin.activateView());
      }
    }(leaf));
    this.addRibbonIcon("layout-dashboard", "Mosaic: dashboard y bóvedas", () => this.activateView());
    this.addCommand({ id: "open", name: "Abrir panel flotante", callback: () => this.activateView() });
    this.addCommand({ id: "switch-vault", name: "Cambiar de bóveda", callback: () => this.openVaultSwitcher() });
    this.addSettingTab(new DashboardSettingTab(this.app, this));
    this.app.workspace.onLayoutReady(() => {
      if (this.disposed) return;
      const legacy = this.app.workspace.getLeavesOfType(VIEW_TYPE_DASHBOARD);
      const shouldOpen = this.settings.openOnStartup || legacy.length > 0;
      for (const leaf of legacy) leaf.detach();
      if (shouldOpen) this.activateView();
    });
  }
  reportError(error) {
    console.error("[Mosaic]", error instanceof Error ? error.message : "Error de acceso a bóvedas");
  }
  activateView() {
    if (this.disposed) return;
    if (this.modal) return;
    this.modal = new DashboardModal(this);
    this.modal.open();
  }
  openVaultSwitcher() {
    this.activateView();
    const input = this.modal?.contentEl.querySelector(".mosaic-vaults input");
    input?.scrollIntoView({ block: "nearest" });
    input?.focus();
  }
  closeModal() {
    this.modal?.close();
  }
  async switchVault(id) {
    if (this.switching) return;
    this.switching = true;
    try {
      // Save settings before opening a destination; a failed save must keep this window open.
      await this.saveData(this.settings);
      const opened = this.backend.open(id);
      if (opened && this.settings.closeOnVaultSwitch) window.close();
    } finally {
      this.switching = false;
    }
  }
  refreshViews() {
    if (this.modal?.renderer) this.modal.renderer.renderSoon();
  }
  async loadSettings() {
    const data = await this.loadData();
    this.settings = { ...DEFAULT_SETTINGS, ...(data || {}), enabledSections: { ...(data?.enabledSections || {}) } };
    // One-time migration: existing installations get the requested startup hub.
    if (!data?.floatingHubMigrated) {
      this.settings.openOnStartup = true;
      this.settings.floatingHubMigrated = true;
      await this.saveData(this.settings);
    }
  }
  async saveSettings() {
    await this.saveData(this.settings);
    this.refreshViews();
  }
  onunload() {
    this.disposed = true;
    this.closeModal();
    setUserIgnored(() => false);
  }
};

module.exports = DashboardPlugin;
