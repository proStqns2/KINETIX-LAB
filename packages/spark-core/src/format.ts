/** Petite forme partagée, sans importer le moteur d'interprétation ou les contrats Zod. */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n > 1 ? many : one}`;
