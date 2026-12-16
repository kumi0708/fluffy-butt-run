import { active } from "./animals";

// Game collectibles. Each icon is rasterized once at startup, then shared by the road and UI.
export const snacks = {
  ハムスター: "ひまわりの種",
  しろうさぎ: "にんじん",
  三毛ねこ: "さかな",
  たぬき: "柿",
  モルモット: "パプリカ",
  チンチラ: "牧草",
  リス: "どんぐり",
  コーギー: "骨クッキー",
  コツメカワウソ: "カニ",
  パンダ: "笹",
  キツネ: "いなりずし",
  こぶた: "りんご",
  ひつじ: "クローバー",
  レッサーパンダ: "ぶどう",
  こじか: "もみじ",
} as const;
export type Snack = (typeof snacks)[keyof typeof snacks];
export function favorite() {
  return snacks[active.name as keyof typeof snacks];
}
