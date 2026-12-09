/*!
 * Modern Cards for Home Assistant
 * Lightweight, modern versions of the default dashboard cards. No dependencies.
 *   custom:modern-tile-card            custom:modern-light-card
 *   custom:modern-entity-card          custom:modern-thermostat-card
 *   custom:modern-entities-card        custom:modern-sensor-card
 *   custom:modern-button-card          custom:modern-gauge-card
 *   custom:modern-glance-card          custom:modern-media-control-card
 *   custom:modern-heading-card         custom:modern-weather-forecast-card
 * Every card takes `accent_color` (any CSS colour or a Home Assistant colour name such as
 * "teal"); without it the theme's primary colour is used.
 * https://github.com/poudenes/HA-Default-Cards
 */
const VERSION = "0.1.0b5";
const DOCS = "https://github.com/poudenes/HA-Default-Cards";

/* ================================================================ helpers */

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cssSafe = (v) => String(v ?? "").replace(/[;{}<>"\\]/g, "");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const domainOf = (id) => String(id || "").split(".")[0];
const isNum = (v) => v !== null && v !== "" && v !== undefined && isFinite(Number(v));
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const UNAVAILABLE = new Set(["unavailable", "unknown"]);

/* Home Assistant colour names (the ui_color palette) map to theme variables. */
const HA_COLORS = new Set([
  "primary", "accent", "red", "pink", "purple", "deep-purple", "indigo", "blue", "light-blue", "cyan", "teal",
  "green", "light-green", "lime", "yellow", "amber", "orange", "deep-orange", "brown", "grey", "blue-grey",
  "black", "white", "disabled",
]);
const resolveColor = (c) => {
  if (!c) return "";
  const v = String(c).trim();
  if (v === "primary" || v === "accent") return `var(--${v}-color, #03a9f4)`;
  return HA_COLORS.has(v) ? `var(--${v}-color)` : cssSafe(v);
};

/* Domains with an on/off switch, and domains that are "pressed". */
const SWITCH_DOMAINS = new Set([
  "light", "switch", "fan", "input_boolean", "automation", "siren", "humidifier", "group", "remote", "media_player",
  "climate", "water_heater", "cover", "valve", "lock", "vacuum", "lawn_mower",
]);
const PRESS_DOMAINS = new Set(["button", "input_button", "scene", "script"]);
const ROW_SWITCH_DOMAINS = new Set(["light", "switch", "fan", "input_boolean", "automation", "siren", "humidifier", "group", "remote"]);
const ALWAYS_ACTIVE = new Set([
  "sensor", "number", "input_number", "select", "input_select", "counter", "weather", "text", "input_text", "date",
  "datetime", "time", "input_datetime", "event", "button", "input_button", "scene", "sun", "zone", "image", "camera",
]);

const isActive = (st) => {
  if (!st || UNAVAILABLE.has(st.state)) return false;
  const d = domainOf(st.entity_id);
  const s = st.state;
  if (ALWAYS_ACTIVE.has(d)) return true;
  switch (d) {
    case "climate": case "water_heater": case "humidifier": return s !== "off";
    case "media_player": return !["off", "idle", "standby"].includes(s);
    case "cover": case "valve": return !["closed"].includes(s);
    case "lock": return s !== "locked";
    case "person": case "device_tracker": return s === "home";
    case "alarm_control_panel": return s !== "disarmed";
    case "vacuum": return ["cleaning", "returning"].includes(s);
    case "lawn_mower": return s === "mowing";
    case "timer": return s === "active";
    case "update": return s === "on";
    default: return s === "on";
  }
};

const canToggle = (id) => SWITCH_DOMAINS.has(domainOf(id)) || PRESS_DOMAINS.has(domainOf(id));

const toggleEntity = (hass, id) => {
  const d = domainOf(id);
  const st = hass.states[id];
  const data = { entity_id: id };
  if (d === "lock") return hass.callService("lock", st?.state === "locked" ? "unlock" : "lock", data);
  if (d === "button" || d === "input_button") return hass.callService(d, "press", data);
  if (d === "scene" || d === "script") return hass.callService(d, "turn_on", data);
  if (d === "vacuum") return hass.callService("vacuum", isActive(st) ? "return_to_base" : "start", data);
  if (d === "lawn_mower") return hass.callService("lawn_mower", isActive(st) ? "dock" : "start_mowing", data);
  if (d === "cover" || d === "valve") return hass.callService(d, "toggle", data);
  return hass.callService("homeassistant", "toggle", data);
};

const fireEvent = (node, type, detail) =>
  node.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }));

const supports = (st, bit) => {
  const f = st?.attributes?.supported_features;
  return f === undefined ? true : (f & bit) !== 0;
};

/* ============================================================ translations */

const STRINGS = {
  en: {
    missing: "Entity not found", unavailable: "Unavailable", brightness: "Brightness", color_temp: "Colour temperature",
    colors: "Colour", kelvin: "Kelvin", now: "Now", target: "Target", low: "Low", high: "High", humidity: "Humidity", wind: "Wind",
    pressure: "Pressure", volume: "Volume", today: "Today", nothing_playing: "Nothing playing", run: "Run", min: "min",
    max: "max", no_history: "No history yet", off: "Off", forecast: "Forecast",
    ed_entity: "Entity", ed_entities: "Entities", ed_name: "Name", ed_title: "Title", ed_icon: "Icon",
    ed_accent_color: "Accent colour (CSS or HA colour name, optional)", ed_tap_action: "Tap action",
    ed_hold_action: "Hold action", ed_icon_tap_action: "Icon tap action", ed_show_state: "Show state",
    ed_show_name: "Show name", ed_show_icon: "Show icon", ed_vertical: "Vertical layout", ed_show_controls: "Show controls",
    ed_attribute: "Attribute (optional)", ed_unit: "Unit (optional)", ed_show_last_changed: "Show last changed",
    ed_show_header_toggle: "Header toggle", ed_columns: "Columns (0 = auto)", ed_heading: "Heading",
    ed_heading_style: "Style", ed_badges: "Badges", ed_use_light_color: "Use the light's colour as accent",
    ed_show_modes: "Show modes", ed_hours_to_show: "Hours to show", ed_graph: "Show graph", ed_min: "Minimum",
    ed_max: "Maximum", ed_needle: "Needle", ed_show_volume: "Show volume", ed_show_artwork: "Show artwork",
    ed_forecast_type: "Forecast type", ed_forecast_slots: "Forecast items", ed_show_forecast: "Show forecast",
    ed_show_details: "Show details", ed_secondary: "Secondary info",
  },
  nl: {
    missing: "Entiteit niet gevonden", unavailable: "Niet beschikbaar", brightness: "Helderheid",
    color_temp: "Kleurtemperatuur", colors: "Kleur", kelvin: "Kelvin", now: "Nu", target: "Doel", low: "Laag", high: "Hoog",
    humidity: "Vochtigheid", wind: "Wind", pressure: "Luchtdruk", volume: "Volume", today: "Vandaag",
    nothing_playing: "Er speelt niets", run: "Start", min: "min", max: "max", no_history: "Nog geen geschiedenis",
    off: "Uit", forecast: "Verwachting",
    ed_entity: "Entiteit", ed_entities: "Entiteiten", ed_name: "Naam", ed_title: "Titel", ed_icon: "Icoon",
    ed_accent_color: "Accentkleur (CSS of HA-kleurnaam, optioneel)", ed_tap_action: "Actie bij tikken",
    ed_hold_action: "Actie bij vasthouden", ed_icon_tap_action: "Actie bij tikken op icoon", ed_show_state: "Toon status",
    ed_show_name: "Toon naam", ed_show_icon: "Toon icoon", ed_vertical: "Verticale indeling", ed_show_controls: "Toon bediening",
    ed_attribute: "Attribuut (optioneel)", ed_unit: "Eenheid (optioneel)", ed_show_last_changed: "Toon laatst gewijzigd",
    ed_show_header_toggle: "Schakelaar in kop", ed_columns: "Kolommen (0 = automatisch)", ed_heading: "Kop",
    ed_heading_style: "Stijl", ed_badges: "Badges", ed_use_light_color: "Gebruik de lampkleur als accent",
    ed_show_modes: "Toon modi", ed_hours_to_show: "Aantal uren", ed_graph: "Toon grafiek", ed_min: "Minimum",
    ed_max: "Maximum", ed_needle: "Naald", ed_show_volume: "Toon volume", ed_show_artwork: "Toon albumhoes",
    ed_forecast_type: "Soort verwachting", ed_forecast_slots: "Aantal items", ed_show_forecast: "Toon verwachting",
    ed_show_details: "Toon details", ed_secondary: "Extra info",
  },
};
const langOf = (hass) => {
  const l = String(hass?.locale?.language || hass?.language || document.documentElement.lang || "en").toLowerCase();
  return l.startsWith("nl") ? "nl" : "en";
};
const t = (key, hass) => STRINGS[langOf(hass)][key] ?? STRINGS.en[key] ?? key;
const editorLabel = (s) => STRINGS[langOf()][`ed_${s.name}`] ?? STRINGS.en[`ed_${s.name}`] ?? s.name;

/* ================================================================== styles */

const BASE_CSS = `
  :host {
    --mc-accent: var(--primary-color, #03a9f4);
    --mc-text: var(--primary-text-color, #F8F9FA);
    --mc-muted: var(--secondary-text-color, #ADB5BD);
    --mc-faint: color-mix(in srgb, var(--mc-muted) 70%, transparent);
    --mc-track: color-mix(in srgb, var(--mc-text) 9%, transparent);
    --mc-line: color-mix(in srgb, var(--mc-text) 7%, transparent);
    --mc-surface: color-mix(in srgb, var(--mc-text) 4%, transparent);
    --mc-on-accent: var(--text-primary-color, #fff);
    --mc-good: #3DDC84;
    --mc-warn: #FFA94D;
    --mc-bad: #FF5C6C;
    --mc-glow: 14%;
    display: block;
    height: 100%;
  }
  * { box-sizing: border-box; }
  ha-card {
    position: relative; overflow: hidden; height: 100%; padding: 12px;
    container-type: inline-size; color: var(--mc-text);
    background-image: radial-gradient(560px 340px at 100% 0%, color-mix(in srgb, var(--mc-accent) var(--mc-glow), transparent), transparent 70%);
  }
  ha-card.on { --mc-glow: 22%; }
  .head { display: flex; align-items: center; gap: 9px; }
  .head + * { margin-top: 12px; }
  .head-text { min-width: 0; flex: 1; }
  .title { font-size: 14px; font-weight: 650; letter-spacing: -.2px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .subtitle { font-size: 10.5px; color: var(--mc-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ibox {
    width: 35px; height: 35px; flex-shrink: 0; border-radius: 12px; display: grid; place-items: center;
    color: var(--mc-muted); background: var(--mc-surface); box-shadow: inset 0 0 0 1px var(--mc-line);
    --mdc-icon-size: 19px; transition: color .25s, background .25s, box-shadow .25s;
  }
  .ibox.on {
    color: var(--mc-accent); background: color-mix(in srgb, var(--mc-accent) 16%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mc-accent) 28%, transparent);
  }
  .ibox.sm { width: 30px; height: 30px; border-radius: 10px; --mdc-icon-size: 17px; }
  .ibox.round { border-radius: 50%; }
  .eyebrow { font-size: 10px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; color: var(--mc-muted); }
  .big { font-size: 30px; font-weight: 750; letter-spacing: -1px; line-height: 1.05; font-variant-numeric: tabular-nums; }
  .big small { font-size: 13px; font-weight: 600; color: var(--mc-muted); letter-spacing: 0; margin-left: 2px; }
  .num { font-variant-numeric: tabular-nums; }
  .chip {
    display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 999px; font-size: 10.5px;
    font-weight: 600; white-space: nowrap; color: var(--mc-text); background: var(--mc-surface);
    box-shadow: inset 0 0 0 1px var(--mc-line); --mdc-icon-size: 15px;
  }
  .chip.on { color: var(--mc-accent); background: color-mix(in srgb, var(--mc-accent) 13%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mc-accent) 24%, transparent); }
  .badge { flex-shrink: 0; font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 999px;
    color: var(--mc-accent); background: color-mix(in srgb, var(--mc-accent) 12%, transparent); }
  .section { display: flex; align-items: center; gap: 6px; margin: 12px 0 6px; }
  .section .rule { flex: 1; height: 1px; background: linear-gradient(90deg, color-mix(in srgb, var(--mc-accent) 30%, transparent), var(--mc-line)); }
  /* switch */
  .sw { position: relative; width: 34px; height: 20px; flex-shrink: 0; border-radius: 999px; background: var(--mc-track);
    box-shadow: inset 0 0 0 1px var(--mc-line); transition: background .2s; }
  .sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%;
    background: var(--mc-muted); transition: transform .2s cubic-bezier(.2,.8,.2,1), background .2s; }
  .sw.on { background: var(--mc-accent); box-shadow: 0 2px 10px -2px color-mix(in srgb, var(--mc-accent) 70%, transparent); }
  .sw.on::after { transform: translateX(14px); background: var(--mc-on-accent); }
  /* round buttons */
  .rbtn { width: 31px; height: 31px; flex-shrink: 0; border-radius: 50%; display: grid; place-items: center;
    background: var(--mc-surface); box-shadow: inset 0 0 0 1px var(--mc-line); color: var(--mc-text); --mdc-icon-size: 17px;
    transition: background .15s, color .15s, transform .1s; }
  .rbtn:hover { color: var(--mc-accent); background: color-mix(in srgb, var(--mc-accent) 12%, transparent); }
  .rbtn:active { transform: scale(.94); }
  .rbtn.on, .rbtn.primary { color: var(--mc-on-accent); background: var(--mc-accent);
    box-shadow: 0 4px 14px -4px color-mix(in srgb, var(--mc-accent) 70%, transparent); }
  .rbtn.lg { width: 45px; height: 45px; --mdc-icon-size: 24px; }
  .pill { height: 30px; padding: 0 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; display: inline-flex;
    align-items: center; gap: 4px; background: var(--mc-surface); box-shadow: inset 0 0 0 1px var(--mc-line); --mdc-icon-size: 16px; }
  .pill:hover { color: var(--mc-accent); }
  /* sliders */
  .slider { -webkit-appearance: none; appearance: none; display: block; width: 100%; height: var(--h, 8px); margin: 0;
    border-radius: 999px; cursor: pointer; outline: none; touch-action: pan-y;
    background: linear-gradient(90deg, var(--fill, var(--mc-accent)) var(--p, 0%), var(--mc-track) var(--p, 0%)); }
  .slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: var(--tw, 16px); height: var(--th, 16px);
    border-radius: var(--tr, 50%); background: #fff; box-shadow: 0 1px 5px rgba(0,0,0,.35); border: 0; }
  .slider::-moz-range-thumb { width: var(--tw, 16px); height: var(--th, 16px); border-radius: var(--tr, 50%); background: #fff;
    box-shadow: 0 1px 5px rgba(0,0,0,.35); border: 0; }
  .slider::-moz-range-track { background: transparent; }
  .slider.big { --h: 36px; --tw: 6px; --th: 20px; --tr: 3px; border-radius: 12px; }
  .slider:focus-visible { box-shadow: 0 0 0 2px var(--mc-accent); }
  /* misc */
  .warn { padding: 10px; border-radius: 12px; font-size: 11.5px; color: var(--mc-bad); background: color-mix(in srgb, var(--mc-bad) 10%, transparent); }
  .empty { padding: 15px 6px; text-align: center; color: var(--mc-muted); font-size: 11.5px; }
  .muted { color: var(--mc-muted); }
  .ellipsis { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  [data-a] { cursor: pointer; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
  button:disabled { opacity: .4; cursor: default; }
  button:focus-visible, [data-a]:focus-visible { outline: 2px solid var(--mc-accent); outline-offset: 2px; border-radius: 10px; }
  .animate .rise { animation: rise .45s ease-out both; animation-delay: calc(var(--i, 0) * 35ms); }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .animate .rise { animation: none; } * { transition: none !important; } }
  ha-state-icon, ha-icon { display: inline-flex; }
`;

/* ============================================================== base card */

class ModernBaseCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._sig = null;
    this._rendered = false;
    this._busy = false;
    this._holdUntil = 0;
    this._acts = [];
  }

  static get defaults() { return {}; }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this.constructor.validate?.(config);
    this._config = { ...this.constructor.defaults, ...config };
    this._sig = null;
    this._configChanged?.();
    this._update(true);
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._firstHass?.();
    this._update(false);
  }

  get hass() { return this._hass; }

  connectedCallback() { this._connected = true; this._attach?.(); }
  disconnectedCallback() { this._connected = false; this._detach?.(); }

  /** Entities whose changes trigger a re-render. */
  _entityIds() { return this._config.entity ? [this._config.entity] : []; }

  _signature() {
    const parts = this._entityIds().map((id) => {
      const s = this._hass.states[id];
      return s ? `${s.state}@${s.last_updated}` : "-";
    });
    return `${parts.join("|")}#${this._hass.language}#${this._extraSig?.() ?? ""}`;
  }

  _update(force) {
    if (!this._config || !this._hass) return;
    if (this._busy || Date.now() < this._holdUntil) return;
    const sig = this._signature();
    if (!force && sig === this._sig) return;
    this._sig = sig;
    this._draw();
  }

  /* Pause re-rendering while the user drags a slider or steps a value. */
  _beginInteract() { this._busy = true; clearTimeout(this._pendT); }
  _endInteract(ms = 1500) {
    this._busy = false;
    this._holdUntil = Date.now() + ms;
    clearTimeout(this._pendT);
    this._pendT = setTimeout(() => { this._holdUntil = 0; this._update(true); }, ms);
  }

  _draw() {
    const first = !this._rendered;
    const accent = resolveColor(this._accent?.() || this._config.accent_color);
    this._acts = [];
    const body = this._body();
    this.shadowRoot.innerHTML = `
      <style>${BASE_CSS}${this.constructor.css || ""}${accent ? `:host { --mc-accent: ${accent}; }` : ""}</style>
      <ha-card class="${first && !reducedMotion() ? "animate " : ""}${this._cardClass?.() || ""}">${body}</ha-card>`;
    this._wireIcons();
    this._wireActions();
    this._bind();
    this._rendered = true;
  }

  _bind() {}

  /* ---------- state helpers */
  get _locale() { return this._hass?.locale?.language || this._hass?.language || undefined; }
  _t(key) { return t(key, this._hass); }
  _st(id) { return this._hass.states[id]; }
  _name(st, override) {
    if (override) return override;
    if (!st) return "";
    return st.attributes.friendly_name || st.entity_id;
  }

  _fmt(st) {
    if (!st) return "—";
    if (st.state === "unavailable" && !this._hass.formatEntityState) return this._t("unavailable");
    try { if (this._hass.formatEntityState) return this._hass.formatEntityState(st); } catch (_) { /* fall through */ }
    const u = st.attributes.unit_of_measurement;
    return u ? `${st.state} ${u}` : st.state;
  }

  _fmtAttr(st, attr, value) {
    const v = value ?? st?.attributes?.[attr];
    try { if (this._hass.formatEntityAttributeValue) return this._hass.formatEntityAttributeValue(st, attr, v); } catch (_) { /* */ }
    return v == null ? "" : String(v);
  }

  _fmtNum(n, digits) {
    const opts = digits == null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: digits, maximumFractionDigits: digits };
    return Number(n).toLocaleString(this._locale, opts);
  }

  /** Split a numeric state into value and unit (respects the entity's display precision). */
  _parts(st, attribute) {
    if (!st) return { value: "—", unit: "" };
    const raw = attribute ? st.attributes[attribute] : st.state;
    const unit = this._config.unit ?? (attribute ? "" : st.attributes.unit_of_measurement || "");
    if (isNum(raw) && !UNAVAILABLE.has(String(raw))) {
      const prec = this._hass.entities?.[st.entity_id]?.display_precision;
      return { value: this._fmtNum(raw, attribute ? undefined : prec), unit, numeric: true };
    }
    return { value: attribute ? this._fmtAttr(st, attribute, raw) : this._fmt(st), unit: "", numeric: false };
  }

  _relTime(iso) {
    if (!iso) return "";
    const s = (new Date(iso).getTime() - Date.now()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(this._locale, { numeric: "auto" });
    const a = Math.abs(s);
    if (a < 60) return rtf.format(Math.round(s), "second");
    if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
    if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
    return rtf.format(Math.round(s / 86400), "day");
  }

  /* ---------- markup helpers */
  _icon(id, override) {
    if (!id || !this._st(id)) return `<ha-icon icon="${esc(override || "mdi:help-circle-outline")}"></ha-icon>`;
    return `<ha-state-icon data-eid="${esc(id)}"${override ? ` icon="${esc(override)}"` : ""}></ha-state-icon>`;
  }

  _missing(id) {
    return `<div class="warn">${esc(this._t("missing"))}: <b>${esc(id || "—")}</b></div>`;
  }

  /** Register an action target; returns the attributes to put on the element. */
  _act(entityId, tap, hold) {
    const i = this._acts.length;
    this._acts.push({ entityId, tap, hold });
    return `data-a="${i}" tabindex="0" role="button"`;
  }

  _wireIcons() {
    this.shadowRoot.querySelectorAll("ha-state-icon[data-eid]").forEach((el) => {
      el.hass = this._hass;
      el.stateObj = this._hass.states[el.dataset.eid];
    });
  }

  _wireActions() {
    this.shadowRoot.querySelectorAll("[data-a]").forEach((el) => {
      const a = this._acts[Number(el.dataset.a)];
      if (!a) return;
      let timer = null;
      let held = false;
      const hasHold = a.hold && a.hold.action && a.hold.action !== "none";
      if (hasHold) {
        el.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          held = false;
          timer = setTimeout(() => { held = true; this._run(a.hold, a.entityId, el); }, 500);
        });
        ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, () => clearTimeout(timer)));
        el.addEventListener("contextmenu", (e) => e.preventDefault());
      }
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (held) { held = false; return; }
        this._run(a.tap, a.entityId, el);
      });
      el.addEventListener("keydown", (e) => {
        if (e.target !== el || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        this._run(a.tap, a.entityId, el);
      });
    });
  }

  _run(action, entityId, node = this) {
    const a = action || { action: "more-info" };
    if (!a.action || a.action === "none") return;
    if (a.confirmation) {
      const text = typeof a.confirmation === "object" && a.confirmation.text ? a.confirmation.text : "Are you sure?";
      if (!window.confirm(text)) return;
    }
    fireEvent(node, "haptic", "light");
    switch (a.action) {
      case "toggle":
        if (entityId) toggleEntity(this._hass, a.entity || entityId);
        break;
      case "more-info":
        fireEvent(this, "hass-more-info", { entityId: a.entity || entityId });
        break;
      case "navigate":
        if (!a.navigation_path) break;
        history.pushState(null, "", a.navigation_path);
        fireEvent(window, "location-changed", { replace: false });
        break;
      case "url":
        if (a.url_path) window.open(a.url_path, "_blank", "noopener");
        break;
      case "perform-action":
      case "call-service": {
        const svc = a.perform_action || a.service;
        if (!svc) break;
        const [d, s] = svc.split(".");
        this._hass.callService(d, s, a.data || a.service_data || {}, a.target);
        break;
      }
      case "assist":
        fireEvent(this, "show-dialog", { dialogTag: "ha-voice-command-dialog", dialogImport: () => Promise.resolve(), dialogParams: {} });
        break;
      default:
        break;
    }
  }

  _defaultTap(id) { return { action: canToggle(id) && !["climate", "media_player", "water_heater"].includes(domainOf(id)) ? "toggle" : "more-info" }; }

  /** Bind a range input: live label while dragging, service call on release. */
  _bindSlider(el, onInput, onChange) {
    const pct = () => {
      const min = Number(el.min || 0), max = Number(el.max || 100);
      el.style.setProperty("--p", `${((Number(el.value) - min) / (max - min || 1)) * 100}%`);
    };
    el.addEventListener("pointerdown", () => this._beginInteract());
    el.addEventListener("touchstart", () => this._beginInteract(), { passive: true });
    el.addEventListener("input", () => { this._beginInteract(); pct(); onInput?.(Number(el.value)); });
    el.addEventListener("change", () => { onChange(Number(el.value)); this._endInteract(); });
    el.addEventListener("click", (e) => e.stopPropagation());
  }

  _sliderHtml(cls, value, min, max, step, extra = "") {
    const p = ((clamp(value, min, max) - min) / (max - min || 1)) * 100;
    return `<input type="range" class="slider ${cls}" min="${min}" max="${max}" step="${step}" value="${value}" style="--p:${p}%" ${extra}>`;
  }

  getCardSize() { return 3; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }
}

/* Shared editor schema fragments. */
const SCHEMA = {
  entity: (domain) => ({ name: "entity", required: true, selector: { entity: domain ? { domain } : {} } }),
  name: { name: "name", selector: { text: {} } },
  icon: { name: "icon", selector: { icon: {} } },
  accent: { name: "accent_color", selector: { text: {} } },
  tap: { name: "tap_action", selector: { ui_action: {} } },
  hold: { name: "hold_action", selector: { ui_action: {} } },
  grid: (...schema) => ({ type: "grid", name: "", schema }),
};

const pickEntity = (hass, domains, test) => {
  const list = Object.keys(hass?.states || {}).filter((id) => domains.includes(domainOf(id)) && (!test || test(hass.states[id])));
  return list[0] || "";
};

/* =============================================================== TILE CARD */

class ModernTileCard extends ModernBaseCard {
  static get defaults() { return { show_state: true, vertical: false, show_controls: false }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["light", "switch", "fan", "cover", "climate", "sensor"]) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity(), SCHEMA.grid(SCHEMA.name, SCHEMA.icon),
        SCHEMA.grid({ name: "show_state", selector: { boolean: {} } }, { name: "vertical", selector: { boolean: {} } },
          { name: "show_controls", selector: { boolean: {} } }),
        SCHEMA.accent, SCHEMA.tap, { name: "icon_tap_action", selector: { ui_action: {} } }, SCHEMA.hold,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    .tile { display: flex; align-items: center; gap: 9px; min-height: 35px; }
    .tile.vertical { flex-direction: column; text-align: center; gap: 6px; }
    .tile.vertical .info { width: 100%; }
    .info { min-width: 0; flex: 1; }
    .name { font-size: 12.5px; font-weight: 650; letter-spacing: -.1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .state { font-size: 10.5px; color: var(--mc-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ctl { margin-top: 9px; display: flex; gap: 6px; align-items: center; }
    .ctl .slider { flex: 1; --h: 36px; --tw: 5px; --th: 18px; --tr: 3px; border-radius: 11px; }
    .ctl.btns { justify-content: stretch; }
    .ctl.btns .pill { flex: 1; justify-content: center; }
    ha-card { padding: 9px; }
  `;

  _cardClass() { return isActive(this._st(this._config.entity)) ? "on" : ""; }

  _secondary(st) {
    const a = st.attributes;
    const d = domainOf(st.entity_id);
    const base = this._fmt(st);
    if (d === "light" && st.state === "on" && a.brightness != null) return `${base} · ${Math.round((a.brightness / 255) * 100)}%`;
    if ((d === "cover" || d === "valve") && a.current_position != null && st.state !== "closed") return `${base} · ${a.current_position}%`;
    if (d === "fan" && st.state === "on" && a.percentage != null) return `${base} · ${a.percentage}%`;
    if (d === "climate") {
      const act = a.hvac_action ? this._fmtAttr(st, "hvac_action") : base;
      return a.current_temperature != null ? `${act} · ${this._fmtNum(a.current_temperature, 1)}°` : act;
    }
    if (d === "media_player" && a.media_title) return [a.media_title, a.media_artist].filter(Boolean).join(" · ");
    return base;
  }

  _controls(st) {
    const id = st.entity_id;
    const d = domainOf(id);
    const a = st.attributes;
    if (UNAVAILABLE.has(st.state)) return "";
    if (d === "light" && (a.supported_color_modes || []).some((m) => m !== "onoff")) {
      const v = st.state === "on" ? Math.round(((a.brightness || 0) / 255) * 100) : 0;
      return `<div class="ctl">${this._sliderHtml("", v, 0, 100, 1, 'data-ctl="brightness"')}</div>`;
    }
    if (d === "fan" && a.percentage != null) {
      return `<div class="ctl">${this._sliderHtml("", st.state === "on" ? a.percentage : 0, 0, 100, a.percentage_step || 1, 'data-ctl="fan"')}</div>`;
    }
    if (d === "input_number" || d === "number") {
      return `<div class="ctl">${this._sliderHtml("", Number(st.state), Number(a.min), Number(a.max), Number(a.step || 1), 'data-ctl="number"')}</div>`;
    }
    if (d === "cover" || d === "valve") {
      return `<div class="ctl btns">
        <button class="pill" data-svc="open_${d}"><ha-icon icon="mdi:arrow-up"></ha-icon></button>
        <button class="pill" data-svc="stop_${d}"><ha-icon icon="mdi:stop"></ha-icon></button>
        <button class="pill" data-svc="close_${d}"><ha-icon icon="mdi:arrow-down"></ha-icon></button></div>`;
    }
    if (d === "climate" && a.temperature != null) {
      return `<div class="ctl btns">
        <button class="pill" data-step="-1"><ha-icon icon="mdi:minus"></ha-icon></button>
        <span class="pill num" style="flex:1.4;justify-content:center">${this._fmtNum(a.temperature, 1)}°</span>
        <button class="pill" data-step="1"><ha-icon icon="mdi:plus"></ha-icon></button></div>`;
    }
    if (d === "media_player") {
      const playing = st.state === "playing";
      return `<div class="ctl btns">
        <button class="pill" data-svc="media_previous_track"><ha-icon icon="mdi:skip-previous"></ha-icon></button>
        <button class="pill" data-svc="media_play_pause"><ha-icon icon="${playing ? "mdi:pause" : "mdi:play"}"></ha-icon></button>
        <button class="pill" data-svc="media_next_track"><ha-icon icon="mdi:skip-next"></ha-icon></button></div>`;
    }
    return "";
  }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const on = isActive(st);
    const iconTap = c.icon_tap_action || this._defaultTap(c.entity);
    return `
      <div class="tile${c.vertical ? " vertical" : ""}" ${this._act(c.entity, c.tap_action, c.hold_action)}>
        <div class="ibox${on ? " on" : ""}" ${this._act(c.entity, iconTap)}>${this._icon(c.entity, c.icon)}</div>
        <div class="info">
          <div class="name">${esc(this._name(st, c.name))}</div>
          ${c.show_state ? `<div class="state">${esc(this._secondary(st))}</div>` : ""}
        </div>
      </div>
      ${c.show_controls ? this._controls(st) : ""}`;
  }

  _bind() {
    const id = this._config.entity;
    const d = domainOf(id);
    const st = this._st(id);
    const root = this.shadowRoot;
    root.querySelectorAll("input[data-ctl]").forEach((el) => {
      this._bindSlider(el, null, (v) => {
        if (el.dataset.ctl === "brightness") this._hass.callService("light", v ? "turn_on" : "turn_off", v ? { entity_id: id, brightness_pct: v } : { entity_id: id });
        else if (el.dataset.ctl === "fan") this._hass.callService("fan", "set_percentage", { entity_id: id, percentage: v });
        else this._hass.callService(d, "set_value", { entity_id: id, value: v });
      });
    });
    root.querySelectorAll("[data-svc]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      this._hass.callService(d, b.dataset.svc, { entity_id: id });
    }));
    root.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      const step = st.attributes.target_temp_step || 0.5;
      const next = Math.round((Number(st.attributes.temperature) + step * Number(b.dataset.step)) * 10) / 10;
      this._hass.callService("climate", "set_temperature", { entity_id: id, temperature: next });
    }));
  }

  getCardSize() { return this._config?.show_controls ? 2 : 1; }
  getGridOptions() { return { columns: 6, min_columns: 3, rows: "auto" }; }
}

/* ============================================================= ENTITY CARD */

class ModernEntityCard extends ModernBaseCard {
  static get defaults() { return { show_last_changed: true }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["sensor"], (s) => isNum(s.state)) || pickEntity(hass, ["sensor", "binary_sensor"]) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity(), SCHEMA.grid(SCHEMA.name, SCHEMA.icon),
        SCHEMA.grid({ name: "attribute", selector: { attribute: {} }, context: { filter_entity: "entity" } }, { name: "unit", selector: { text: {} } }),
        { name: "show_last_changed", selector: { boolean: {} } }, SCHEMA.accent, SCHEMA.tap, SCHEMA.hold,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    .top { display: flex; align-items: flex-start; gap: 9px; }
    .top .label { flex: 1; min-width: 0; padding-top: 2px; }
    .name { font-size: 12.5px; font-weight: 600; color: var(--mc-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .value { margin-top: 10px; display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 2px; }
    .value .big { word-break: break-word; }
    .foot { margin-top: 6px; font-size: 10.5px; color: var(--mc-faint); }
  `;

  _cardClass() { return isActive(this._st(this._config.entity)) && domainOf(this._config.entity) !== "sensor" ? "on" : ""; }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const p = this._parts(st, c.attribute);
    const on = isActive(st);
    return `
      <div ${this._act(c.entity, c.tap_action, c.hold_action)}>
        <div class="top">
          <div class="label"><div class="name">${esc(this._name(st, c.name))}</div></div>
          <div class="ibox${on ? " on" : ""}">${this._icon(c.entity, c.icon)}</div>
        </div>
        <div class="value rise"><span class="big">${esc(p.value)}${p.unit ? `<small>${esc(p.unit)}</small>` : ""}</span></div>
        ${c.show_last_changed ? `<div class="foot">${esc(this._relTime(st.last_changed))}</div>` : ""}
      </div>`;
  }

  getGridOptions() { return { columns: 6, min_columns: 3, rows: "auto" }; }
}

/* =========================================================== ENTITIES CARD */

const normalizeRows = (entities) =>
  (entities || []).map((e) => (typeof e === "string" ? { entity: e } : e || {}));

class ModernEntitiesCard extends ModernBaseCard {
  static get defaults() { return { show_header_toggle: false, secondary: "none" }; }
  static validate(c) { if (!Array.isArray(c.entities)) throw new Error("entities must be a list"); }
  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states || {}).filter((id) => ["light", "switch", "sensor", "input_boolean"].includes(domainOf(id))).slice(0, 4);
    return { title: "Entities", entities: ids };
  }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.grid({ name: "title", selector: { text: {} } }, SCHEMA.icon),
        { name: "entities", required: true, selector: { entity: { multiple: true } } },
        SCHEMA.grid({ name: "show_header_toggle", selector: { boolean: {} } },
          { name: "secondary", selector: { select: { mode: "dropdown", options: [
            { value: "none", label: "—" }, { value: "last-changed", label: "Last changed" }, { value: "last-updated", label: "Last updated" },
          ] } } }),
        SCHEMA.accent,
      ],
      computeLabel: editorLabel,
      assertConfig: (c) => {
        if ((c.entities || []).some((e) => typeof e !== "string")) throw new Error("Rows with options can only be edited in YAML");
      },
    };
  }

  static css = `
    .rows { display: flex; flex-direction: column; gap: 2px; }
    .row { display: flex; align-items: center; gap: 9px; padding: 5px 6px; margin: 0 -6px; border-radius: 12px; transition: background .15s; }
    .row:hover { background: var(--mc-surface); }
    .row .txt { flex: 1; min-width: 0; }
    .row .n { font-size: 12.5px; font-weight: 550; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .row .s2 { font-size: 10px; color: var(--mc-faint); margin-top: 1px; }
    .row .val { font-size: 12.5px; font-weight: 600; color: var(--mc-muted); white-space: nowrap; font-variant-numeric: tabular-nums; max-width: 50%; overflow: hidden; text-overflow: ellipsis; }
    .row .val.on { color: var(--mc-accent); }
    .divider { height: 1px; margin: 6px 0; background: var(--mc-line); }
    .section { margin: 9px 0 3px; }
    .section .lbl { font-size: 10px; font-weight: 700; letter-spacing: .6px; text-transform: uppercase; color: var(--mc-muted); }
    .run { font-size: 10.5px; font-weight: 700; padding: 4px 9px; border-radius: 999px; color: var(--mc-accent);
      background: color-mix(in srgb, var(--mc-accent) 13%, transparent); }
  `;

  _entityIds() { return normalizeRows(this._config.entities).map((r) => r.entity).filter(Boolean); }

  _rowHtml(r, i) {
    if (r.type === "divider") return `<div class="divider"></div>`;
    if (r.type === "section") return `<div class="section"><span class="lbl">${esc(r.label || "")}</span><span class="rule"></span></div>`;
    const st = this._st(r.entity);
    if (!st) return `<div class="row"><div class="ibox sm"><ha-icon icon="mdi:alert-circle-outline"></ha-icon></div><div class="txt"><div class="n">${esc(r.entity)}</div><div class="s2">${esc(this._t("missing"))}</div></div></div>`;
    const d = domainOf(r.entity);
    const on = isActive(st);
    const sec = r.secondary_info || this._config.secondary;
    const secTxt = sec === "last-changed" ? this._relTime(st.last_changed) : sec === "last-updated" ? this._relTime(st.last_updated) : "";
    let right;
    if (ROW_SWITCH_DOMAINS.has(d) && !UNAVAILABLE.has(st.state)) {
      right = `<button class="sw${st.state === "on" ? " on" : ""}" role="switch" aria-checked="${st.state === "on"}" aria-label="${esc(this._name(st, r.name))}" ${this._act(r.entity, { action: "toggle" })}></button>`;
    } else if (PRESS_DOMAINS.has(d)) {
      right = `<button class="run" ${this._act(r.entity, { action: "toggle" })}>${esc(this._t("run"))}</button>`;
    } else {
      const p = this._parts(st, r.attribute);
      right = `<span class="val${on && !ALWAYS_ACTIVE.has(d) ? " on" : ""}">${esc(p.value)}${p.unit ? ` ${esc(p.unit)}` : ""}</span>`;
    }
    return `
      <div class="row rise" style="--i:${i}" ${this._act(r.entity, r.tap_action, r.hold_action)}>
        <div class="ibox sm${on ? " on" : ""}">${this._icon(r.entity, r.icon)}</div>
        <div class="txt"><div class="n">${esc(this._name(st, r.name))}</div>${secTxt ? `<div class="s2">${esc(secTxt)}</div>` : ""}</div>
        ${right}
      </div>`;
  }

  _body() {
    const c = this._config;
    const rows = normalizeRows(c.entities);
    const toggles = rows.filter((r) => r.entity && ROW_SWITCH_DOMAINS.has(domainOf(r.entity)) && this._st(r.entity));
    const anyOn = toggles.some((r) => this._st(r.entity).state === "on");
    const head = c.title || c.icon ? `
      <div class="head">
        ${c.icon ? `<div class="ibox"><ha-icon icon="${esc(c.icon)}"></ha-icon></div>` : ""}
        <div class="head-text"><div class="title">${esc(c.title || "")}</div></div>
        ${c.show_header_toggle && toggles.length ? `<button class="sw${anyOn ? " on" : ""}" data-all role="switch" aria-checked="${anyOn}"></button>` : ""}
      </div>` : "";
    return `${head}<div class="rows">${rows.map((r, i) => this._rowHtml(r, i)).join("")}</div>`;
  }

  _bind() {
    const all = this.shadowRoot.querySelector("[data-all]");
    if (!all) return;
    all.addEventListener("click", () => {
      const ids = normalizeRows(this._config.entities).map((r) => r.entity).filter((id) => id && ROW_SWITCH_DOMAINS.has(domainOf(id)));
      const anyOn = ids.some((id) => this._st(id)?.state === "on");
      this._hass.callService("homeassistant", anyOn ? "turn_off" : "turn_on", { entity_id: ids });
    });
  }

  getCardSize() { return 1 + normalizeRows(this._config?.entities).length; }
}

/* ============================================================= BUTTON CARD */

class ModernButtonCard extends ModernBaseCard {
  static get defaults() { return { show_name: true, show_icon: true, show_state: false }; }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["light", "switch", "input_boolean", "script", "scene"]) }; }
  static getConfigForm() {
    return {
      schema: [
        { name: "entity", selector: { entity: {} } }, SCHEMA.grid(SCHEMA.name, SCHEMA.icon),
        SCHEMA.grid({ name: "show_name", selector: { boolean: {} } }, { name: "show_icon", selector: { boolean: {} } },
          { name: "show_state", selector: { boolean: {} } }),
        SCHEMA.accent, SCHEMA.tap, SCHEMA.hold,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    ha-card { display: flex; }
    .btn { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; min-height: 84px; border-radius: 14px; }
    .orb { width: 49px; height: 49px; border-radius: 50%; display: grid; place-items: center; --mdc-icon-size: 24px;
      color: var(--mc-muted); background: var(--mc-surface); box-shadow: inset 0 0 0 1px var(--mc-line);
      transition: color .25s, background .25s, box-shadow .25s, transform .12s; }
    .btn:active .orb { transform: scale(.93); }
    .orb.on { color: var(--mc-on-accent); background: radial-gradient(circle at 30% 25%, color-mix(in srgb, var(--mc-accent) 85%, white), var(--mc-accent));
      box-shadow: 0 8px 24px -8px color-mix(in srgb, var(--mc-accent) 80%, transparent), 0 0 0 4px color-mix(in srgb, var(--mc-accent) 18%, transparent); }
    .n { font-size: 12.5px; font-weight: 650; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .s { font-size: 10.5px; color: var(--mc-muted); margin-top: -4px; }
  `;

  _cardClass() { return this._config.entity && isActive(this._st(this._config.entity)) ? "on" : ""; }

  _body() {
    const c = this._config;
    const st = c.entity ? this._st(c.entity) : null;
    if (c.entity && !st) return this._missing(c.entity);
    const on = st ? isActive(st) : false;
    const tap = c.tap_action || (c.entity ? this._defaultTap(c.entity) : { action: "none" });
    return `
      <div class="btn" ${this._act(c.entity, tap, c.hold_action)}>
        ${c.show_icon ? `<div class="orb${on ? " on" : ""}">${this._icon(c.entity, c.icon || (!c.entity ? "mdi:gesture-tap-button" : ""))}</div>` : ""}
        ${c.show_name ? `<div class="n">${esc(c.name ?? this._name(st) ?? "")}</div>` : ""}
        ${c.show_state && st ? `<div class="s">${esc(this._fmt(st))}</div>` : ""}
      </div>`;
  }

  getGridOptions() { return { columns: 3, min_columns: 2, rows: "auto" }; }
}

/* ============================================================== GLANCE CARD */

class ModernGlanceCard extends ModernBaseCard {
  static get defaults() { return { show_name: true, show_state: true, show_icon: true, columns: 0 }; }
  static validate(c) { if (!Array.isArray(c.entities)) throw new Error("entities must be a list"); }
  static getStubConfig(hass) {
    return { entities: Object.keys(hass?.states || {}).filter((id) => ["sensor", "binary_sensor", "light", "lock"].includes(domainOf(id))).slice(0, 5) };
  }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.grid({ name: "title", selector: { text: {} } }, { name: "columns", selector: { number: { min: 0, max: 8, mode: "box" } } }),
        { name: "entities", required: true, selector: { entity: { multiple: true } } },
        SCHEMA.grid({ name: "show_name", selector: { boolean: {} } }, { name: "show_icon", selector: { boolean: {} } },
          { name: "show_state", selector: { boolean: {} } }),
        SCHEMA.accent,
      ],
      computeLabel: editorLabel,
      assertConfig: (c) => {
        if ((c.entities || []).some((e) => typeof e !== "string")) throw new Error("Rows with options can only be edited in YAML");
      },
    };
  }

  static css = `
    .grid { display: grid; gap: 6px; grid-template-columns: repeat(var(--cols, auto-fit), minmax(63px, 1fr)); }
    .it { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 9px 4px; border-radius: 14px;
      background: var(--mc-surface); box-shadow: inset 0 0 0 1px var(--mc-line); min-width: 0; text-align: center; transition: background .15s; }
    .it:hover { background: color-mix(in srgb, var(--mc-accent) 8%, transparent); }
    .it.on { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mc-accent) 30%, transparent); }
    .it .n { font-size: 10.5px; color: var(--mc-muted); max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .it .v { font-size: 11.5px; font-weight: 650; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
    .it.on .v { color: var(--mc-accent); }
    .ic { --mdc-icon-size: 21px; color: var(--mc-muted); }
    .it.on .ic { color: var(--mc-accent); filter: drop-shadow(0 0 8px color-mix(in srgb, var(--mc-accent) 55%, transparent)); }
  `;

  _entityIds() { return normalizeRows(this._config.entities).map((r) => r.entity).filter(Boolean); }

  _body() {
    const c = this._config;
    const rows = normalizeRows(c.entities).filter((r) => r.entity);
    const head = c.title ? `<div class="head"><div class="head-text"><div class="title">${esc(c.title)}</div></div></div>` : "";
    const items = rows.map((r, i) => {
      const st = this._st(r.entity);
      if (!st) return `<div class="it"><div class="ic"><ha-icon icon="mdi:alert-circle-outline"></ha-icon></div><div class="n">${esc(r.entity)}</div></div>`;
      const on = isActive(st) && !["sensor"].includes(domainOf(r.entity));
      return `
        <div class="it rise${on ? " on" : ""}" style="--i:${i}" ${this._act(r.entity, r.tap_action, r.hold_action)}>
          ${c.show_name ? `<div class="n">${esc(this._name(st, r.name))}</div>` : ""}
          ${c.show_icon ? `<div class="ic">${this._icon(r.entity, r.icon)}</div>` : ""}
          ${c.show_state ? `<div class="v">${esc(this._fmt(st))}</div>` : ""}
        </div>`;
    }).join("");
    const cols = Number(c.columns) > 0 ? `style="--cols:${Number(c.columns)}"` : "";
    return `${head}<div class="grid" ${cols}>${items}</div>`;
  }

  getCardSize() { return 3; }
}

/* ============================================================= HEADING CARD */

class ModernHeadingCard extends ModernBaseCard {
  static get defaults() { return { heading: "Heading", heading_style: "title", badges: [] }; }
  static getStubConfig() { return { heading: "Living room", icon: "mdi:sofa" }; }
  static getConfigForm() {
    return {
      schema: [
        { name: "heading", selector: { text: {} } },
        SCHEMA.grid(SCHEMA.icon, { name: "heading_style", selector: { select: { mode: "dropdown", options: [
          { value: "title", label: "Title" }, { value: "subtitle", label: "Subtitle" },
        ] } } }),
        { name: "badges", selector: { entity: { multiple: true } } },
        SCHEMA.accent, SCHEMA.tap,
      ],
      computeLabel: editorLabel,
      assertConfig: (c) => {
        if ((c.badges || []).some((e) => typeof e !== "string")) throw new Error("Badges with options can only be edited in YAML");
      },
    };
  }

  static css = `
    ha-card { background: none; background-image: none; border: none; box-shadow: none; padding: 6px 3px 3px; }
    .hd { display: flex; align-items: center; gap: 8px; min-height: 31px; }
    .hd .lead { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
    .hd .ic { color: var(--mc-accent); --mdc-icon-size: 19px; }
    .hd .t { font-size: 17.5px; font-weight: 750; letter-spacing: -.4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sub .hd .t { font-size: 12.5px; font-weight: 650; color: var(--mc-muted); letter-spacing: 0; }
    .sub .hd .ic { --mdc-icon-size: 16px; }
    .badges { display: flex; gap: 4px; flex-wrap: wrap; justify-content: flex-end; }
    .rule { height: 2px; margin-top: 4px; border-radius: 2px; background: linear-gradient(90deg, var(--mc-accent), color-mix(in srgb, var(--mc-accent) 0%, transparent) 70%); opacity: .7; }
    .sub .rule { height: 1px; opacity: .5; }
  `;

  _entityIds() { return normalizeRows(this._config.badges).map((r) => r.entity).filter(Boolean); }

  _body() {
    const c = this._config;
    const tap = c.tap_action && c.tap_action.action !== "none" ? this._act(null, c.tap_action) : "";
    const badges = normalizeRows(c.badges).filter((r) => r.entity).map((r) => {
      const st = this._st(r.entity);
      if (!st) return "";
      const on = isActive(st) && !ALWAYS_ACTIVE.has(domainOf(r.entity));
      return `<span class="chip${on ? " on" : ""}" ${this._act(r.entity, r.tap_action)}>${this._icon(r.entity, r.icon)}${esc(this._fmt(st))}</span>`;
    }).join("");
    return `
      <div class="${c.heading_style === "subtitle" ? "sub" : ""}">
        <div class="hd">
          <div class="lead" ${tap}>
            ${c.icon ? `<span class="ic"><ha-icon icon="${esc(c.icon)}"></ha-icon></span>` : ""}
            <span class="t">${esc(c.heading)}</span>
            ${tap ? `<ha-icon icon="mdi:chevron-right" style="--mdc-icon-size:16px;color:var(--mc-muted)"></ha-icon>` : ""}
          </div>
          ${badges ? `<div class="badges">${badges}</div>` : ""}
        </div>
        <div class="rule"></div>
      </div>`;
  }

  getCardSize() { return 1; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
}

/* =============================================================== LIGHT CARD */

/* Hue 0–360, saturation 0–100 → rgb, at full value (as Home Assistant's hs colour mode). */
const hsToRgb = (h, sat) => {
  const s = sat / 100, f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
};
const rgbToHs = ([r, g, b]) => {
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  if (!max || !d) return [0, 0];
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return [Math.round(h), Math.round((d / max) * 100)];
};
/* While dragging a colour control the light follows live, with at most one call per LIVE_MS. */
const LIVE_MS = 250;
const RAINBOW = "linear-gradient(90deg, #f00, #ff0 16.7%, #0f0 33.3%, #0ff 50%, #00f 66.7%, #f0f 83.3%, #f00)";

class ModernLightCard extends ModernBaseCard {
  static get defaults() { return { use_light_color: false }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["light"]) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity("light"), SCHEMA.grid(SCHEMA.name, SCHEMA.icon),
        { name: "use_light_color", selector: { boolean: {} } }, SCHEMA.accent, SCHEMA.hold,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    .hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 9px; }
    .ctl { margin-top: 10px; }
    .ctl .lbl { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--mc-muted); margin-bottom: 4px; }
    .ct .slider { --fill: transparent; --h: 14px; background: linear-gradient(90deg, #a6d1ff, #fff6e6 50%, #ffb35c); }
    .cur { width: 16px; height: 16px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 2px var(--card-background-color, #1c1f23), 0 0 0 3px var(--mc-line); }
    .rainbow { position: relative; display: block; width: 100%; height: 14px; border-radius: 999px; background: ${RAINBOW}; touch-action: pan-y;
      box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); }
    .rainbow .knob { position: absolute; top: 50%; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%;
      background: var(--c); box-shadow: 0 0 0 2px #fff, 0 1px 5px rgba(0,0,0,.4); }
    .wheel-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 12px; }
    .wheel-wrap.opening { animation: rise .25s ease-out both; }
    .wheel { position: relative; width: min(100%, 200px); aspect-ratio: 1; border-radius: 50%; touch-action: none; cursor: crosshair;
      background: radial-gradient(circle closest-side, #fff, rgba(255,255,255,0)), conic-gradient(from 90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
      box-shadow: 0 8px 24px -10px rgba(0,0,0,.6), inset 0 0 0 1px rgba(0,0,0,.12); }
    .wheel .knob { position: absolute; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; pointer-events: none;
      background: var(--c); box-shadow: 0 0 0 3px #fff, 0 2px 8px rgba(0,0,0,.45); }
    .ctl .lbl.with-seg { align-items: center; margin-bottom: 8px; }
    .seg { display: inline-flex; padding: 3px; gap: 2px; border-radius: 999px; background: var(--mc-surface); box-shadow: inset 0 0 0 1px var(--mc-line); }
    .seg button { height: 24px; padding: 0 10px; border-radius: 999px; display: inline-flex; align-items: center; gap: 4px;
      font-size: 11px; font-weight: 600; color: var(--mc-muted); --mdc-icon-size: 14px; transition: background .15s, color .15s; }
    .seg button:hover { color: var(--mc-text); }
    .seg button.sel { color: var(--mc-on-accent); background: var(--mc-accent); box-shadow: 0 2px 8px -3px color-mix(in srgb, var(--mc-accent) 70%, transparent); }
  `;

  _accent() {
    const st = this._st(this._config.entity);
    if (this._config.use_light_color && st?.state === "on" && Array.isArray(st.attributes.rgb_color)) return `rgb(${st.attributes.rgb_color.join(",")})`;
    return "";
  }

  _cardClass() { return this._st(this._config.entity)?.state === "on" ? "on" : ""; }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const a = st.attributes;
    const on = st.state === "on";
    const modes = a.supported_color_modes || [];
    const dim = modes.some((m) => m !== "onoff");
    const ct = modes.includes("color_temp");
    const color = modes.some((m) => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(m));
    const pct = on ? Math.round(((a.brightness || 0) / 255) * 100) : 0;
    const minK = a.min_color_temp_kelvin || 2000, maxK = a.max_color_temp_kelvin || 6500;
    const k = a.color_temp_kelvin || Math.round((minK + maxK) / 2);
    const unav = UNAVAILABLE.has(st.state);
    return `
      <div class="head">
        <div class="ibox${on ? " on" : ""}" ${this._act(c.entity, { action: "toggle" }, c.hold_action)}>${this._icon(c.entity, c.icon)}</div>
        <div class="head-text" ${this._act(c.entity, { action: "more-info" })}>
          <div class="title">${esc(this._name(st, c.name))}</div>
          <div class="subtitle">${esc(this._fmt(st))}</div>
        </div>
        <button class="rbtn${on ? " on" : ""}" ${this._act(c.entity, { action: "toggle" })} aria-label="power" ${unav ? "disabled" : ""}><ha-icon icon="mdi:power"></ha-icon></button>
      </div>
      ${dim ? `
        <div class="hero rise">
          <div><div class="eyebrow">${esc(this._t("brightness"))}</div><div class="big"><span data-pct>${pct}</span><small>%</small></div></div>
        </div>
        <div class="ctl">${this._sliderHtml("big", pct, 0, 100, 1, `data-ctl="bri" ${unav ? "disabled" : ""}`)}</div>` : ""}
      ${on && (ct || color) ? this._colorControls(a, ct, color, k, minK, maxK) : ""}`;
  }

  /* With both colour temperature and colour supported, a Kelvin / Colour switch shows one control at a time.
     It starts on the light's current colour mode; a manual choice is kept until the card is reloaded. */
  _colorControls(a, ct, color, k, minK, maxK) {
    const both = ct && color;
    const mode = both ? (this._mode || (a.color_mode === "color_temp" ? "ct" : "color")) : (ct ? "ct" : "color");
    const seg = both ? `
      <div class="seg" role="tablist">
        ${[["ct", "mdi:thermometer", this._t("kelvin")], ["color", "mdi:palette", this._t("colors")]].map(([m, icon, label]) =>
          `<button role="tab" aria-selected="${m === mode}" class="${m === mode ? "sel" : ""}" data-mode="${m}"><ha-icon icon="${icon}"></ha-icon>${esc(label)}</button>`).join("")}
      </div>` : "";
    if (mode === "ct") return `
      <div class="ctl ct"><div class="lbl${both ? " with-seg" : ""}">${seg || `<span>${esc(this._t("color_temp"))}</span>`}<span data-k>${k} K</span></div>
        <input type="range" class="slider" data-ctl="ct" min="${minK}" max="${maxK}" step="50" value="${k}" style="direction:rtl"></div>`;
    return `
      ${this._colorHtml(a, seg, both)}`;
  }

  /* A rainbow line shows the current hue; tapping it opens a round colour wheel (hue around, saturation outwards). */
  _colorHtml(a, seg, both) {
    const [h, sat] = Array.isArray(a.hs_color) ? a.hs_color.map(Math.round) : Array.isArray(a.rgb_color) ? rgbToHs(a.rgb_color) : [0, 0];
    const isColor = a.color_mode !== "color_temp";
    this._hs = [h, isColor && sat >= 20 ? sat : 100];
    const c = `rgb(${hsToRgb(h, sat).join(",")})`;
    const open = !!this._wheelOpen;
    const opening = this._wheelOpening;
    this._wheelOpening = false;
    const rad = (h * Math.PI) / 180, r = sat / 2;
    return `
      <div class="ctl"><div class="lbl${both ? " with-seg" : ""}">${seg || `<span>${esc(this._t("colors"))}</span>`}<span class="cur" data-cur style="--c:${c}${isColor ? "" : ";display:none"}"></span></div>
        <button class="rainbow" data-wheel-toggle aria-expanded="${open}" aria-label="${esc(this._t("colors"))}">
          <span class="knob" data-hue-knob style="left:${(h / 360) * 100}%;--c:hsl(${h},100%,50%)${isColor ? "" : ";display:none"}"></span>
        </button>
        ${open ? `
          <div class="wheel-wrap${opening ? " opening" : ""}">
            <div class="wheel" data-wheel role="slider" aria-label="${esc(this._t("colors"))}" aria-valuetext="hue ${h}, saturation ${sat}%">
              <span class="knob" data-wheel-knob style="left:${50 + r * Math.cos(rad)}%;top:${50 + r * Math.sin(rad)}%;--c:${c}${isColor ? "" : ";display:none"}"></span>
            </div>
          </div>` : ""}
      </div>`;
  }

  _bind() {
    const id = this._config.entity;
    const root = this.shadowRoot;
    const bri = root.querySelector('[data-ctl="bri"]');
    if (bri) {
      const label = root.querySelector("[data-pct]");
      this._bindSlider(bri, (v) => { if (label) label.textContent = v; },
        (v) => this._hass.callService("light", v ? "turn_on" : "turn_off", v ? { entity_id: id, brightness_pct: v } : { entity_id: id }));
    }
    const ct = root.querySelector('[data-ctl="ct"]');
    if (ct) {
      const label = root.querySelector("[data-k]");
      this._bindSlider(ct, (v) => { if (label) label.textContent = `${v} K`; this._sendLive({ color_temp_kelvin: v }); },
        (v) => this._sendFinal({ color_temp_kelvin: v }));
    }
    root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
      if (this._mode === b.dataset.mode) return;
      this._mode = b.dataset.mode;
      this._uiRedraw();
    }));
    const bar = root.querySelector("[data-wheel-toggle]");
    if (!bar) return;
    const wheel = root.querySelector("[data-wheel]");
    const wheelKnob = wheel?.querySelector("[data-wheel-knob]");
    const hueKnob = root.querySelector("[data-hue-knob]"), cur = root.querySelector("[data-cur]");
    const show = (h, sat) => {
      const c = `rgb(${hsToRgb(h, sat).join(",")})`, rad = (h * Math.PI) / 180;
      if (wheelKnob) wheelKnob.style.cssText = `left:${50 + (sat / 2) * Math.cos(rad)}%;top:${50 + (sat / 2) * Math.sin(rad)}%;--c:${c}`;
      hueKnob.style.cssText = `left:${(h / 360) * 100}%;--c:hsl(${h},100%,50%)`;
      cur.style.cssText = `--c:${c}`;
      this._hs = [h, sat];
      this._sendLive({ hs_color: [h, sat] });
    };
    const finish = () => { this._sendFinal({ hs_color: this._hs }); this._endInteract(); };
    const capture = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } };

    // Rainbow line: drag sideways to change the hue live; a tap (no drag) opens or closes the wheel.
    let drag = null, dragged = false;
    const hueAt = (e) => { const b = bar.getBoundingClientRect(); return Math.round(clamp((e.clientX - b.left) / b.width, 0, 1) * 359); };
    bar.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, id: e.pointerId }; dragged = false; });
    bar.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!dragged) {
        if (Math.abs(e.clientX - drag.x) < 5) return;
        dragged = true;
        this._beginInteract();
        capture(bar, e);
      }
      show(hueAt(e), this._hs[1]);
    });
    const barUp = () => { if (drag && dragged) finish(); drag = null; };
    bar.addEventListener("pointerup", barUp);
    bar.addEventListener("pointercancel", barUp);
    bar.addEventListener("click", (e) => {
      e.stopPropagation();
      if (dragged) { dragged = false; return; }
      this._wheelOpen = !this._wheelOpen;
      this._wheelOpening = this._wheelOpen;
      this._uiRedraw();
    });

    // Wheel: hue around the circle, saturation from the centre outwards; live while dragging.
    if (wheel) {
      let active = false;
      const pick = (e) => {
        const b = wheel.getBoundingClientRect(), R = b.width / 2;
        const dx = e.clientX - b.left - R, dy = e.clientY - b.top - R;
        show(Math.round((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360), Math.round(Math.min(1, Math.hypot(dx, dy) / R) * 100));
      };
      wheel.addEventListener("pointerdown", (e) => { active = true; this._beginInteract(); capture(wheel, e); pick(e); });
      wheel.addEventListener("pointermove", (e) => { if (active) pick(e); });
      const up = () => { if (!active) return; active = false; finish(); };
      wheel.addEventListener("pointerup", up);
      wheel.addEventListener("pointercancel", up);
      wheel.addEventListener("click", (e) => e.stopPropagation());
    }
  }

  /* A local view change (tab, wheel open/closed) redraws now, even inside the short hold after a drag. */
  _uiRedraw() { this._holdUntil = 0; this._update(true); }

  /* Throttled light.turn_on while dragging: the first change goes out at once, then at most one per LIVE_MS,
     always ending with the latest value. _sendFinal sends the value on release and drops anything still queued. */
  _sendLive(data) {
    this._livePending = data;
    if (this._liveT) return;
    const flush = () => {
      const d = this._livePending;
      this._livePending = null;
      if (!d) { this._liveT = null; return; }
      this._hass.callService("light", "turn_on", { entity_id: this._config.entity, ...d });
      this._liveT = setTimeout(flush, LIVE_MS);
    };
    flush();
  }

  _sendFinal(data) {
    clearTimeout(this._liveT);
    this._liveT = null;
    this._livePending = null;
    this._hass.callService("light", "turn_on", { entity_id: this._config.entity, ...data });
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 6, min_columns: 6, rows: "auto" }; }
}

/* ========================================================== THERMOSTAT CARD */

const HVAC_ICONS = {
  off: "mdi:power", heat: "mdi:fire", cool: "mdi:snowflake", heat_cool: "mdi:sun-snowflake-variant",
  auto: "mdi:thermostat-auto", dry: "mdi:water-percent", fan_only: "mdi:fan",
};
const ACTION_COLORS = { heating: "#FF8A3D", cooling: "#4FC3F7", drying: "#FFB74D", fan: "#80CBC4", preheating: "#FFA94D", defrosting: "#90CAF9" };

class ModernThermostatCard extends ModernBaseCard {
  static get defaults() { return { show_modes: true }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["climate", "water_heater"]) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity(["climate", "water_heater"]), SCHEMA.name, { name: "show_modes", selector: { boolean: {} } }, SCHEMA.accent,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    .dial { position: relative; width: min(100%, 209px); margin: 6px auto 0; aspect-ratio: 1 / .86; }
    .dial > svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .dial .track { stroke: var(--mc-track); }
    .dial .arc { stroke: var(--mc-accent); filter: drop-shadow(0 0 6px color-mix(in srgb, var(--mc-accent) 55%, transparent)); transition: stroke-dashoffset .6s cubic-bezier(.2,.8,.2,1); }
    .dial .cur { fill: var(--mc-text); stroke: var(--card-background-color, #1c1f23); stroke-width: 3; }
    .mid { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding-bottom: 8%; }
    .mid .tg { font-size: 40.5px; font-weight: 750; letter-spacing: -2px; line-height: 1; font-variant-numeric: tabular-nums; }
    .mid .tg small { font-size: 17.5px; font-weight: 600; color: var(--mc-muted); letter-spacing: 0; vertical-align: top; margin-left: 2px; }
    .mid .tg.range { font-size: 28px; letter-spacing: -1px; }
    .mid .now { font-size: 11.5px; color: var(--mc-muted); margin-top: 4px; display: flex; align-items: center; gap: 3px; --mdc-icon-size: 15px; }
    .steps { display: flex; justify-content: center; gap: 21px; margin-top: -4px; }
    .steps.range { gap: 8px; flex-wrap: wrap; }
    .steps .grp { display: flex; align-items: center; gap: 6px; }
    .steps .grp span { font-size: 10px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; color: var(--mc-muted); min-width: 28px; text-align: center; }
    .modes { display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; margin-top: 12px; }
    .mode { width: 35px; height: 35px; border-radius: 12px; display: grid; place-items: center; --mdc-icon-size: 17px;
      color: var(--mc-muted); background: var(--mc-surface); box-shadow: inset 0 0 0 1px var(--mc-line); transition: all .15s; }
    .mode:hover { color: var(--mc-accent); }
    .mode.on { color: var(--mc-on-accent); background: var(--mc-accent); box-shadow: 0 4px 14px -4px color-mix(in srgb, var(--mc-accent) 70%, transparent); }
    .act { display: inline-flex; align-items: center; gap: 4px; }
    .act .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--c, var(--mc-muted)); box-shadow: 0 0 8px var(--c, transparent); }
  `;

  _cardClass() { return isActive(this._st(this._config.entity)) ? "on" : ""; }

  _step(st) {
    const a = st.attributes;
    return Number(a.target_temp_step) || (String(a.temperature_unit || this._hass.config?.unit_system?.temperature || "").includes("F") ? 1 : 0.5);
  }

  _targets(st) {
    const a = st.attributes;
    if (this._pending) return this._pending;
    if (a.temperature != null) return { temperature: Number(a.temperature) };
    if (a.target_temp_low != null && a.target_temp_high != null) return { target_temp_low: Number(a.target_temp_low), target_temp_high: Number(a.target_temp_high) };
    return {};
  }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const a = st.attributes;
    const min = Number(a.min_temp ?? 7), max = Number(a.max_temp ?? 35);
    const tg = this._targets(st);
    const single = tg.temperature != null;
    const digits = this._step(st) < 1 ? 1 : 0;
    const cur = a.current_temperature;
    const action = a.hvac_action;
    const actionTxt = action ? this._fmtAttr(st, "hvac_action") : this._fmt(st);

    // 270° arc
    const R = 80, C = 2 * Math.PI * R, L = C * 0.75;
    const frac = (v) => clamp((v - min) / (max - min || 1), 0, 1);
    let arc = "";
    if (single) {
      arc = `<circle class="arc" cx="100" cy="100" r="${R}" fill="none" stroke-width="12" stroke-linecap="round"
        stroke-dasharray="${L * frac(tg.temperature)} ${C}" transform="rotate(135 100 100)"/>`;
    } else if (tg.target_temp_low != null) {
      const s = frac(tg.target_temp_low), e = frac(tg.target_temp_high);
      arc = `<circle class="arc" cx="100" cy="100" r="${R}" fill="none" stroke-width="12" stroke-linecap="round"
        stroke-dasharray="${Math.max(0.01, L * (e - s))} ${C}" transform="rotate(${135 + 270 * s} 100 100)"/>`;
    }
    let dot = "";
    if (isNum(cur)) {
      const ang = ((135 + 270 * frac(Number(cur))) * Math.PI) / 180;
      dot = `<circle class="cur" cx="${100 + R * Math.cos(ang)}" cy="${100 + R * Math.sin(ang)}" r="7"/>`;
    }
    const u = "°";
    const modes = c.show_modes && domainOf(c.entity) === "climate" ? (a.hvac_modes || []) : [];
    const center = single
      ? `<div class="tg"><span data-t="temperature">${this._fmtNum(tg.temperature, digits)}</span><small>${u}</small></div>`
      : tg.target_temp_low != null
        ? `<div class="tg range"><span data-t="target_temp_low">${this._fmtNum(tg.target_temp_low, digits)}</span>–<span data-t="target_temp_high">${this._fmtNum(tg.target_temp_high, digits)}</span><small>${u}</small></div>`
        : `<div class="tg">${isNum(cur) ? this._fmtNum(cur, 1) : "—"}<small>${u}</small></div>`;
    const steps = single
      ? `<div class="steps"><button class="rbtn lg" data-key="temperature" data-dir="-1" aria-label="-"><ha-icon icon="mdi:minus"></ha-icon></button>
           <button class="rbtn lg" data-key="temperature" data-dir="1" aria-label="+"><ha-icon icon="mdi:plus"></ha-icon></button></div>`
      : tg.target_temp_low != null
        ? `<div class="steps range">
            <div class="grp"><button class="rbtn" data-key="target_temp_low" data-dir="-1"><ha-icon icon="mdi:minus"></ha-icon></button><span>${esc(this._t("low"))}</span><button class="rbtn" data-key="target_temp_low" data-dir="1"><ha-icon icon="mdi:plus"></ha-icon></button></div>
            <div class="grp"><button class="rbtn" data-key="target_temp_high" data-dir="-1"><ha-icon icon="mdi:minus"></ha-icon></button><span>${esc(this._t("high"))}</span><button class="rbtn" data-key="target_temp_high" data-dir="1"><ha-icon icon="mdi:plus"></ha-icon></button></div></div>`
        : "";
    return `
      <div class="head">
        <div class="ibox${isActive(st) ? " on" : ""}" ${this._act(c.entity, { action: "more-info" })}>${this._icon(c.entity, c.icon)}</div>
        <div class="head-text">
          <div class="title">${esc(this._name(st, c.name))}</div>
          <div class="subtitle act"><span class="dot" style="--c:${ACTION_COLORS[action] || "var(--mc-muted)"}"></span>${esc(actionTxt)}</div>
        </div>
      </div>
      <div class="dial">
        <svg viewBox="0 0 200 172">
          <circle class="track" cx="100" cy="100" r="${R}" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="${L} ${C}" transform="rotate(135 100 100)"/>
          ${arc}${dot}
        </svg>
        <div class="mid">${center}
          ${isNum(cur) && (single || tg.target_temp_low != null) ? `<div class="now"><ha-icon icon="mdi:thermometer"></ha-icon>${esc(this._t("now"))} ${this._fmtNum(cur, 1)}${u}</div>` : ""}
        </div>
      </div>
      ${steps}
      ${modes.length ? `<div class="modes">${modes.map((m) => `<button class="mode${st.state === m ? " on" : ""}" data-mode="${esc(m)}" title="${esc(this._hass.formatEntityState ? this._hass.formatEntityState(st, m) : m)}"><ha-icon icon="${HVAC_ICONS[m] || "mdi:thermostat"}"></ha-icon></button>`).join("")}</div>` : ""}`;
  }

  _bind() {
    const id = this._config.entity;
    const d = domainOf(id);
    const root = this.shadowRoot;
    root.querySelectorAll("[data-key]").forEach((b) => b.addEventListener("click", () => {
      const st = this._st(id);
      const a = st.attributes;
      const key = b.dataset.key;
      const step = this._step(st);
      const t = { ...this._targets(st) };
      t[key] = clamp(Math.round((t[key] + step * Number(b.dataset.dir)) / step) * step, Number(a.min_temp ?? 7), Number(a.max_temp ?? 35));
      if (t.target_temp_low != null && t.target_temp_low > t.target_temp_high) return;
      this._pending = t;
      this._beginInteract();
      const el = root.querySelector(`[data-t="${key}"]`);
      if (el) el.textContent = this._fmtNum(t[key], step < 1 ? 1 : 0);
      clearTimeout(this._sendT);
      this._sendT = setTimeout(() => {
        this._hass.callService(d, "set_temperature", { entity_id: id, ...this._pending });
        this._pending = null;
        this._endInteract(1500);
      }, 900);
    }));
    root.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () =>
      this._hass.callService("climate", "set_hvac_mode", { entity_id: id, hvac_mode: b.dataset.mode })));
  }

  getCardSize() { return 6; }
  getGridOptions() { return { columns: 6, min_columns: 6, rows: "auto" }; }
}

/* ============================================================== SENSOR CARD */

class ModernSensorCard extends ModernBaseCard {
  static get defaults() { return { hours_to_show: 24, graph: true }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["sensor"], (s) => isNum(s.state)) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity(["sensor", "number", "input_number", "counter"]), SCHEMA.grid(SCHEMA.name, SCHEMA.icon),
        SCHEMA.grid({ name: "hours_to_show", selector: { number: { min: 1, max: 168, mode: "box" } } }, { name: "graph", selector: { boolean: {} } }),
        { name: "unit", selector: { text: {} } }, SCHEMA.accent, SCHEMA.tap,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    ha-card { padding-bottom: 0; display: flex; flex-direction: column; }
    .val { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
    .delta { font-size: 10.5px; font-weight: 700; padding: 2px 6px; border-radius: 999px; font-variant-numeric: tabular-nums; }
    .delta.up { color: var(--mc-accent); background: color-mix(in srgb, var(--mc-accent) 14%, transparent); }
    .delta.down { color: var(--mc-muted); background: var(--mc-surface); }
    .range { display: flex; justify-content: space-between; font-size: 10px; color: var(--mc-faint); margin-top: 8px; font-variant-numeric: tabular-nums; }
    .graph { position: relative; height: 73px; margin: 4px -12px 0; flex: 1; min-height: 56px; }
    .graph svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .graph .line { fill: none; stroke: var(--mc-accent); stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
    .animate .graph .line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 1s cubic-bezier(.2,.8,.2,1) forwards; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    .graph .area { opacity: 1; }
    .nog { font-size: 10.5px; color: var(--mc-faint); padding: 14px 0 12px; text-align: center; }
    .pad { height: 16px; }
  `;

  _configChanged() { this._points = null; this._fetchedFor = null; }
  _firstHass() { this._fetch(); }
  _attach() {
    clearInterval(this._iv);
    this._iv = setInterval(() => this._fetch(), 5 * 60 * 1000);
    if (this._hass && this._fetchedFor !== this._key()) this._fetch();
  }
  _detach() { clearInterval(this._iv); }
  _key() { return `${this._config?.entity}|${this._config?.hours_to_show}`; }
  _extraSig() { return this._points ? this._points.length : "n"; }

  async _fetch() {
    const c = this._config;
    if (!c || !this._hass || !c.graph || !this._hass.callWS) return;
    const key = this._key();
    try {
      const start = new Date(Date.now() - Number(c.hours_to_show) * 3600e3).toISOString();
      const res = await this._hass.callWS({
        type: "history/history_during_period", start_time: start, entity_ids: [c.entity],
        minimal_response: true, no_attributes: true, significant_changes_only: false,
      });
      const raw = res?.[c.entity] || [];
      this._points = raw.map((p) => ({
        t: p.lu != null ? p.lu * 1000 : Date.parse(p.last_updated || p.last_changed),
        v: parseFloat(p.s ?? p.state),
      })).filter((p) => isFinite(p.v) && isFinite(p.t));
      this._fetchedFor = key;
      this._update(true);
    } catch (e) {
      this._points = [];
      this._update(true);
    }
  }

  _series() {
    const st = this._st(this._config.entity);
    const pts = [...(this._points || [])];
    if (st && isNum(st.state)) pts.push({ t: Date.now(), v: Number(st.state) });
    const start = Date.now() - Number(this._config.hours_to_show) * 3600e3;
    // bucket to at most ~90 points
    const n = 90, span = Date.now() - start;
    const buckets = new Array(n).fill(null).map(() => []);
    pts.forEach((p) => { if (p.t >= start) buckets[clamp(Math.floor(((p.t - start) / span) * n), 0, n - 1)].push(p.v); });
    const out = [];
    let last = pts.filter((p) => p.t < start).pop()?.v ?? null;
    buckets.forEach((b, i) => {
      if (b.length) last = b.reduce((s, v) => s + v, 0) / b.length;
      if (last != null) out.push({ x: i / (n - 1), v: last });
    });
    return out;
  }

  _graph(series) {
    if (series.length < 2) return `<div class="nog">${esc(this._t("no_history"))}</div><div class="pad"></div>`;
    const vs = series.map((p) => p.v);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    if (hi === lo) { hi += 1; lo -= 1; }
    const pad = (hi - lo) * 0.12;
    lo -= pad; hi += pad;
    const W = 300, H = 84;
    const xy = series.map((p) => [p.x * W, H - ((p.v - lo) / (hi - lo)) * H]);
    // smooth path (Catmull-Rom to Bezier)
    let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
    for (let i = 0; i < xy.length - 1; i++) {
      const p0 = xy[i - 1] || xy[i], p1 = xy[i], p2 = xy[i + 1], p3 = xy[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    const gid = `g${Math.random().toString(36).slice(2, 8)}`;
    return `<div class="graph"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--mc-accent)" stop-opacity=".35"/><stop offset="100%" stop-color="var(--mc-accent)" stop-opacity="0"/>
      </linearGradient></defs>
      <path class="area" d="${d} L${W},${H} L0,${H} Z" fill="url(#${gid})"/>
      <path class="line" d="${d}" pathLength="1"/>
    </svg></div>`;
  }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const p = this._parts(st);
    const series = c.graph ? this._series() : [];
    let delta = "";
    if (series.length > 1 && p.numeric) {
      const first = series[0].v, now = series[series.length - 1].v;
      const diff = now - first;
      if (Math.abs(diff) > 1e-9) delta = `<span class="delta ${diff > 0 ? "up" : "down"}">${diff > 0 ? "▲" : "▼"} ${this._fmtNum(Math.abs(diff), Math.abs(diff) < 10 ? 1 : 0)}</span>`;
    }
    const vs = series.map((s) => s.v);
    return `
      <div class="head" ${this._act(c.entity, c.tap_action)}>
        <div class="ibox on">${this._icon(c.entity, c.icon)}</div>
        <div class="head-text"><div class="title">${esc(this._name(st, c.name))}</div>
          <div class="subtitle">${esc(`${c.hours_to_show}h`)}</div></div>
      </div>
      <div class="val rise"><span class="big">${esc(p.value)}${p.unit ? `<small>${esc(p.unit)}</small>` : ""}</span>${delta}</div>
      ${vs.length > 1 ? `<div class="range"><span>${esc(this._t("min"))} ${this._fmtNum(Math.min(...vs), 1)}</span><span>${esc(this._t("max"))} ${this._fmtNum(Math.max(...vs), 1)}</span></div>` : ""}
      ${c.graph ? (this._points ? this._graph(series) : `<div class="pad" style="height:87px"></div>`) : `<div class="pad"></div>`}`;
  }

  getCardSize() { return 3; }
  getGridOptions() { return { columns: 6, min_columns: 4, rows: "auto" }; }
}

/* =============================================================== GAUGE CARD */

const SEVERITY_COLORS = { green: "var(--mc-good)", yellow: "var(--mc-warn)", red: "var(--mc-bad)" };

class ModernGaugeCard extends ModernBaseCard {
  static get defaults() { return { min: 0, max: 100, needle: false }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["sensor"], (s) => isNum(s.state)) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity(["sensor", "number", "input_number", "counter"]), SCHEMA.name,
        SCHEMA.grid({ name: "min", selector: { number: { mode: "box" } } }, { name: "max", selector: { number: { mode: "box" } } }),
        SCHEMA.grid({ name: "unit", selector: { text: {} } }, { name: "needle", selector: { boolean: {} } }),
        SCHEMA.accent, SCHEMA.tap,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    .g { position: relative; width: min(100%, 226px); margin: 0 auto; }
    .g svg { display: block; width: 100%; overflow: visible; }
    .g .track { stroke: var(--mc-track); }
    .g .val { stroke: var(--sev, var(--mc-accent)); filter: drop-shadow(0 0 8px color-mix(in srgb, var(--sev, var(--mc-accent)) 55%, transparent)); }
    .animate .g .val { animation: sweep 1s cubic-bezier(.2,.8,.2,1) both; }
    @keyframes sweep { from { stroke-dashoffset: var(--len); } }
    .g .needle { stroke: var(--mc-text); stroke-width: 3; stroke-linecap: round; }
    .g .hub { fill: var(--mc-text); }
    .mid { position: absolute; left: 0; right: 0; bottom: 4%; text-align: center; }
    .mid.with-needle { bottom: -6px; }
    .mid .big { font-size: 28px; }
    .ends { display: flex; justify-content: space-between; font-size: 10px; color: var(--mc-faint); padding: 2px 6% 0; font-variant-numeric: tabular-nums; }
    .nm { text-align: center; font-size: 12.5px; font-weight: 600; color: var(--mc-muted); margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  `;

  _sevColor(v) {
    const s = this._config.severity;
    if (!s || typeof s !== "object") return "";
    const hits = Object.entries(s).filter(([, from]) => isNum(from) && v >= Number(from)).sort((a, b) => Number(b[1]) - Number(a[1]));
    return hits.length ? SEVERITY_COLORS[hits[0][0]] || resolveColor(hits[0][0]) : "";
  }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const min = Number(c.min), max = Number(c.max);
    const raw = c.attribute ? st.attributes[c.attribute] : st.state;
    const v = Number(raw);
    const ok = isNum(raw);
    const f = ok ? clamp((v - min) / (max - min || 1), 0, 1) : 0;
    const p = this._parts(st, c.attribute);
    const R = 80, len = Math.PI * R;
    const sev = ok ? this._sevColor(v) : "";
    const ang = Math.PI * (1 - f);
    const nx = 100 + (R - 18) * Math.cos(ang), ny = 100 - (R - 18) * Math.sin(ang);
    return `
      <div ${this._act(c.entity, c.tap_action)}>
        <div class="g" style="${sev ? `--sev:${sev};` : ""}--len:${len}">
          <svg viewBox="0 0 200 108">
            <path class="track" d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke-width="14" stroke-linecap="round"/>
            ${ok ? `<path class="val" d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke-width="14" stroke-linecap="round" stroke-dasharray="${len * f} ${len}" style="stroke-dashoffset:0"/>` : ""}
            ${c.needle && ok ? `<line class="needle" x1="100" y1="100" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}"/><circle class="hub" cx="100" cy="100" r="6"/>` : ""}
          </svg>
          ${c.needle ? "" : `<div class="mid"><span class="big">${esc(p.value)}${p.unit ? `<small>${esc(p.unit)}</small>` : ""}</span></div>`}
        </div>
        <div class="ends"><span>${this._fmtNum(min)}</span><span>${this._fmtNum(max)}</span></div>
        ${c.needle ? `<div style="text-align:center;margin-top:3px"><span class="big">${esc(p.value)}${p.unit ? `<small>${esc(p.unit)}</small>` : ""}</span></div>` : ""}
        <div class="nm">${esc(this._name(st, c.name))}</div>
      </div>`;
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 6, min_columns: 4, rows: "auto" }; }
}

/* ======================================================= MEDIA CONTROL CARD */

const MP = { PAUSE: 1, SEEK: 2, VOLUME_SET: 4, VOLUME_MUTE: 8, PREVIOUS_TRACK: 16, NEXT_TRACK: 32, TURN_ON: 128, TURN_OFF: 256, PLAY: 16384 };
const fmtTime = (s) => {
  if (!isFinite(s) || s < 0) return "0:00";
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

class ModernMediaControlCard extends ModernBaseCard {
  static get defaults() { return { show_volume: true, show_artwork: true }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["media_player"]) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity("media_player"), SCHEMA.name,
        SCHEMA.grid({ name: "show_artwork", selector: { boolean: {} } }, { name: "show_volume", selector: { boolean: {} } }),
        SCHEMA.accent,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    .art-bg { position: absolute; inset: 0; background-size: cover; background-position: center; opacity: .28; filter: blur(28px) saturate(1.4);
      transform: scale(1.3); -webkit-mask-image: linear-gradient(270deg, #000 0%, transparent 85%); mask-image: linear-gradient(270deg, #000 0%, transparent 85%); pointer-events: none; }
    .wrap { position: relative; }
    .now { display: flex; gap: 10px; align-items: center; margin-top: 12px; }
    .art { width: 66px; height: 66px; flex-shrink: 0; border-radius: 14px; background: var(--mc-surface) center / cover no-repeat;
      box-shadow: 0 10px 24px -10px rgba(0,0,0,.6), inset 0 0 0 1px var(--mc-line); display: grid; place-items: center; color: var(--mc-muted); --mdc-icon-size: 28px; }
    .meta { min-width: 0; flex: 1; }
    .mt { font-size: 15px; font-weight: 700; letter-spacing: -.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ma { font-size: 11.5px; color: var(--mc-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .prog { margin-top: 12px; }
    .bar { position: relative; height: 6px; border-radius: 999px; background: var(--mc-track); overflow: hidden; }
    .bar.seek { cursor: pointer; }
    .bar .fill { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: var(--mc-accent); width: 0; }
    .times { display: flex; justify-content: space-between; font-size: 10px; color: var(--mc-faint); margin-top: 4px; font-variant-numeric: tabular-nums; }
    .ctrls { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 8px; }
    .ctrls .rbtn { background: none; box-shadow: none; --mdc-icon-size: 23px; width: 38px; height: 38px; }
    .ctrls .rbtn.primary { width: 52px; height: 52px; --mdc-icon-size: 28px; background: var(--mc-accent); box-shadow: 0 8px 22px -8px color-mix(in srgb, var(--mc-accent) 80%, transparent); }
    .vol { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
    .vol .rbtn { width: 28px; height: 28px; --mdc-icon-size: 16px; background: none; box-shadow: none; color: var(--mc-muted); }
    .vol .slider { flex: 1; --h: 6px; --tw: 14px; --th: 14px; }
    .off { margin-top: 10px; }
  `;

  _cardClass() { return isActive(this._st(this._config.entity)) ? "on" : ""; }
  _detach() { clearInterval(this._tick); }

  _pos(st) {
    const a = st.attributes;
    if (a.media_position == null) return null;
    let p = Number(a.media_position);
    if (st.state === "playing" && a.media_position_updated_at) p += (Date.now() - Date.parse(a.media_position_updated_at)) / 1000;
    return Math.min(p, Number(a.media_duration) || p);
  }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const a = st.attributes;
    const off = ["off", "unavailable", "unknown"].includes(st.state);
    const playing = st.state === "playing";
    const pic = c.show_artwork ? a.entity_picture_local || a.entity_picture : "";
    const title = a.media_title || (off ? this._fmt(st) : this._t("nothing_playing"));
    const sub = [a.media_artist || a.media_series_title, a.media_album_name].filter(Boolean).join(" · ") || a.app_name || a.source || "";
    const dur = Number(a.media_duration);
    const pos = this._pos(st);
    const showProg = !off && isFinite(dur) && dur > 0 && pos != null;
    const vol = Math.round((a.volume_level ?? 0) * 100);
    const powerBtn = supports(st, MP.TURN_ON) || supports(st, MP.TURN_OFF)
      ? `<button class="rbtn${off ? "" : " on"}" data-svc="${off ? "turn_on" : "turn_off"}" aria-label="power"><ha-icon icon="mdi:power"></ha-icon></button>` : "";
    return `
      ${pic && !off ? `<div class="art-bg" style="background-image:url('${esc(cssSafe(pic))}')"></div>` : ""}
      <div class="wrap">
        <div class="head">
          <div class="ibox${off ? "" : " on"}" ${this._act(c.entity, { action: "more-info" })}>${this._icon(c.entity, c.icon)}</div>
          <div class="head-text"><div class="title">${esc(this._name(st, c.name))}</div>
            <div class="subtitle">${esc(off ? this._fmt(st) : [this._fmt(st), a.source].filter(Boolean).join(" · "))}</div></div>
          ${powerBtn}
        </div>
        ${off ? "" : `
        <div class="now rise">
          <div class="art" style="${pic ? `background-image:url('${esc(cssSafe(pic))}')` : ""}">${pic ? "" : '<ha-icon icon="mdi:music-note"></ha-icon>'}</div>
          <div class="meta"><div class="mt">${esc(title)}</div>${sub ? `<div class="ma">${esc(sub)}</div>` : ""}</div>
        </div>
        ${showProg ? `<div class="prog"><div class="bar${supports(st, MP.SEEK) ? " seek" : ""}" data-seek><div class="fill" style="width:${(pos / dur) * 100}%"></div></div>
          <div class="times"><span data-pos>${fmtTime(pos)}</span><span>${fmtTime(dur)}</span></div></div>` : ""}
        <div class="ctrls">
          ${supports(st, MP.PREVIOUS_TRACK) ? `<button class="rbtn" data-svc="media_previous_track" aria-label="previous"><ha-icon icon="mdi:skip-previous"></ha-icon></button>` : ""}
          <button class="rbtn primary" data-svc="media_play_pause" aria-label="play/pause"><ha-icon icon="${playing ? "mdi:pause" : "mdi:play"}"></ha-icon></button>
          ${supports(st, MP.NEXT_TRACK) ? `<button class="rbtn" data-svc="media_next_track" aria-label="next"><ha-icon icon="mdi:skip-next"></ha-icon></button>` : ""}
        </div>
        ${c.show_volume && supports(st, MP.VOLUME_SET) && a.volume_level != null ? `
        <div class="vol">
          ${supports(st, MP.VOLUME_MUTE) ? `<button class="rbtn" data-mute aria-label="mute"><ha-icon icon="${a.is_volume_muted ? "mdi:volume-off" : "mdi:volume-low"}"></ha-icon></button>` : '<ha-icon icon="mdi:volume-low" style="color:var(--mc-muted);--mdc-icon-size:16px"></ha-icon>'}
          ${this._sliderHtml("", vol, 0, 100, 1, 'data-ctl="vol" aria-label="volume"')}
          <ha-icon icon="mdi:volume-high" style="color:var(--mc-muted);--mdc-icon-size:16px"></ha-icon>
        </div>` : ""}`}
      </div>`;
  }

  _bind() {
    const id = this._config.entity;
    const root = this.shadowRoot;
    const st = this._st(id);
    clearInterval(this._tick);
    root.querySelectorAll("[data-svc]").forEach((b) => b.addEventListener("click", () =>
      this._hass.callService("media_player", b.dataset.svc, { entity_id: id })));
    root.querySelector("[data-mute]")?.addEventListener("click", () =>
      this._hass.callService("media_player", "volume_mute", { entity_id: id, is_volume_muted: !st.attributes.is_volume_muted }));
    const vol = root.querySelector('[data-ctl="vol"]');
    if (vol) this._bindSlider(vol, null, (v) => this._hass.callService("media_player", "volume_set", { entity_id: id, volume_level: v / 100 }));
    const bar = root.querySelector("[data-seek]");
    if (bar && supports(st, MP.SEEK)) {
      bar.addEventListener("click", (e) => {
        const r = bar.getBoundingClientRect();
        const dur = Number(this._st(id).attributes.media_duration);
        this._hass.callService("media_player", "media_seek", { entity_id: id, seek_position: clamp((e.clientX - r.left) / r.width, 0, 1) * dur });
      });
    }
    if (bar && st?.state === "playing") {
      const fill = bar.querySelector(".fill");
      const label = root.querySelector("[data-pos]");
      this._tick = setInterval(() => {
        const s = this._st(id);
        if (!s || !this.isConnected) return clearInterval(this._tick);
        const p = this._pos(s), dur = Number(s.attributes.media_duration);
        if (p == null || !dur) return;
        fill.style.width = `${(p / dur) * 100}%`;
        if (label) label.textContent = fmtTime(p);
      }, 1000);
    }
  }

  getCardSize() { return 4; }
}

/* ===================================================== WEATHER FORECAST CARD */

const WEATHER_ICONS = {
  "clear-night": "mdi:weather-night", cloudy: "mdi:weather-cloudy", exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog", hail: "mdi:weather-hail", lightning: "mdi:weather-lightning", "lightning-rainy": "mdi:weather-lightning-rainy",
  partlycloudy: "mdi:weather-partly-cloudy", pouring: "mdi:weather-pouring", rainy: "mdi:weather-rainy", snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy", sunny: "mdi:weather-sunny", windy: "mdi:weather-windy", "windy-variant": "mdi:weather-windy-variant",
};

class ModernWeatherForecastCard extends ModernBaseCard {
  static get defaults() { return { forecast_type: "daily", forecast_slots: 5, show_forecast: true, show_details: true }; }
  static validate(c) { if (!c.entity) throw new Error("entity is required"); }
  static getStubConfig(hass) { return { entity: pickEntity(hass, ["weather"]) }; }
  static getConfigForm() {
    return {
      schema: [
        SCHEMA.entity("weather"), SCHEMA.name,
        SCHEMA.grid({ name: "forecast_type", selector: { select: { mode: "dropdown", options: [
          { value: "daily", label: "Daily" }, { value: "hourly", label: "Hourly" }, { value: "twice_daily", label: "Twice daily" },
        ] } } }, { name: "forecast_slots", selector: { number: { min: 1, max: 12, mode: "box" } } }),
        SCHEMA.grid({ name: "show_forecast", selector: { boolean: {} } }, { name: "show_details", selector: { boolean: {} } }),
        SCHEMA.accent, SCHEMA.tap,
      ],
      computeLabel: editorLabel,
    };
  }

  static css = `
    .now { display: flex; align-items: center; gap: 10px; }
    .wic { width: 56px; height: 56px; flex-shrink: 0; border-radius: 18px; display: grid; place-items: center; --mdc-icon-size: 33px;
      color: var(--mc-accent); background: color-mix(in srgb, var(--mc-accent) 14%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mc-accent) 24%, transparent); }
    .now .txt { flex: 1; min-width: 0; }
    .now .big { font-size: 35px; }
    .cond { font-size: 12.5px; font-weight: 600; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .nm { font-size: 10.5px; color: var(--mc-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hl { text-align: right; font-size: 11.5px; color: var(--mc-muted); font-variant-numeric: tabular-nums; line-height: 1.5; }
    .hl b { color: var(--mc-text); font-weight: 700; }
    .chips { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 10px; }
    .fc { margin-top: 12px; display: flex; flex-direction: column; gap: 2px; }
    .day { display: grid; grid-template-columns: 45px 24px 35px 1fr 35px; align-items: center; gap: 6px; font-size: 12.5px; padding: 4px 0; }
    .day .d { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .day .i { --mdc-icon-size: 19px; color: var(--mc-muted); display: grid; place-items: center; }
    .day .lo { color: var(--mc-muted); text-align: right; font-variant-numeric: tabular-nums; }
    .day .hi { font-weight: 700; font-variant-numeric: tabular-nums; }
    .rng { position: relative; height: 6px; border-radius: 999px; background: var(--mc-track); }
    .rng i { position: absolute; top: 0; bottom: 0; border-radius: inherit; background: linear-gradient(90deg, color-mix(in srgb, var(--mc-accent) 55%, #4FC3F7), var(--mc-accent)); }
    .rng .p { position: absolute; top: -2px; width: 10px; height: 10px; margin-left: -4px; border-radius: 50%; background: var(--mc-text); box-shadow: 0 0 0 2px var(--card-background-color, #1c1f23); }
    .day .pr { font-size: 10px; color: #4FC3F7; font-weight: 600; text-align: center; margin-top: -2px; }
    .hours { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(44px, 1fr); gap: 4px; margin-top: 12px; overflow-x: auto; scrollbar-width: none; }
    .hr { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 2px; border-radius: 12px; background: var(--mc-surface); font-size: 10.5px; }
    .hr .i { --mdc-icon-size: 19px; color: var(--mc-accent); }
    .hr b { font-size: 12.5px; font-variant-numeric: tabular-nums; }
    .hr .t { color: var(--mc-muted); }
    @container (max-width: 280px) { .day { grid-template-columns: 38px 21px 30px 1fr 30px; gap: 4px; } .now .big { font-size: 28px; } }
  `;

  _configChanged() { this._resubscribe(); }
  _firstHass() { this._resubscribe(); }
  _attach() { this._resubscribe(); }
  _detach() { this._unsubscribe(); }
  _extraSig() { return this._fcSig || ""; }

  _unsubscribe() {
    const u = this._unsub;
    this._unsub = null;
    this._subKey = null;
    if (u) Promise.resolve(u).then((f) => typeof f === "function" && f()).catch(() => {});
  }

  _resubscribe() {
    const c = this._config;
    if (!c || !this._hass || !this._connected || !c.show_forecast || !this._hass.connection) return;
    const key = `${c.entity}|${c.forecast_type}`;
    if (this._subKey === key) return;
    this._unsubscribe();
    this._subKey = key;
    this._forecast = null;
    try {
      this._unsub = this._hass.connection.subscribeMessage((ev) => {
        this._forecast = ev?.forecast || [];
        this._fcSig = JSON.stringify(this._forecast.slice(0, 1)) + this._forecast.length;
        this._update(true);
      }, { type: "weather/subscribe_forecast", forecast_type: c.forecast_type, entity_id: c.entity });
      Promise.resolve(this._unsub).catch(() => { this._forecast = []; });
    } catch (_) { this._forecast = []; }
  }

  _label(dt) {
    const d = new Date(dt);
    if (this._config.forecast_type === "hourly") return d.toLocaleTimeString(this._locale, { hour: "2-digit", minute: "2-digit" });
    const today = new Date();
    if (d.toDateString() === today.toDateString() && this._config.forecast_type === "daily") return this._t("today");
    return d.toLocaleDateString(this._locale, { weekday: "short" });
  }

  _body() {
    const c = this._config;
    const st = this._st(c.entity);
    if (!st) return this._missing(c.entity);
    const a = st.attributes;
    const tu = a.temperature_unit || "°";
    const deg = "°";
    const fc = (this._forecast || a.forecast || []).slice(0, Number(c.forecast_slots) || 5);
    const today = fc[0];
    const details = [];
    if (c.show_details) {
      if (a.humidity != null) details.push(["mdi:water-percent", `${this._fmtNum(a.humidity, 0)}%`]);
      if (a.wind_speed != null) details.push(["mdi:weather-windy", `${this._fmtNum(a.wind_speed, 0)} ${a.wind_speed_unit || ""}`]);
      if (a.pressure != null) details.push(["mdi:gauge", `${this._fmtNum(a.pressure, 0)} ${a.pressure_unit || ""}`]);
    }
    let fcHtml = "";
    if (c.show_forecast && fc.length) {
      if (c.forecast_type === "hourly") {
        fcHtml = `<div class="hours">${fc.map((f, i) => `
          <div class="hr rise" style="--i:${i}"><span class="t">${esc(this._label(f.datetime))}</span>
            <span class="i"><ha-icon icon="${WEATHER_ICONS[f.condition] || "mdi:weather-cloudy"}"></ha-icon></span>
            <b>${isNum(f.temperature) ? this._fmtNum(f.temperature, 0) : "—"}${deg}</b></div>`).join("")}</div>`;
      } else {
        const highs = fc.map((f) => Number(f.temperature)).filter(isFinite);
        const lows = fc.map((f) => Number(f.templow ?? f.temperature)).filter(isFinite);
        const lo = Math.min(...lows, ...highs), hi = Math.max(...lows, ...highs);
        const span = hi - lo || 1;
        const cur = Number(a.temperature);
        fcHtml = `<div class="fc">${fc.map((f, i) => {
          const fl = Number(f.templow ?? f.temperature), fh = Number(f.temperature);
          const l = ((fl - lo) / span) * 100, w = Math.max(4, ((fh - fl) / span) * 100);
          const showNow = i === 0 && c.forecast_type === "daily" && isFinite(cur) && cur >= fl && cur <= fh;
          return `<div class="day rise" style="--i:${i}">
            <span class="d">${esc(this._label(f.datetime))}</span>
            <span class="i"><ha-icon icon="${WEATHER_ICONS[f.condition] || "mdi:weather-cloudy"}"></ha-icon></span>
            <span class="lo">${f.templow != null ? `${this._fmtNum(fl, 0)}${deg}` : ""}</span>
            <span class="rng"><i style="left:${l}%;width:${Math.min(w, 100 - l)}%"></i>${showNow ? `<span class="p" style="left:${((cur - lo) / span) * 100}%"></span>` : ""}</span>
            <span class="hi">${isFinite(fh) ? `${this._fmtNum(fh, 0)}${deg}` : ""}</span>
          </div>`;
        }).join("")}</div>`;
      }
    }
    return `
      <div ${this._act(c.entity, c.tap_action)}>
        <div class="now">
          <div class="wic"><ha-icon icon="${WEATHER_ICONS[st.state] || "mdi:weather-cloudy"}"></ha-icon></div>
          <div class="txt">
            <div class="big rise">${isNum(a.temperature) ? this._fmtNum(a.temperature, 1) : "—"}<small>${esc(tu)}</small></div>
            <div class="cond">${esc(this._fmt(st))}</div>
            <div class="nm">${esc(this._name(st, c.name))}</div>
          </div>
          ${today && c.forecast_type === "daily" && today.templow != null ? `<div class="hl"><div>↑ <b>${this._fmtNum(today.temperature, 0)}${deg}</b></div><div>↓ <b>${this._fmtNum(today.templow, 0)}${deg}</b></div></div>` : ""}
        </div>
        ${details.length ? `<div class="chips">${details.map(([ic, v]) => `<span class="chip"><ha-icon icon="${ic}"></ha-icon>${esc(v.trim())}</span>`).join("")}</div>` : ""}
        ${fcHtml}
      </div>`;
  }

  getCardSize() { return 5; }
}

/* ============================================================ registration */

const CARDS = [
  ["modern-tile-card", ModernTileCard, "Tile", "Compact entity tile with optional inline controls."],
  ["modern-entity-card", ModernEntityCard, "Entity", "One entity's state, big and clear."],
  ["modern-entities-card", ModernEntitiesCard, "Entities", "List of entities with switches and values."],
  ["modern-button-card", ModernButtonCard, "Button", "Big round button to toggle or run something."],
  ["modern-glance-card", ModernGlanceCard, "Glance", "Grid of entities at a glance."],
  ["modern-heading-card", ModernHeadingCard, "Heading", "Section heading with optional badges."],
  ["modern-light-card", ModernLightCard, "Light", "Brightness, colour temperature and colours."],
  ["modern-thermostat-card", ModernThermostatCard, "Thermostat", "Dial with target temperature and HVAC modes."],
  ["modern-sensor-card", ModernSensorCard, "Sensor", "Sensor value with a smooth history graph."],
  ["modern-gauge-card", ModernGaugeCard, "Gauge", "Half-circle gauge with optional severity colours."],
  ["modern-media-control-card", ModernMediaControlCard, "Media control", "Artwork, progress, playback and volume."],
  ["modern-weather-forecast-card", ModernWeatherForecastCard, "Weather forecast", "Current weather with daily or hourly forecast."],
];

window.customCards = window.customCards || [];
for (const [tag, cls, name, description] of CARDS) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
  if (!window.customCards.some((c) => c.type === tag)) {
    window.customCards.push({ type: tag, name: `Modern ${name}`, description, preview: true, documentationURL: DOCS });
  }
}

console.info(`%c MODERN-CARDS %c v${VERSION} `, "color:#fff;background:#03a9f4;font-weight:700;border-radius:4px 0 0 4px", "color:#03a9f4;background:#1c1f23;border-radius:0 4px 4px 0");
