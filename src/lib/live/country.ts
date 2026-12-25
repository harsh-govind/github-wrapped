import { FLAG_LETTER_OFFSET } from "@/constants";

const names = new Intl.DisplayNames("en", { type: "region" });

export const countryName = (code: string) => names.of(code) ?? code;

export const countryFlag = (code: string) =>
  String.fromCodePoint(
    ...[...code].map((letter) => FLAG_LETTER_OFFSET + letter.charCodeAt(0)),
  );
