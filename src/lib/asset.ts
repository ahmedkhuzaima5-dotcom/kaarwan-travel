/** "/images/x.webp" works at the root of a domain and under a folder such as /demo/kaarwan/ */
export const asset = (path: string): string =>
  path.startsWith('/') ? `${import.meta.env.BASE_URL}${path.slice(1)}` : path;
