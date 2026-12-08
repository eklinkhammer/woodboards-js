import type { BoardDesign } from "./types.js";
import { computeBoardModel } from "./board-model.js";
import { renderAll } from "./render.js";
import { PRESETS } from "./presets.js";
import { buildControls, Signal } from "./ui.js";

const defaultPreset = PRESETS[0]!;
const designSignal = new Signal<BoardDesign>(structuredClone(defaultPreset.design));

function update() {
  const model = computeBoardModel(designSignal.value);
  renderAll(model);
}

buildControls(document.getElementById("controls")!, designSignal);
designSignal.subscribe(update);
update();
