export type AtlasFrame = { file: string; width: number; height: number; alt: string };
export type AtlasCity = {
  id: string;
  name: string;
  country: string;
  x: number;
  y: number;
  description: string;
  frames: readonly [AtlasFrame, ...AtlasFrame[]];
};

export const atlasCities: readonly AtlasCity[] = [
  {
    id: 'paris', name: 'Paris', country: 'France', x: 846, y: 291,
    description: 'Three ELSEWHERE billboard studies in Paris, from Rue de Rivoli to the façade of Galeries Lafayette.',
    frames: [
      { file: 'paris-rivoli', width: 1536, height: 1024, alt: 'ELSEWHERE concept billboard above Rue de Rivoli' },
      { file: 'paris-lafayette', width: 1731, height: 909, alt: 'Oversized ELSEWHERE coat on the Galeries Lafayette façade' },
      { file: 'paris-facade', width: 1535, height: 1024, alt: 'Monochrome ELSEWHERE campaign wrapping a Paris façade' },
    ],
  },
  {
    id: 'milan', name: 'Milan', country: 'Italy', x: 879, y: 308,
    description: 'An ELSEWHERE billboard study in Milan featuring a monumental coat at the Museo del Novecento.',
    frames: [
      { file: 'milan-arengario', width: 1450, height: 1085, alt: 'Oversized ELSEWHERE coat at the Museo del Novecento' },
    ],
  },
];

export const atlasCityPath = (city: AtlasCity) => `/atlas/${city.id}`;
export const atlasFrameUrl = (frame: AtlasFrame, size = '') => `/assets/atlas/${frame.file}${size}.webp`;
