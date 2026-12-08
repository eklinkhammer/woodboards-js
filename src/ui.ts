import type { BoardDesign, SliceTransform } from "./types.js";
import { SPECIES_CATALOG, speciesColor } from "./species.js";
import { PRESETS } from "./presets.js";

type Listener<T> = (value: T) => void;

export class Signal<T> {
  private listeners: Listener<T>[] = [];

  constructor(public value: T) {}

  set(newValue: T) {
    this.value = newValue;
    this.notify();
  }

  notify() {
    for (const fn of this.listeners) {
      fn(this.value);
    }
  }

  subscribe(fn: Listener<T>) {
    this.listeners.push(fn);
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string>,
  children?: (Node | string)[],
): HTMLElementTagNameMap[K] {
  const elem = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      elem.setAttribute(k, v);
    }
  }
  if (children) {
    for (const child of children) {
      elem.append(typeof child === "string" ? document.createTextNode(child) : child);
    }
  }
  return elem;
}

function controlGroup(labelText: string, ...controls: HTMLElement[]): HTMLDivElement {
  const div = el("div", { class: "control-group" });
  const label = el("label", {}, [labelText]);
  div.append(label, ...controls);
  return div;
}

export function buildControls(
  container: HTMLElement,
  signal: Signal<BoardDesign>,
) {
  container.innerHTML = "";

  const emit = () => signal.notify();

  // --- Preset picker ---
  const presetSelect = el("select") as HTMLSelectElement;
  for (const preset of PRESETS) {
    const opt = el("option", { value: preset.name }, [preset.name]);
    presetSelect.append(opt);
  }
  presetSelect.addEventListener("change", () => {
    const preset = PRESETS.find((p) => p.name === presetSelect.value);
    if (preset) {
      signal.set(structuredClone(preset.design));
      rebuildDynamicControls();
    }
  });
  container.append(controlGroup("Preset", presetSelect));

  // --- Edge angle ---
  const angleGroup = el("div", { class: "radio-group" });
  for (const angle of [90, 60, 45]) {
    const id = `edge-${angle}`;
    const radio = el("input", { type: "radio", name: "edge-angle", id, value: String(angle) }) as HTMLInputElement;
    if (angle === signal.value.stripEdgeAngle) radio.checked = true;
    radio.addEventListener("change", () => {
      signal.value.stripEdgeAngle = Number(radio.value);
      signal.value.crosscutAngle = Number(radio.value);
      emit();
    });
    const lbl = el("label", { for: id }, [radio, el("span", {}, [`${angle}\u00B0`])]);
    angleGroup.append(lbl);
  }
  container.append(controlGroup("Edge Angle", angleGroup));

  // --- Num slices ---
  const sliceSlider = el("input", {
    type: "range", min: "1", max: "20",
    value: String(signal.value.numSlices),
  }) as HTMLInputElement;
  const sliceLabel = el("span", {}, [signal.value.numSlices.toString()]);
  sliceSlider.addEventListener("input", () => {
    signal.value.numSlices = Number(sliceSlider.value);
    sliceLabel.textContent = sliceSlider.value;
    emit();
  });
  const sliceRow = el("div", { style: "display:flex;gap:0.5rem;align-items:center" });
  sliceRow.append(sliceSlider, sliceLabel);
  container.append(controlGroup("Slices", sliceRow));

  // --- Strip width ---
  const widthSlider = el("input", {
    type: "range", min: "10", max: "60",
    value: String(signal.value.stripWidths[0] ?? 30),
  }) as HTMLInputElement;
  const widthLabel = el("span", {}, [`${signal.value.stripWidths[0] ?? 30}px`]);
  widthSlider.addEventListener("input", () => {
    const w = Number(widthSlider.value);
    signal.value.stripWidths = [w];
    widthLabel.textContent = `${w}px`;
    emit();
  });
  const widthRow = el("div", { style: "display:flex;gap:0.5rem;align-items:center" });
  widthRow.append(widthSlider, widthLabel);
  container.append(controlGroup("Strip Width", widthRow));

  // --- Crosscut spacing ---
  const spacingSlider = el("input", {
    type: "range", min: "10", max: "60",
    value: String(signal.value.crosscutSpacings[0] ?? 30),
  }) as HTMLInputElement;
  const spacingLabel = el("span", {}, [`${signal.value.crosscutSpacings[0] ?? 30}px`]);
  spacingSlider.addEventListener("input", () => {
    const s = Number(spacingSlider.value);
    signal.value.crosscutSpacings = [s];
    spacingLabel.textContent = `${s}px`;
    emit();
  });
  const spacingRow = el("div", { style: "display:flex;gap:0.5rem;align-items:center" });
  spacingRow.append(spacingSlider, spacingLabel);
  container.append(controlGroup("Crosscut Spacing", spacingRow));

  // --- Dynamic controls (species swatches + transforms) ---
  const dynamicContainer = el("div", { style: "display:contents" });
  container.append(dynamicContainer);

  function rebuildDynamicControls() {
    dynamicContainer.innerHTML = "";
    buildSpeciesSwatches(dynamicContainer, signal, emit);
    buildTransformEditor(dynamicContainer, signal, emit);

    // Sync static controls with current signal value
    const d = signal.value;
    sliceSlider.value = String(d.numSlices);
    sliceLabel.textContent = String(d.numSlices);
    widthSlider.value = String(d.stripWidths[0] ?? 30);
    widthLabel.textContent = `${d.stripWidths[0] ?? 30}px`;
    spacingSlider.value = String(d.crosscutSpacings[0] ?? 30);
    spacingLabel.textContent = `${d.crosscutSpacings[0] ?? 30}px`;

    // Sync angle radio
    const radios = angleGroup.querySelectorAll("input[type=radio]") as NodeListOf<HTMLInputElement>;
    for (const r of radios) {
      r.checked = Number(r.value) === d.stripEdgeAngle;
    }
  }

  rebuildDynamicControls();
}

function buildSpeciesSwatches(
  container: HTMLElement,
  signal: Signal<BoardDesign>,
  emit: () => void,
) {
  const row = el("div", { class: "swatch-row" });
  const speciesIds = SPECIES_CATALOG.map((s) => s.id);

  function rebuild() {
    row.innerHTML = "";
    for (let i = 0; i < signal.value.stripSpeciesPattern.length; i++) {
      const idx = i; // capture
      const sid = signal.value.stripSpeciesPattern[idx] ?? "walnut";
      const swatch = el("div", { class: "swatch" });
      swatch.style.backgroundColor = speciesColor(sid);
      swatch.title = sid;
      swatch.addEventListener("click", () => {
        const currentIdx = speciesIds.indexOf(sid);
        const nextIdx = (currentIdx + 1) % speciesIds.length;
        signal.value.stripSpeciesPattern[idx] = speciesIds[nextIdx]!;
        rebuild();
        emit();
      });
      row.append(swatch);
    }

    // +/- buttons
    const addBtn = el("button", {}, ["+"]);
    addBtn.addEventListener("click", () => {
      const last = signal.value.stripSpeciesPattern.at(-1) ?? "walnut";
      signal.value.stripSpeciesPattern.push(last);
      rebuild();
      emit();
    });
    const removeBtn = el("button", {}, ["\u2212"]);
    removeBtn.addEventListener("click", () => {
      if (signal.value.stripSpeciesPattern.length > 1) {
        signal.value.stripSpeciesPattern.pop();
        rebuild();
        emit();
      }
    });
    row.append(addBtn, removeBtn);
  }

  rebuild();
  container.append(controlGroup("Strip Species", row));
}

function buildTransformEditor(
  container: HTMLElement,
  signal: Signal<BoardDesign>,
  emit: () => void,
) {
  const row = el("div", { class: "transform-row" });

  function rebuild() {
    row.innerHTML = "";
    for (let i = 0; i < signal.value.sliceTransformPattern.length; i++) {
      const idx = i;
      const t = signal.value.sliceTransformPattern[idx]!;
      const slot = el("div", { class: "transform-slot" });

      const select = el("select") as HTMLSelectElement;
      for (const kind of ["none", "flip", "offset", "rotate"] as const) {
        const opt = el("option", { value: kind }, [kind]);
        if (kind === t.kind) opt.selected = true;
        select.append(opt);
      }
      select.addEventListener("change", () => {
        const kind = select.value as SliceTransform["kind"];
        switch (kind) {
          case "none":
            signal.value.sliceTransformPattern[idx] = { kind: "none" };
            break;
          case "flip":
            signal.value.sliceTransformPattern[idx] = { kind: "flip" };
            break;
          case "offset":
            signal.value.sliceTransformPattern[idx] = { kind: "offset", amount: 0.5 };
            break;
          case "rotate":
            signal.value.sliceTransformPattern[idx] = { kind: "rotate", degrees: 120 };
            break;
        }
        rebuild();
        emit();
      });
      slot.append(select);

      // Parameter input for offset/rotate
      if (t.kind === "offset") {
        const input = el("input", {
          type: "number", value: String(t.amount), step: "0.25",
          style: "width:3.5rem",
        }) as HTMLInputElement;
        input.addEventListener("change", () => {
          (signal.value.sliceTransformPattern[idx] as { kind: "offset"; amount: number }).amount = Number(input.value);
          emit();
        });
        slot.append(input);
      } else if (t.kind === "rotate") {
        const input = el("input", {
          type: "number", value: String(t.degrees), step: "30",
          style: "width:3.5rem",
        }) as HTMLInputElement;
        input.addEventListener("change", () => {
          (signal.value.sliceTransformPattern[idx] as { kind: "rotate"; degrees: number }).degrees = Number(input.value);
          emit();
        });
        slot.append(input);
      }

      row.append(slot);
    }

    // +/- buttons
    const addBtn = el("button", {}, ["+"]);
    addBtn.addEventListener("click", () => {
      signal.value.sliceTransformPattern.push({ kind: "none" });
      rebuild();
      emit();
    });
    const removeBtn = el("button", {}, ["\u2212"]);
    removeBtn.addEventListener("click", () => {
      if (signal.value.sliceTransformPattern.length > 1) {
        signal.value.sliceTransformPattern.pop();
        rebuild();
        emit();
      }
    });
    row.append(addBtn, removeBtn);
  }

  rebuild();
  container.append(controlGroup("Transform Pattern", row));
}
