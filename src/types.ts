export interface Point {
  x: number;
  y: number;
}

export interface WoodSpecies {
  id: string;
  name: string;
  color: string;
}

export type SliceTransform =
  | { kind: "none" }
  | { kind: "flip" }
  | { kind: "offset"; amount: number }
  | { kind: "shift"; degrees: number };

export interface BoardDesign {
  species: WoodSpecies[];
  stripSpeciesPattern: string[]; // species IDs, defines strip count
  stripWidths: number[]; // cycled if shorter than strip count
  stripEdgeAngle: number; // 90, 60, or 45 degrees
  crosscutAngle: number; // typically matches edge angle
  crosscutSpacings: number[]; // cycled
  numSlices: number;
  sliceTransformPattern: SliceTransform[]; // repeating block
}

export interface BoardCell {
  vertices: Point[];
  center: Point;
  width: number;
  height: number;
  color: string;
}

export interface CutLine {
  start: Point;
  end: Point;
}

export interface Slice {
  cells: BoardCell[];
  transform: SliceTransform;
  offsetX: number;
}

export interface BoardModel {
  individualStrips: BoardCell[];
  gluedStrips: BoardCell[];
  cutLines: CutLine[];
  slices: Slice[];
  arrangedSlices: Slice[];
  finalBoard: BoardCell[];
  individualBounds: { width: number; height: number };
  gluedBounds: { width: number; height: number };
  cutsBounds: { width: number; height: number };
  slicesBounds: { width: number; height: number };
  arrangedBounds: { width: number; height: number };
  finalBounds: { width: number; height: number };
}

export interface BoardPreset {
  name: string;
  design: BoardDesign;
}
