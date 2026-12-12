import type { TYPES } from "../constants/lureOptions";

type LureType = (typeof TYPES)[number];

export type Lure = {
  id: string;
  name: string;
  maker: string;
  type: LureType | "";
  weight: string;
  colorName: string;
  fish: string[];
  memo: string;
  favorite: boolean;
};
