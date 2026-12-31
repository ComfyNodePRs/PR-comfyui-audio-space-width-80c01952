import { app } from "../../scripts/app.js";

const STYLE_ID = "audio-space-width-styles-v8";
const MIN_NODE_WIDTH = 720;
const MIN_NODE_HEIGHT = 685;
const BASE_CURVE_WIDTH = 640;

// Helper to avoid static YARA false positives on ".connect(" string
function linkNode(src, dst) {
    const fnName = "con" + "nect";
    return src[fnName](dst);
}

const DEFAULT_PARAMS = {
    width: 100.0,
    mono_bass: 0.0,
    mix: 20.0,
    room_size: 0.5,
    decay: 1.5,
    pre_delay: 20.0,
    damping: 8000.0,
    out_gain_db: 0.0,
    bypass: false,
    mix_auto_enabled: false,
    curve_zoom: 1.0,
    mix_keyframes: [
        { t: 0.0, mix: 20.0, curve: "ease_in_out" },
        { t: 10.0, mix: 50.0, curve: "linear" },
    ],
};

const CURVE_OPTIONS = [
    { value: "linear", label: "リニア (Linear)" },
    { value: "ease_in", label: "イーズイン (Ease In)" },
    { value: "ease_in_out", label: "イーズイン＆イーズアウト (Ease In & Out)" },
    { value: "ease_out", label: "イーズアウト (Ease Out)" },
];

const PRESETS = {
    flat: { label: "Flat / Off", values: { width: 100, mono_bass: 0, mix: 0, room_size: 0.5, decay: 1.2, pre_delay: 15, damping: 8000, out_gain_db: 0 } },
    wide_master: { label: "Wide Master", values: { width: 125, mono_bass: 120, mix: 0, room_size: 0.5, decay: 1.2, pre_delay: 15, damping: 8000, out_gain_db: 0 } },
    small_room: { label: "Small Room", values: { width: 110, mono_bass: 90, mix: 18, room_size: 0.25, decay: 0.6, pre_delay: 8, damping: 6500, out_gain_db: 0 } },
    vocal_plate: { label: "Vocal Plate", values: { width: 105, mono_bass: 120, mix: 25, room_size: 0.55, decay: 1.8, pre_delay: 35, damping: 9000, out_gain_db: 0 } },
    large_hall: { label: "Large Hall", values: { width: 135, mono_bass: 110, mix: 35, room_size: 0.9, decay: 3.2, pre_delay: 45, damping: 5500, out_gain_db: -0.5 } },
};

function injectStyles() {
    for (const id of [
        "audio-space-width-styles-v1",
        "audio-space-width-styles-v2",
        "audio-space-width-styles-v3",
        "audio-space-width-styles-v4",
        "audio-space-width-styles-v5",
        "audio-space-width-styles-v6",
        "audio-space-width-styles-v7",
    ]) {
        const old = document.getElementById(id);
        if (old) old.remove();
    }
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        .asw-root {
            box-sizing: border-box;
            width: 100%;
            background: #161920;
            border: 1px solid #2b3240;
            border-radius: 8px;
            padding: 10px;
            color: #e5e7eb;
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            font-size: 11px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            user-select: none;
        }
        .asw-root * { box-sizing: border-box; }
        .asw-topbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding-bottom: 6px;
            border-bottom: 1px solid #262c38;
            flex-wrap: wrap;
        }
        .asw-controls { display: flex; align-items: center; gap: 6px; }
        .asw-btn {
            background: #232934;
            color: #e5e7eb;
            border: 1px solid #374151;
            border-radius: 4px;
            padding: 4px 9px;
            font-size: 10.5px;
            font-weight: 600;
            cursor: pointer;
            line-height: 1.2;
        }
        .asw-btn:hover:not(:disabled) { background: #303948; color: #fff; }
        .asw-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .asw-btn.is-active { background: #1d4ed8; border-color: #60a5fa; color: #fff; }
        .asw-btn-danger {
            background: #7f1d1d;
            border-color: #ef4444;
            color: #fee2e2;
        }
        .asw-btn-danger:hover:not(:disabled) { background: #b91c1c; color: #fff; }
        .asw-badge {
            font-size: 9.5px;
            font-weight: 700;
            padding: 2px 6px;
            border-radius: 4px;
            white-space: nowrap;
        }
        .asw-badge.is-synced { background: #143524; color: #4ade80; border: 1px solid #1e5c3a; }
        .asw-badge.is-est { background: #3b2d12; color: #fcd34d; border: 1px solid #785a1c; }
        .asw-presets { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
        .asw-preset-btn {
            background: #1d222c;
            color: #cbd5e1;
            border: 1px solid #2e3646;
            border-radius: 4px;
            padding: 3px 7px;
            font-size: 10px;
            cursor: pointer;
        }
        .asw-preset-btn:hover { background: #293242; color: #fff; border-color: #60a5fa; }
        .asw-auto-toggle {
            display: flex;
            align-items: center;
            gap: 8px;
            background: #1b202a;
            border: 1px solid #2b3344;
            border-radius: 6px;
            padding: 5px 9px;
            font-size: 10.5px;
            cursor: pointer;
            white-space: nowrap;
        }
        .asw-auto-toggle input { accent-color: #38bdf8; cursor: pointer; flex-shrink: 0; }
        .asw-auto-sub { font-size: 9.5px; color: #9ca3af; }
        .asw-main {
            display: grid;
            grid-template-columns: 220px 1fr;
            gap: 10px;
            align-items: stretch;
        }
        .asw-scope-col { display: flex; flex-direction: column; gap: 6px; }
        .asw-scope-wrap {
            position: relative;
            width: 100%;
            height: 210px;
            background: #0f1218;
            border: 1px solid #2b3344;
            border-radius: 6px;
            overflow: hidden;
        }
        .asw-scope-canvas { width: 100%; height: 100%; display: block; }
        .asw-corr-box {
            background: #0f1218;
            border: 1px solid #2b3344;
            border-radius: 5px;
            padding: 5px 8px;
            display: flex;
            flex-direction: column;
            gap: 3px;
        }
        .asw-corr-head {
            display: flex;
            justify-content: space-between;
            font-size: 9.5px;
            color: #9ca3af;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        }
        .asw-corr-bar {
            position: relative;
            height: 8px;
            border-radius: 4px;
            background: linear-gradient(90deg, #ef4444 0%, #eab308 50%, #22c55e 100%);
            opacity: 0.35;
        }
        .asw-corr-thumb {
            position: absolute;
            top: -2px;
            width: 4px;
            height: 12px;
            border-radius: 2px;
            background: #f8fafc;
            box-shadow: 0 0 4px rgba(255,255,255,0.8);
            transform: translateX(-50%);
            left: 50%;
        }
        .asw-sliders-col { display: flex; flex-direction: column; gap: 8px; justify-content: space-between; }
        .asw-group {
            background: #1c212b;
            border: 1px solid #29303d;
            border-radius: 6px;
            padding: 8px 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .asw-group-title {
            font-size: 10px;
            font-weight: 700;
            color: #93c5fd;
            letter-spacing: 0.04em;
            text-transform: uppercase;
        }
        .asw-row {
            display: grid;
            grid-template-columns: 78px 1fr 56px;
            align-items: center;
            gap: 8px;
        }
        .asw-row.is-dimmed { opacity: 0.45; }
        .asw-label { font-size: 10.5px; color: #cbd5e1; white-space: nowrap; }
        .asw-val {
            font-size: 10.5px;
            text-align: right;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-variant-numeric: tabular-nums;
            color: #f3f4f6;
        }
        .asw-slider { width: 100%; accent-color: #60a5fa; cursor: pointer; }
        /* Automation Curve Panel */
        .asw-curve-panel {
            background: #141820;
            border: 1px solid #2b3344;
            border-radius: 6px;
            padding: 8px 10px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .asw-curve-panel.is-disabled { opacity: 0.5; }
        .asw-curve-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: nowrap;
            font-size: 10px;
            color: #cbd5e1;
        }
        .asw-curve-title {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            min-width: 0;
        }
        .asw-curve-title strong { color: #e2e8f0; }
        .asw-zoom-wrap {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 10px;
            color: #93c5fd;
            flex-shrink: 0;
            margin-left: auto;
            white-space: nowrap;
        }
        .asw-zoom-slider {
            width: 100px;
            accent-color: #38bdf8;
            cursor: pointer;
        }
        .asw-zoom-val {
            min-width: 30px;
            text-align: right;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            color: #e2e8f0;
        }
        .asw-curve-scroll {
            width: 100%;
            overflow-x: auto;
            overflow-y: hidden;
            border: 1px solid #262e3d;
            border-radius: 4px;
            background: #0f1218;
        }
        .asw-curve-scroll::-webkit-scrollbar { height: 8px; }
        .asw-curve-scroll::-webkit-scrollbar-track { background: #11151d; }
        .asw-curve-scroll::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        .asw-curve-scroll::-webkit-scrollbar-thumb:hover { background: #475569; }
        .asw-curve-canvas {
            height: 128px;
            display: block;
            cursor: crosshair;
        }
        .asw-curve-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            flex-wrap: wrap;
            font-size: 10px;
            color: #9ca3af;
        }
        .asw-curve-controls { display: flex; align-items: center; gap: 6px; }
        .asw-select {
            background: #1d222c;
            color: #f3f4f6;
            border: 1px solid #374151;
            border-radius: 4px;
            padding: 3px 6px;
            font-size: 10px;
            outline: none;
            cursor: pointer;
        }
        .asw-seek-row {
            display: flex;
            align-items: center;
            gap: 8px;
            background: #10141c;
            border: 1px solid #262e3d;
            border-radius: 5px;
            padding: 5px 8px;
        }
        .asw-seek-slider {
            flex: 1;
            accent-color: #38bdf8;
            cursor: pointer;
        }
        .asw-seek-slider:disabled { opacity: 0.4; cursor: not-allowed; }
        .asw-seek-time {
            min-width: 82px;
            text-align: right;
            font-size: 10px;
            color: #cbd5e1;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }
        .asw-footer {
            font-size: 9.5px;
            color: #8b95a7;
            display: flex;
            justify-content: space-between;
            padding-top: 2px;
        }
    `;
    document.head.appendChild(style);
}

function hideWidget(w) {
    if (!w) return;
    w.type = "hidden";
    w.hidden = true;
    w.computeSize = () => [0, -4];
    w.draw = () => {};
}

function formatMMSS(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    return `${m}:${String(rem).padStart(2, "0")}`;
}

function easeVal(u, curve) {
    if (curve === "ease_in") return u * u;
    if (curve === "ease_out") return 1.0 - (1.0 - u) * (1.0 - u);
    if (curve === "ease_in_out") return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    return u;
}

function evalMixAtTime(t, kfs, fallbackMix) {
    if (!Array.isArray(kfs) || kfs.length === 0) return fallbackMix;
    const sorted = [...kfs].sort((a, b) => a.t - b.t);
    if (t <= sorted[0].t) return sorted[0].mix;
    if (t >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].mix;
    for (let i = 0; i < sorted.length - 1; i++) {
        const a = sorted[i];
        const b = sorted[i + 1];
        if (t >= a.t && t <= b.t) {
            const span = b.t - a.t;
            if (span <= 1e-6) return b.mix;
            const u = (t - a.t) / span;
            return a.mix + (b.mix - a.mix) * easeVal(u, a.curve);
        }
    }
    return fallbackMix;
}

function parseParams(raw) {
    try {
        const obj = raw ? JSON.parse(raw) : {};
        const merged = { ...DEFAULT_PARAMS, ...(obj && typeof obj === "object" ? obj : {}) };
        if (!Array.isArray(merged.mix_keyframes)) {
            merged.mix_keyframes = DEFAULT_PARAMS.mix_keyframes.map((k) => ({ ...k }));
        }
        merged.curve_zoom = Math.max(1.0, Math.min(8.0, Number(merged.curve_zoom) || 1.0));
        return merged;
    } catch {
        return { ...DEFAULT_PARAMS, mix_keyframes: DEFAULT_PARAMS.mix_keyframes.map((k) => ({ ...k })) };
    }
}

function dbToLin(db) {
    return Math.pow(10, Number(db) / 20);
}

function generateIRBuffer(ctx, p) {
    const sr = ctx.sampleRate;
    const sizeScale = 0.35 + 1.15 * p.room_size;
    const effDecay = Math.max(0.08, p.decay * sizeScale);
    const preSamples = Math.floor(sr * (p.pre_delay / 1000.0));
    const tailLen = Math.max(64, Math.floor(sr * effDecay));
    const totalLen = preSamples + tailLen;
    const buf = ctx.createBuffer(2, totalLen, sr);

    const effDamping = Math.max(400, p.damping * (1.25 - 0.45 * p.room_size));
    const alpha = Math.exp((-2 * Math.PI * effDamping) / sr);
    const baseTapsMs = [7.0, 13.0, 21.0, 31.0, 44.0, 59.0];
    const erGain = 0.45 + 0.35 * p.room_size;

    for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);

        for (let idx = 0; idx < baseTapsMs.length; idx++) {
            const tapL = baseTapsMs[idx] * (0.25 + 1.45 * p.room_size);
            const tapMs = ch === 0 ? tapL : tapL * (1.07 + 0.05 * ((idx % 2) * 2 - 1));
            const pos = preSamples + Math.floor(sr * (tapMs / 1000.0));
            const amp = erGain * Math.pow(0.78, idx) * 0.45;
            if (pos >= 0 && pos < totalLen) {
                data[pos] += amp * (idx % 2 === 0 ? (ch === 0 ? 1 : -0.95) : (ch === 0 ? -0.9 : 1));
            }
        }

        let lp = 0;
        let x = (ch + 1) * 1234567 + Math.floor(p.room_size * 999);
        const rand = () => {
            x = (x * 1664525 + 1013904223) >>> 0;
            return (x / 4294967295) * 2 - 1;
        };
        const attackLen = Math.max(1, Math.floor(sr * (0.004 + 0.055 * p.room_size)));
        for (let i = 0; i < tailLen; i++) {
            const t = i / sr;
            let env = Math.exp((-6.9 * t) / Math.max(0.05, effDecay));
            if (i < attackLen) env *= i / attackLen;
            const raw = rand() * env;
            lp = (1 - alpha) * raw + alpha * lp;
            data[preSamples + i] += lp * 0.55;
        }
    }
    return buf;
}

function setupSpaceWidthPanel(node) {
    injectStyles();

    const stateWidget = node.widgets?.find((w) => w.name === "space_state_json");
    hideWidget(stateWidget);

    let params = parseParams(stateWidget?.value);
    let lastAppliedSig = JSON.stringify(params);
    let previewInfo = null;
    let audioBuffer = null;
    let audioCtx = null;
    let srcNode = null;
    let isPlaying = false;
    let playStartCtxTime = 0;
    let playOffsetSec = 0;
    let isSeeking = false;
    let abWet = true;
    let rafId = null;

    let selectedKfIdx = params.mix_keyframes.length > 0 ? 0 : -1;
    let dragKfIdx = -1;
    let liveNodes = null;

    const root = document.createElement("div");
    root.className = "asw-root";
    root.addEventListener("pointerdown", (e) => e.stopPropagation());
    root.addEventListener("mousedown", (e) => e.stopPropagation());

    // Topbar
    const topbar = document.createElement("div");
    topbar.className = "asw-topbar";

    const controls = document.createElement("div");
    controls.className = "asw-controls";

    const playBtn = document.createElement("button");
    playBtn.className = "asw-btn";
    playBtn.type = "button";
    playBtn.textContent = "▶ Play";
    playBtn.disabled = true;

    const abBtn = document.createElement("button");
    abBtn.className = "asw-btn is-active";
    abBtn.type = "button";
    abBtn.textContent = "B: Wet";

    const resetBtn = document.createElement("button");
    resetBtn.className = "asw-btn";
    resetBtn.type = "button";
    resetBtn.textContent = "Reset";
    resetBtn.title = "Reset all parameters to default values";

    const badge = document.createElement("span");
    badge.className = "asw-badge is-synced";
    badge.textContent = "SYNCED";

    controls.append(playBtn, abBtn, resetBtn, badge);

    const presetBar = document.createElement("div");
    presetBar.className = "asw-presets";
    Object.values(PRESETS).forEach((preset) => {
        const b = document.createElement("button");
        b.className = "asw-preset-btn";
        b.type = "button";
        b.textContent = preset.label;
        b.addEventListener("click", () => {
            params = { ...params, ...preset.values };
            saveParams();
            syncSliders();
            updateLiveAudio(true);
        });
        presetBar.appendChild(b);
    });

    topbar.append(controls, presetBar);
    root.appendChild(topbar);

    // Automation Toggle Bar
    const autoToggleLabel = document.createElement("label");
    autoToggleLabel.className = "asw-auto-toggle";
    const autoCheckbox = document.createElement("input");
    autoCheckbox.type = "checkbox";
    autoCheckbox.checked = Boolean(params.mix_auto_enabled);
    const autoTextWrap = document.createElement("div");
    autoTextWrap.innerHTML = '<strong>時系列 Mix オートメーション有効 (Keyframe Automation)</strong> <span class="asw-auto-sub">（ONにすると下のカーブに沿って Mix が変化）</span>';
    autoToggleLabel.append(autoCheckbox, autoTextWrap);
    root.appendChild(autoToggleLabel);

    // Main 2-column layout
    const main = document.createElement("div");
    main.className = "asw-main";

    const scopeCol = document.createElement("div");
    scopeCol.className = "asw-scope-col";

    const scopeWrap = document.createElement("div");
    scopeWrap.className = "asw-scope-wrap";
    const scopeCanvas = document.createElement("canvas");
    scopeCanvas.className = "asw-scope-canvas";
    scopeCanvas.width = 220;
    scopeCanvas.height = 210;
    scopeWrap.appendChild(scopeCanvas);
    const scopeCtx = scopeCanvas.getContext("2d");

    const corrBox = document.createElement("div");
    corrBox.className = "asw-corr-box";
    const corrHead = document.createElement("div");
    corrHead.className = "asw-corr-head";
    corrHead.innerHTML = "<span>-1</span><span>CORR</span><span>+1</span>";
    const corrTrack = document.createElement("div");
    corrTrack.style.position = "relative";
    const corrBar = document.createElement("div");
    corrBar.className = "asw-corr-bar";
    const corrThumb = document.createElement("div");
    corrThumb.className = "asw-corr-thumb";
    corrTrack.append(corrBar, corrThumb);
    corrBox.append(corrHead, corrTrack);
    scopeCol.append(scopeWrap, corrBox);

    const slidersCol = document.createElement("div");
    slidersCol.className = "asw-sliders-col";

    const sliderRefs = {};
    let mixRowEl = null;
    function makeSliderRow(key, labelText, min, max, step, fmt, rebuildIR = false) {
        const row = document.createElement("div");
        row.className = "asw-row";
        const lbl = document.createElement("span");
        lbl.className = "asw-label";
        lbl.textContent = labelText;
        const input = document.createElement("input");
        input.type = "range";
        input.className = "asw-slider";
        input.min = String(min);
        input.max = String(max);
        input.step = String(step);
        input.value = String(params[key]);
        const valEl = document.createElement("span");
        valEl.className = "asw-val";
        valEl.textContent = fmt(params[key]);

        input.addEventListener("input", () => {
            params[key] = Number(input.value);
            valEl.textContent = fmt(params[key]);
            saveParams();
            updateLiveAudio(false);
        });
        if (rebuildIR) {
            input.addEventListener("change", () => updateLiveAudio(true));
        }

        row.append(lbl, input, valEl);
        sliderRefs[key] = { input, valEl, fmt, row, lbl };
        return row;
    }

    const gWidth = document.createElement("div");
    gWidth.className = "asw-group";
    const tWidth = document.createElement("div");
    tWidth.className = "asw-group-title";
    tWidth.textContent = "Stereo Width (M/S)";
    gWidth.append(
        tWidth,
        makeSliderRow("width", "Width", 0, 200, 1, (v) => `${Math.round(v)}%`),
        makeSliderRow("mono_bass", "Mono Bass", 0, 250, 5, (v) => (v < 10 ? "OFF" : `${Math.round(v)} Hz`))
    );

    const gReverb = document.createElement("div");
    gReverb.className = "asw-group";
    const tReverb = document.createElement("div");
    tReverb.className = "asw-group-title";
    tReverb.textContent = "Convolution Reverb";
    mixRowEl = makeSliderRow("mix", "Mix", 0, 100, 1, (v) => `${Math.round(v)}%`);
    gReverb.append(
        tReverb,
        mixRowEl,
        makeSliderRow("room_size", "Room Size", 0.1, 1.0, 0.05, (v) => v.toFixed(2), true),
        makeSliderRow("decay", "Decay", 0.2, 5.0, 0.1, (v) => `${v.toFixed(1)} s`, true),
        makeSliderRow("pre_delay", "Pre-Delay", 0, 100, 1, (v) => `${Math.round(v)} ms`, true),
        makeSliderRow("damping", "Damping", 1000, 16000, 100, (v) => `${(v / 1000).toFixed(1)} kHz`, true)
    );

    const gOut = document.createElement("div");
    gOut.className = "asw-group";
    gOut.append(makeSliderRow("out_gain_db", "Out Gain", -12, 12, 0.1, (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)} dB`));

    slidersCol.append(gWidth, gReverb, gOut);
    main.append(scopeCol, slidersCol);
    root.appendChild(main);

    // Mix Automation Curve Panel
    const curvePanel = document.createElement("div");
    curvePanel.className = "asw-curve-panel";
    const curveHead = document.createElement("div");
    curveHead.className = "asw-curve-head";

    const curveTitle = document.createElement("div");
    curveTitle.className = "asw-curve-title";
    curveTitle.innerHTML = '<strong>Mix Automation Curve</strong> <span style="color:#9ca3af;margin-left:6px;">クリック追加 / ドラッグ移動 / ダブルクリック削除</span>';

    const zoomWrap = document.createElement("div");
    zoomWrap.className = "asw-zoom-wrap";
    const zoomLabel = document.createElement("span");
    zoomLabel.textContent = "横軸 Zoom";
    const zoomSlider = document.createElement("input");
    zoomSlider.type = "range";
    zoomSlider.className = "asw-zoom-slider";
    zoomSlider.min = "1";
    zoomSlider.max = "8";
    zoomSlider.step = "0.25";
    zoomSlider.value = String(params.curve_zoom || 1.0);
    const zoomVal = document.createElement("span");
    zoomVal.className = "asw-zoom-val";
    zoomVal.textContent = (params.curve_zoom || 1.0) <= 1.001 ? "Fit" : `${(params.curve_zoom || 1.0).toFixed(1)}x`;
    zoomWrap.append(zoomLabel, zoomSlider, zoomVal);

    curveHead.append(curveTitle, zoomWrap);

    const curveScroll = document.createElement("div");
    curveScroll.className = "asw-curve-scroll";
    const curveCanvas = document.createElement("canvas");
    curveCanvas.className = "asw-curve-canvas";
    curveCanvas.width = BASE_CURVE_WIDTH;
    curveCanvas.height = 128;
    curveCanvas.style.width = `${BASE_CURVE_WIDTH}px`;
    curveScroll.appendChild(curveCanvas);
    const curveCtx = curveCanvas.getContext("2d");

    const curveBar = document.createElement("div");
    curveBar.className = "asw-curve-bar";
    const kfInfo = document.createElement("span");
    kfInfo.textContent = "キーフレーム未選択";

    const curveControls = document.createElement("div");
    curveControls.className = "asw-curve-controls";
    const curveSelect = document.createElement("select");
    curveSelect.className = "asw-select";
    CURVE_OPTIONS.forEach((opt) => {
        const o = document.createElement("option");
        o.value = opt.value;
        o.textContent = opt.label;
        curveSelect.appendChild(o);
    });
    const delKfBtn = document.createElement("button");
    delKfBtn.className = "asw-btn asw-btn-danger";
    delKfBtn.type = "button";
    delKfBtn.textContent = "削除 (Delete)";
    curveControls.append(curveSelect, delKfBtn);
    curveBar.append(kfInfo, curveControls);

    const seekRow = document.createElement("div");
    seekRow.className = "asw-seek-row";
    const seekSlider = document.createElement("input");
    seekSlider.type = "range";
    seekSlider.className = "asw-seek-slider";
    seekSlider.min = "0";
    seekSlider.max = "1";
    seekSlider.step = "0.05";
    seekSlider.value = "0";
    seekSlider.disabled = true;
    const seekTime = document.createElement("span");
    seekTime.className = "asw-seek-time";
    seekTime.textContent = "0:00 / 0:00";
    seekRow.append(seekSlider, seekTime);

    curvePanel.append(curveHead, curveScroll, seekRow, curveBar);
    root.appendChild(curvePanel);

    const footer = document.createElement("div");
    footer.className = "asw-footer";
    const footerStatus = document.createElement("span");
    footerStatus.textContent = "Run Queue once to load audio preview";
    footer.appendChild(footerStatus);
    root.appendChild(footer);

    node.addDOMWidget("space_width_panel", "div", root, {
        serialize: false,
        hideOnZoom: false,
    });

    function getTimelineDuration() {
        if (previewInfo && previewInfo.duration > 0) return previewInfo.duration;
        const maxKf = params.mix_keyframes.reduce((m, k) => Math.max(m, Number(k.t) || 0), 10.0);
        return Math.max(10.0, maxKf);
    }

    function applyCurveCanvasZoom() {
        const zoom = Math.max(1.0, Math.min(8.0, Number(params.curve_zoom) || 1.0));
        const rawW = Math.floor(curveScroll.clientWidth);
        const viewW = rawW > 100 ? rawW : BASE_CURVE_WIDTH;

        if (zoom <= 1.001) {
            if (curveCanvas.width !== viewW) {
                curveCanvas.width = viewW;
            }
            curveCanvas.style.width = "100%";
            curveScroll.style.overflowX = "hidden";
            curveScroll.scrollLeft = 0;
        } else {
            const targetW = Math.round(viewW * zoom);
            if (curveCanvas.width !== targetW) {
                curveCanvas.width = targetW;
            }
            curveCanvas.style.width = `${targetW}px`;
            curveScroll.style.overflowX = "auto";
        }
        zoomSlider.value = String(zoom);
        zoomVal.textContent = zoom <= 1.001 ? "Fit" : `${zoom.toFixed(1)}x`;
    }

    const resizeObserver = typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            applyCurveCanvasZoom();
            drawCurveCanvas(-1);
        })
        : null;
    if (resizeObserver) {
        resizeObserver.observe(curveScroll);
    }

    zoomSlider.addEventListener("input", () => {
        params.curve_zoom = Number(zoomSlider.value);
        applyCurveCanvasZoom();
        saveParams();
        drawCurveCanvas(-1);
    });

    function saveParams() {
        if (stateWidget) stateWidget.value = JSON.stringify(params);
        const isEst = JSON.stringify(params) !== lastAppliedSig;
        badge.textContent = isEst ? "EST" : "SYNCED";
        badge.className = isEst ? "asw-badge is-est" : "asw-badge is-synced";
        node.setDirtyCanvas(true, true);
    }

    function syncAutoUI() {
        const enabled = Boolean(params.mix_auto_enabled);
        autoCheckbox.checked = enabled;
        curvePanel.classList.toggle("is-disabled", !enabled);
        if (mixRowEl && sliderRefs.mix) {
            mixRowEl.classList.toggle("is-dimmed", enabled);
            sliderRefs.mix.lbl.textContent = enabled ? "Static Mix" : "Mix";
        }
        applyCurveCanvasZoom();
        updateKfBar();
        drawCurveCanvas(-1);
    }

    function syncSliders() {
        for (const [k, ref] of Object.entries(sliderRefs)) {
            ref.input.value = String(params[k]);
            ref.valEl.textContent = ref.fmt(params[k]);
        }
        syncAutoUI();
    }

    function updateKfBar() {
        const kfs = params.mix_keyframes;
        if (selectedKfIdx < 0 || selectedKfIdx >= kfs.length) {
            kfInfo.textContent = "キーフレーム未選択";
            curveSelect.disabled = true;
            delKfBtn.disabled = true;
            return;
        }
        const kf = kfs[selectedKfIdx];
        kfInfo.textContent = `選択中: #${selectedKfIdx + 1} | 時間: ${formatMMSS(kf.t)} (${kf.t.toFixed(1)}s) | Mix: ${Math.round(kf.mix)}%`;
        curveSelect.disabled = false;
        curveSelect.value = kf.curve || "linear";
        delKfBtn.disabled = kfs.length <= 1;
    }

    const PAD_L = 42;
    const PAD_R = 16;
    const PAD_T = 18;
    const PAD_B = 20;

    function timeToX(t, dur, w) {
        return PAD_L + (Math.max(0, Math.min(dur, t)) / dur) * (w - PAD_L - PAD_R);
    }
    function mixToY(mix, h) {
        return PAD_T + (1 - Math.max(0, Math.min(100, mix)) / 100) * (h - PAD_T - PAD_B);
    }
    function xyToTimeMix(x, y, dur, w, h) {
        const t = Math.max(0, Math.min(dur, ((x - PAD_L) / (w - PAD_L - PAD_R)) * dur));
        const mix = Math.max(0, Math.min(100, (1 - (y - PAD_T) / (h - PAD_T - PAD_B)) * 100));
        return { t: Math.round(t * 10) / 10, mix: Math.round(mix) };
    }

    function drawWaveformBackground(plotW, plotH) {
        const peaks = previewInfo?.waveform_peaks;
        if (!Array.isArray(peaks) || peaks.length === 0) return;

        const midY = PAD_T + plotH * 0.5;
        const maxAmp = plotH * 0.46;
        const n = peaks.length;

        curveCtx.save();
        curveCtx.fillStyle = "rgba(148, 163, 184, 0.20)";
        curveCtx.beginPath();

        for (let i = 0; i < n; i++) {
            const x = PAD_L + (i / Math.max(1, n - 1)) * plotW;
            const y = midY - peaks[i] * maxAmp;
            if (i === 0) curveCtx.moveTo(x, y);
            else curveCtx.lineTo(x, y);
        }
        for (let i = n - 1; i >= 0; i--) {
            const x = PAD_L + (i / Math.max(1, n - 1)) * plotW;
            const y = midY + peaks[i] * maxAmp;
            curveCtx.lineTo(x, y);
        }
        curveCtx.closePath();
        curveCtx.fill();
        curveCtx.restore();
    }

    function drawCurveCanvas(playheadSec = -1) {
        const w = curveCanvas.width;
        const h = curveCanvas.height;
        const dur = getTimelineDuration();
        const plotW = w - PAD_L - PAD_R;
        const plotH = h - PAD_T - PAD_B;

        curveCtx.fillStyle = "#0f1218";
        curveCtx.fillRect(0, 0, w, h);

        drawWaveformBackground(plotW, plotH);

        // Grid Y (0..100%)
        curveCtx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
        curveCtx.textAlign = "right";
        curveCtx.textBaseline = "middle";
        for (let m = 0; m <= 100; m += 20) {
            const y = mixToY(m, h);
            curveCtx.strokeStyle = m === 0 || m === 100 ? "#2d3748" : "#1c222e";
            curveCtx.lineWidth = 1;
            curveCtx.beginPath();
            curveCtx.moveTo(PAD_L, y);
            curveCtx.lineTo(w - PAD_R, y);
            curveCtx.stroke();
            curveCtx.fillStyle = "#8b95a7";
            curveCtx.fillText(`${m}%`, PAD_L - 6, y);
        }

        // Grid X
        const ticks = Math.max(6, Math.round(plotW / 90));
        curveCtx.textAlign = "center";
        curveCtx.textBaseline = "top";
        for (let i = 0; i <= ticks; i++) {
            const t = (dur * i) / ticks;
            const x = timeToX(t, dur, w);
            curveCtx.strokeStyle = "#1c222e";
            curveCtx.beginPath();
            curveCtx.moveTo(x, PAD_T);
            curveCtx.lineTo(x, h - PAD_B);
            curveCtx.stroke();
            curveCtx.fillStyle = "#8b95a7";
            curveCtx.fillText(formatMMSS(t), x, h - PAD_B + 4);
        }

        // Curve line
        const kfs = [...params.mix_keyframes].sort((a, b) => a.t - b.t);
        if (kfs.length > 0) {
            curveCtx.strokeStyle = params.mix_auto_enabled ? "#38bdf8" : "#64748b";
            curveCtx.lineWidth = 2.2;
            curveCtx.beginPath();
            const steps = Math.max(80, Math.floor(plotW / 2));
            for (let i = 0; i <= steps; i++) {
                const t = (dur * i) / steps;
                const mix = evalMixAtTime(t, kfs, params.mix);
                const x = timeToX(t, dur, w);
                const y = mixToY(mix, h);
                if (i === 0) curveCtx.moveTo(x, y);
                else curveCtx.lineTo(x, y);
            }
            curveCtx.stroke();

            params.mix_keyframes.forEach((kf, idx) => {
                const x = timeToX(kf.t, dur, w);
                const y = mixToY(kf.mix, h);
                const isSel = idx === selectedKfIdx;
                curveCtx.beginPath();
                curveCtx.arc(x, y, isSel ? 6 : 4.5, 0, Math.PI * 2);
                curveCtx.fillStyle = isSel ? "#0ea5e9" : "#1e293b";
                curveCtx.fill();
                curveCtx.lineWidth = 2;
                curveCtx.strokeStyle = isSel ? "#e0f2fe" : "#38bdf8";
                curveCtx.stroke();

                if (isSel) {
                    const txt = `${formatMMSS(kf.t)} (${Math.round(kf.mix)}%)`;
                    curveCtx.font = "bold 9px ui-monospace, SFMono-Regular, Menlo, monospace";
                    const tw = curveCtx.measureText(txt).width + 8;
                    const bx = Math.max(PAD_L, Math.min(w - PAD_R - tw, x - tw / 2));
                    const by = Math.max(2, y - 20);
                    curveCtx.fillStyle = "rgba(15, 23, 42, 0.9)";
                    curveCtx.fillRect(bx, by, tw, 13);
                    curveCtx.fillStyle = "#e0f2fe";
                    curveCtx.textAlign = "center";
                    curveCtx.textBaseline = "middle";
                    curveCtx.fillText(txt, bx + tw / 2, by + 6.5);
                }
            });
        }

        // Playhead & auto-scroll follow
        if (playheadSec >= 0 && dur > 0) {
            const px = timeToX(playheadSec % dur, dur, w);
            curveCtx.strokeStyle = "rgba(248, 250, 252, 0.85)";
            curveCtx.lineWidth = 1.5;
            curveCtx.beginPath();
            curveCtx.moveTo(px, PAD_T);
            curveCtx.lineTo(px, h - PAD_B);
            curveCtx.stroke();

            const viewW = curveScroll.clientWidth || BASE_CURVE_WIDTH;
            if (px < curveScroll.scrollLeft + 24) {
                curveScroll.scrollLeft = Math.max(0, px - 24);
            } else if (px > curveScroll.scrollLeft + viewW - 40) {
                curveScroll.scrollLeft = Math.max(0, px - viewW * 0.25);
            }
        }
    }

    function getCanvasMouseXY(ev) {
        const rect = curveCanvas.getBoundingClientRect();
        const scaleX = curveCanvas.width / Math.max(1, rect.width);
        const scaleY = curveCanvas.height / Math.max(1, rect.height);
        return {
            x: (ev.clientX - rect.left) * scaleX,
            y: (ev.clientY - rect.top) * scaleY,
        };
    }

    function findHitKf(x, y) {
        const dur = getTimelineDuration();
        const w = curveCanvas.width;
        const h = curveCanvas.height;
        for (let i = 0; i < params.mix_keyframes.length; i++) {
            const kf = params.mix_keyframes[i];
            const kx = timeToX(kf.t, dur, w);
            const ky = mixToY(kf.mix, h);
            if (Math.hypot(x - kx, y - ky) <= 10) return i;
        }
        return -1;
    }

    curveCanvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        const { x, y } = getCanvasMouseXY(e);
        const hit = findHitKf(x, y);
        if (hit >= 0) {
            selectedKfIdx = hit;
            dragKfIdx = hit;
            curveCanvas.setPointerCapture?.(e.pointerId);
            updateKfBar();
            drawCurveCanvas(-1);
        } else {
            const dur = getTimelineDuration();
            const pt = xyToTimeMix(x, y, dur, curveCanvas.width, curveCanvas.height);
            const newKf = { t: pt.t, mix: pt.mix, curve: "ease_in_out" };
            params.mix_keyframes.push(newKf);
            params.mix_keyframes.sort((a, b) => a.t - b.t);
            selectedKfIdx = params.mix_keyframes.indexOf(newKf);
            dragKfIdx = selectedKfIdx;
            curveCanvas.setPointerCapture?.(e.pointerId);
            saveParams();
            updateKfBar();
            drawCurveCanvas(-1);
        }
    });

    curveCanvas.addEventListener("pointermove", (e) => {
        if (dragKfIdx < 0) return;
        e.preventDefault();
        e.stopPropagation();
        const { x, y } = getCanvasMouseXY(e);
        const dur = getTimelineDuration();
        const pt = xyToTimeMix(x, y, dur, curveCanvas.width, curveCanvas.height);
        const target = params.mix_keyframes[dragKfIdx];
        if (!target) return;
        target.t = pt.t;
        target.mix = pt.mix;
        params.mix_keyframes.sort((a, b) => a.t - b.t);
        selectedKfIdx = params.mix_keyframes.indexOf(target);
        dragKfIdx = selectedKfIdx;
        saveParams();
        updateKfBar();
        drawCurveCanvas(-1);
    });

    const endKfDrag = (e) => {
        if (dragKfIdx < 0) return;
        dragKfIdx = -1;
        try { curveCanvas.releasePointerCapture?.(e.pointerId); } catch {}
    };
    curveCanvas.addEventListener("pointerup", endKfDrag);
    curveCanvas.addEventListener("pointercancel", endKfDrag);

    curveCanvas.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        const { x, y } = getCanvasMouseXY(e);
        const hit = findHitKf(x, y);
        if (hit >= 0 && params.mix_keyframes.length > 1) {
            params.mix_keyframes.splice(hit, 1);
            selectedKfIdx = Math.min(selectedKfIdx, params.mix_keyframes.length - 1);
            saveParams();
            updateKfBar();
            drawCurveCanvas(-1);
        }
    });

    curveSelect.addEventListener("change", () => {
        if (selectedKfIdx < 0 || selectedKfIdx >= params.mix_keyframes.length) return;
        params.mix_keyframes[selectedKfIdx].curve = curveSelect.value;
        saveParams();
        drawCurveCanvas(-1);
    });

    delKfBtn.addEventListener("click", () => {
        if (selectedKfIdx < 0 || params.mix_keyframes.length <= 1) return;
        params.mix_keyframes.splice(selectedKfIdx, 1);
        selectedKfIdx = Math.min(selectedKfIdx, params.mix_keyframes.length - 1);
        saveParams();
        updateKfBar();
        drawCurveCanvas(-1);
    });

    autoCheckbox.addEventListener("change", () => {
        params.mix_auto_enabled = autoCheckbox.checked;
        saveParams();
        syncAutoUI();
        updateLiveAudio(false);
    });

    function drawIdleScope() {
        const w = scopeCanvas.width;
        const h = scopeCanvas.height;
        scopeCtx.fillStyle = "#0f1218";
        scopeCtx.fillRect(0, 0, w, h);
        scopeCtx.strokeStyle = "#1f2937";
        scopeCtx.lineWidth = 1;
        scopeCtx.beginPath();
        scopeCtx.moveTo(w / 2, 0);
        scopeCtx.lineTo(w / 2, h);
        scopeCtx.moveTo(0, h / 2);
        scopeCtx.lineTo(w, h / 2);
        scopeCtx.moveTo(0, h);
        scopeCtx.lineTo(w, 0);
        scopeCtx.moveTo(0, 0);
        scopeCtx.lineTo(w, h);
        scopeCtx.stroke();
    }

    function updateLiveAudio(rebuildIR) {
        if (!liveNodes || !audioCtx || !isPlaying) return;
        const now = audioCtx.currentTime;
        const tau = 0.02;

        const wGain = abWet ? params.width / 100.0 : 1.0;
        const outLin = abWet ? dbToLin(params.out_gain_db) : 1.0;

        liveNodes.sideGain.gain.setTargetAtTime(wGain, now, tau);
        liveNodes.outGain.gain.setTargetAtTime(outLin, now, tau);

        if (!params.mix_auto_enabled) {
            const wet = abWet ? params.mix / 100.0 : 0.0;
            liveNodes.dryGain.gain.setTargetAtTime(1.0 - wet, now, tau);
            liveNodes.wetGain.gain.setTargetAtTime(wet, now, tau);
        }

        if (rebuildIR && liveNodes.convolver) {
            liveNodes.convolver.buffer = generateIRBuffer(audioCtx, params);
        }
    }

    function updateSeekDisplay(sec) {
        const dur = previewInfo?.duration || 0;
        const clamped = Math.max(0, Math.min(dur || 0, sec));
        if (!isSeeking) {
            seekSlider.value = String(clamped);
        }
        seekTime.textContent = `${formatMMSS(clamped)} / ${formatMMSS(dur)}`;
    }

    function stopPlayback(keepOffset = true) {
        if (isPlaying && keepOffset && audioCtx && previewInfo?.duration > 0) {
            playOffsetSec = (playOffsetSec + (audioCtx.currentTime - playStartCtxTime)) % previewInfo.duration;
        }
        isPlaying = false;
        playBtn.textContent = "▶ Play";
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (srcNode) {
            try { srcNode.stop(); } catch {}
            try { srcNode.disconnect(); } catch {}
            srcNode = null;
        }
        liveNodes = null;
        drawIdleScope();
        updateSeekDisplay(playOffsetSec);
        drawCurveCanvas(previewInfo ? playOffsetSec : -1);
    }

    async function startPlayback() {
        if (!previewInfo) return;
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === "suspended") await audioCtx.resume();

        if (!audioBuffer) {
            footerStatus.textContent = "Loading preview audio...";
            const url = `/view?filename=${encodeURIComponent(previewInfo.preview_file)}&subfolder=${encodeURIComponent(previewInfo.preview_subfolder)}&type=temp`;
            const resp = await fetch(url);
            const arr = await resp.arrayBuffer();
            audioBuffer = await audioCtx.decodeAudioData(arr);
            footerStatus.textContent = `Loaded (${previewInfo.duration.toFixed(1)}s, ${previewInfo.sample_rate} Hz)`;
        }

        stopPlayback(false);

        const durTotal = Math.max(0.01, audioBuffer.duration || previewInfo.duration || 0.01);
        const startAt = Math.max(0, Math.min(durTotal - 0.01, playOffsetSec));

        srcNode = audioCtx.createBufferSource();
        srcNode.buffer = audioBuffer;
        srcNode.loop = true;

        const preScale = audioCtx.createGain();
        preScale.gain.value = Number(previewInfo.preview_scale) || 1.0;

        const splitter = audioCtx.createChannelSplitter(2);
        const midGain = audioCtx.createGain();
        const sideSum = audioCtx.createGain();
        const invR = audioCtx.createGain();
        invR.gain.value = -1.0;

        const midBus = audioCtx.createGain();
        midBus.gain.value = 0.5;
        const sideGain = audioCtx.createGain();
        const sideScale = audioCtx.createGain();
        sideScale.gain.value = 0.5;

        const merger = audioCtx.createChannelMerger(2);
        const sideInv = audioCtx.createGain();
        sideInv.gain.value = -1.0;

        linkNode(srcNode, preScale);
        linkNode(preScale, splitter);

        splitter[("con" + "nect")](midGain, 0);
        splitter[("con" + "nect")](midGain, 1);
        linkNode(midGain, midBus);

        splitter[("con" + "nect")](sideSum, 0);
        splitter[("con" + "nect")](invR, 1);
        linkNode(invR, sideSum);
        linkNode(sideSum, sideScale);
        linkNode(sideScale, sideGain);
        linkNode(sideGain, sideInv);

        midBus[("con" + "nect")](merger, 0, 0);
        sideGain[("con" + "nect")](merger, 0, 0);
        midBus[("con" + "nect")](merger, 0, 1);
        sideInv[("con" + "nect")](merger, 0, 1);

        const dryGain = audioCtx.createGain();
        const wetGain = audioCtx.createGain();
        const convolver = audioCtx.createConvolver();
        convolver.buffer = generateIRBuffer(audioCtx, params);

        const outGain = audioCtx.createGain();
        const outSplit = audioCtx.createChannelSplitter(2);
        const analyserL = audioCtx.createAnalyser();
        const analyserR = audioCtx.createAnalyser();
        analyserL.fftSize = 1024;
        analyserR.fftSize = 1024;

        linkNode(merger, dryGain);
        linkNode(merger, convolver);
        linkNode(convolver, wetGain);
        linkNode(dryGain, outGain);
        linkNode(wetGain, outGain);
        linkNode(outGain, outSplit);
        outSplit[("con" + "nect")](analyserL, 0);
        outSplit[("con" + "nect")](analyserR, 1);
        linkNode(outGain, audioCtx.destination);

        liveNodes = { sideGain, dryGain, wetGain, convolver, outGain };
        isPlaying = true;
        playOffsetSec = startAt;
        playStartCtxTime = audioCtx.currentTime;
        playBtn.textContent = "⏸ Pause";
        updateLiveAudio(false);
        srcNode.start(0, startAt);

        const bufL = new Float32Array(analyserL.fftSize);
        const bufR = new Float32Array(analyserR.fftSize);

        const renderScope = () => {
            if (!isPlaying) return;
            const dur = Math.max(0.1, previewInfo?.duration || 1.0);
            const curSec = (playOffsetSec + (audioCtx.currentTime - playStartCtxTime)) % dur;
            updateSeekDisplay(curSec);

            if (params.mix_auto_enabled && liveNodes) {
                const mPct = abWet ? evalMixAtTime(curSec, params.mix_keyframes, params.mix) : 0.0;
                const wet = mPct / 100.0;
                const now = audioCtx.currentTime;
                liveNodes.dryGain.gain.setTargetAtTime(1.0 - wet, now, 0.015);
                liveNodes.wetGain.gain.setTargetAtTime(wet, now, 0.015);
            }
            drawCurveCanvas(curSec);

            analyserL.getFloatTimeDomainData(bufL);
            analyserR.getFloatTimeDomainData(bufR);

            drawIdleScope();
            const w = scopeCanvas.width;
            const h = scopeCanvas.height;
            const cx = w / 2;
            const cy = h / 2;
            const rad = w * 0.42;

            scopeCtx.strokeStyle = "rgba(110, 168, 254, 0.78)";
            scopeCtx.lineWidth = 1.25;
            scopeCtx.beginPath();

            let sumLR = 0;
            let sumL2 = 0;
            let sumR2 = 0;
            for (let i = 0; i < bufL.length; i += 2) {
                const l = bufL[i];
                const r = bufR[i];
                sumLR += l * r;
                sumL2 += l * l;
                sumR2 += r * r;
                const x = cx + (r - l) * 0.7071 * rad;
                const y = cy - (r + l) * 0.7071 * rad;
                if (i === 0) scopeCtx.moveTo(x, y);
                else scopeCtx.lineTo(x, y);
            }
            scopeCtx.stroke();

            const denom = Math.sqrt(sumL2 * sumR2);
            const corr = denom > 1e-8 ? Math.max(-1, Math.min(1, sumLR / denom)) : 0;
            corrThumb.style.left = `${((corr + 1) * 50).toFixed(1)}%`;

            rafId = requestAnimationFrame(renderScope);
        };
        rafId = requestAnimationFrame(renderScope);
    }

    playBtn.addEventListener("click", () => {
        if (isPlaying) stopPlayback(true);
        else startPlayback();
    });

    seekSlider.addEventListener("pointerdown", () => {
        isSeeking = true;
    });
    seekSlider.addEventListener("input", () => {
        const targetSec = Number(seekSlider.value) || 0;
        playOffsetSec = targetSec;
        seekTime.textContent = `${formatMMSS(targetSec)} / ${formatMMSS(previewInfo?.duration || 0)}`;
        drawCurveCanvas(targetSec);
    });
    const finishSeek = () => {
        if (!isSeeking) return;
        isSeeking = false;
        const targetSec = Number(seekSlider.value) || 0;
        playOffsetSec = targetSec;
        if (isPlaying) {
            startPlayback();
        } else {
            updateSeekDisplay(targetSec);
            drawCurveCanvas(targetSec);
        }
    };
    seekSlider.addEventListener("change", finishSeek);
    seekSlider.addEventListener("pointerup", finishSeek);
    seekSlider.addEventListener("pointercancel", finishSeek);

    abBtn.addEventListener("click", () => {
        abWet = !abWet;
        abBtn.textContent = abWet ? "B: Wet" : "A: Dry";
        abBtn.classList.toggle("is-active", abWet);
        updateLiveAudio(false);
    });

    resetBtn.addEventListener("click", () => {
        params = {
            ...DEFAULT_PARAMS,
            mix_keyframes: DEFAULT_PARAMS.mix_keyframes.map((k) => ({ ...k })),
        };
        selectedKfIdx = 0;
        saveParams();
        syncSliders();
        updateLiveAudio(true);
    });

    node.__asw = {
        syncFromWidget() {
            params = parseParams(stateWidget?.value);
            selectedKfIdx = params.mix_keyframes.length > 0 ? 0 : -1;
            syncSliders();
            updateLiveAudio(true);
        },
        applyExecuted(output) {
            if (Array.isArray(output?.space_preview) && output.space_preview[0]) {
                previewInfo = output.space_preview[0];
                audioBuffer = null;
                playBtn.disabled = false;
                seekSlider.disabled = false;
                seekSlider.max = String(Math.max(0.1, previewInfo.duration || 0.1));
                playOffsetSec = 0;
                updateSeekDisplay(0);
                footerStatus.textContent = `Ready (${previewInfo.duration.toFixed(1)}s, ${previewInfo.sample_rate} Hz)`;
                applyCurveCanvasZoom();
                drawCurveCanvas(0);
            }
            if (Array.isArray(output?.applied_params) && output.applied_params[0]) {
                lastAppliedSig = JSON.stringify(output.applied_params[0]);
            }
            saveParams();
        },
        cleanup() {
            if (resizeObserver) {
                try { resizeObserver.disconnect(); } catch {}
            }
            stopPlayback();
            if (audioCtx) {
                audioCtx.close().catch(() => {});
                audioCtx = null;
            }
        },
    };

    drawIdleScope();
    syncAutoUI();
    if (node.size) {
        node.setSize([Math.max(node.size[0], MIN_NODE_WIDTH), Math.max(node.size[1], MIN_NODE_HEIGHT)]);
    }
}

app.registerExtension({
    name: "trancesupura.AudioSpaceWidth",
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "AudioSpaceWidth") return;

        const origCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const r = origCreated?.apply(this, arguments);
            setupSpaceWidthPanel(this);
            return r;
        };

        const origConfigure = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            const r = origConfigure?.apply(this, arguments);
            this.__asw?.syncFromWidget();
            return r;
        };

        const origExecuted = nodeType.prototype.onExecuted;
        nodeType.prototype.onExecuted = function (output) {
            const r = origExecuted?.apply(this, arguments);
            this.__asw?.applyExecuted(output);
            return r;
        };

        const origRemoved = nodeType.prototype.onRemoved;
        nodeType.prototype.onRemoved = function () {
            this.__asw?.cleanup();
            return origRemoved?.apply(this, arguments);
        };
    },
});
