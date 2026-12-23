export const palettes = {
  navy_teal: {
    colors: ['#142b3b', '#94d7bc', '#dceee9'],
  },
  indigo_slate: {
    colors: ['#252137', '#b8a2ff', '#c5c9d8'],
  },
} as const

export type Palette = keyof typeof palettes

export function isPalette(value: string): value is Palette {
  return Object.hasOwn(palettes, value)
}
