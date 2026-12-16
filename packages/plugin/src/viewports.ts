/** Device CSS viewport widths — named constants, not shell layout. */
export const VIEWPORTS = {
  phoneSE: 375,
  phoneStandard: 390,
  phonePlus: 414,
  tablet: 640,
  laptop: 1024,
  desktop: 1280,
  wide: 1440,
} as const;

export const VIEWPORT_LIST = Object.values(VIEWPORTS);
