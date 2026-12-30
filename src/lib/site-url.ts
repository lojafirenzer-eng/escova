// Endereço público oficial da loja Candy Brush.
export const SITE_URL = "https://candybrush.croca.site";

export function absUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return SITE_URL + (path.startsWith("/") ? path : `/${path}`);
}
