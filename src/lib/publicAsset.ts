/**
 * Resolves a file in `public/` against the deployed base path.
 *
 * The preview is hosted under a GitHub Pages subpath, so runtime asset URLs
 * must never assume site-root hosting.
 */
export const publicAsset = (path: string) =>
  `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;
