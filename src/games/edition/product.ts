import type { RoundRecord } from "./raceHistory";
import type { courier } from "./couriers";

declare const __BUILD__: {
  product: "GTFM_Party" | "Chibinauts";
  sha: string;
  featureUrl?: string;
};

export const gameProduct = __BUILD__.product;
export const productRevision = __BUILD__.sha;
export const productFeatureUrl = __BUILD__.featureUrl;

export type PartyRoute = { name: string; seed: number; supplies: readonly string[] };

export type PartyOptions = {
  mountPage?: () => boolean;
  routes?: readonly PartyRoute[];
  crew?: {
    names: readonly string[];
    colors: readonly string[];
    portrait: (seat: number) => string;
    draw?: typeof courier;
  };
  saveCourse?: (hash: string) => string;
  onResult?: (record: RoundRecord) => void;
};
