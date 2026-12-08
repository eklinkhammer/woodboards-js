import type { BoardPreset } from "./types.js";
import { SPECIES_CATALOG } from "./species.js";

const [walnut, maple, cherry, purpleheart] = SPECIES_CATALOG;

export const PRESETS: BoardPreset[] = [
  {
    name: "Checkerboard",
    design: {
      species: [walnut!, maple!],
      stripSpeciesPattern: [
        "walnut", "maple", "walnut", "maple",
        "walnut", "maple", "walnut", "maple",
      ],
      stripWidths: [30],
      stripEdgeAngle: 90,
      crosscutAngle: 90,
      crosscutSpacings: [30],
      numSlices: 8,
      sliceTransformPattern: [{ kind: "none" }, { kind: "flip" }],
    },
  },
  {
    name: "Brick",
    design: {
      species: [walnut!, maple!],
      stripSpeciesPattern: [
        "walnut", "maple", "walnut", "maple", "walnut",
        "maple", "walnut", "maple", "walnut",
      ],
      stripWidths: [30],
      stripEdgeAngle: 90,
      crosscutAngle: 90,
      crosscutSpacings: [30],
      numSlices: 8,
      sliceTransformPattern: [
        { kind: "none" },
        { kind: "offset", amount: 0.5 },
      ],
    },
  },
  {
    name: "Chevron",
    design: {
      species: [walnut!, maple!, cherry!],
      stripSpeciesPattern: [
        "walnut", "maple", "cherry", "maple",
        "walnut", "maple", "cherry", "maple",
      ],
      stripWidths: [30],
      stripEdgeAngle: 45,
      crosscutAngle: 45,
      crosscutSpacings: [30],
      numSlices: 8,
      sliceTransformPattern: [{ kind: "none" }, { kind: "flip" }],
    },
  },
  {
    name: "Tumbling Blocks",
    design: {
      species: [walnut!, maple!, cherry!],
      stripSpeciesPattern: [
        "walnut", "maple", "cherry",
        "walnut", "maple", "cherry",
        "walnut", "maple", "cherry",
      ],
      stripWidths: [30],
      stripEdgeAngle: 60,
      crosscutAngle: 60,
      crosscutSpacings: [30],
      numSlices: 9,
      sliceTransformPattern: [
        { kind: "none" },
        { kind: "rotate", degrees: 120 },
        { kind: "rotate", degrees: 240 },
      ],
    },
  },
  {
    name: "Graduated",
    design: {
      species: [walnut!, maple!, cherry!],
      stripSpeciesPattern: [
        "walnut", "maple", "cherry", "walnut",
        "maple", "cherry", "walnut", "maple",
      ],
      stripWidths: [15, 20, 25, 30, 35, 30, 25, 20],
      stripEdgeAngle: 90,
      crosscutAngle: 90,
      crosscutSpacings: [30],
      numSlices: 8,
      sliceTransformPattern: [{ kind: "none" }, { kind: "flip" }],
    },
  },
  {
    name: "Optical Illusion",
    design: {
      species: [walnut!, maple!, cherry!, purpleheart!],
      stripSpeciesPattern: [
        "walnut", "walnut", "maple", "maple",
        "cherry", "cherry", "purpleheart", "purpleheart",
        "walnut", "walnut", "maple", "maple",
      ],
      stripWidths: [25],
      stripEdgeAngle: 45,
      crosscutAngle: 45,
      crosscutSpacings: [25],
      numSlices: 12,
      sliceTransformPattern: [
        { kind: "none" },
        { kind: "flip" },
        { kind: "offset", amount: 1 },
        { kind: "flip" },
      ],
    },
  },
];
