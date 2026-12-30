/** Prefixes a file in /public so the site also works from a sub-folder. */
export const file = (path: string) => `${process.env.NEXT_PUBLIC_BASE ?? ""}${path}`;
