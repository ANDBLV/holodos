/**
 * Proper Russian pluralization helper:
 * pluralRu(1, ["продукт", "продукта", "продуктов"]) => "1 продукт"
 * pluralRu(4, ["продукт", "продукта", "продуктов"]) => "4 продукта"
 * pluralRu(5, ["продукт", "продукта", "продуктов"]) => "5 продуктов"
 */
export function pluralRu(
  n: number,
  forms: readonly [string, string, string]
): string {
  const abs = Math.abs(n) % 100;
  const mod10 = abs % 10;
  let word = forms[2];
  if (abs < 11 || abs > 19) {
    if (mod10 === 1) word = forms[0];
    else if (mod10 >= 2 && mod10 <= 4) word = forms[1];
  }
  return `${n} ${word}`;
}
