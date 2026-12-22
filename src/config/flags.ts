// Feature flags. Read at build/dev-server start, so restart `astro dev` after changing.
//
// IMMERSIVE_SCROLL
//   on  → the original homepage: hero that blurs out under the work section,
//         sticky case-study index that tracks the active project, and wheel
//         auto-scroll between projects.
//   off → simplified: plain smooth scrolling, a static (non-tracking) case-study
//         index, and only each project's title bar stays sticky.
//
// Override without editing this file: PUBLIC_IMMERSIVE_SCROLL=true npm run dev
const DEFAULT_IMMERSIVE_SCROLL = false;

const env = import.meta.env.PUBLIC_IMMERSIVE_SCROLL;

export const IMMERSIVE_SCROLL: boolean =
  env === undefined || env === '' ? DEFAULT_IMMERSIVE_SCROLL : env === 'true' || env === '1';
