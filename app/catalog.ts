export const products = {
  adventurer: { name: "Adventurer", cents: 15000, regularCents: 30000, archive: "krewo-adventurer.zip" },
  skills: { name: "8 skills Blender + Unity", cents: 6000, regularCents: 12000, archive: "krewo-skills.zip" },
} as const;

export type Product = keyof typeof products;

export function isProduct(value: unknown): value is Product {
  return typeof value === "string" && Object.hasOwn(products, value);
}

export function price(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}
