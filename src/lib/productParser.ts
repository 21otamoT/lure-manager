import { getColorCandidates, MAKERS } from "../constants/lureOptions";

interface FishingProduct {
  name: string;
  maker: string;
  weight: string;
  colorName: string;
}

export function parseProduct(text: string): FishingProduct {
  const normalizedText = text.toUpperCase();
  const maker = MAKERS.find((maker) => normalizedText.includes(maker)) || "";
  const color =
    getColorCandidates(maker).find((color) => text.includes(color)) || "";
  const weightMatch = text.match(/(\d+(\.\d+)?)\s*g/i);
  const weight = weightMatch ? weightMatch[1] : "";

  return {
    name: text,
    maker,
    weight,
    colorName: color,
  };
}
