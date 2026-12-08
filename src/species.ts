import type { WoodSpecies } from "./types.js";

export const SPECIES_CATALOG: WoodSpecies[] = [
  { id: "walnut", name: "Walnut", color: "#3b2314" },
  { id: "maple", name: "Maple", color: "#e8d0a9" },
  { id: "cherry", name: "Cherry", color: "#8b4513" },
  { id: "purpleheart", name: "Purpleheart", color: "#6b3074" },
  { id: "padauk", name: "Padauk", color: "#a33a1c" },
];

export function speciesById(id: string): WoodSpecies | undefined {
  return SPECIES_CATALOG.find((s) => s.id === id);
}

export function speciesColor(id: string): string {
  return speciesById(id)?.color ?? "#888888";
}
