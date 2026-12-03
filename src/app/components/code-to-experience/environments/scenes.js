import { PHOTO_SIZE, PHOTO_SCREEN_QUAD, CAMERA_FOV } from '../journeyPath';

// Browser-ready exports only. The director owns progress; these descriptors own presentation.
export const STUDIO_ENVIRONMENT = {
  id: 'studio', representation: 'photograph', poster: '/code-to-experience/workstation.webp',
  variants: { desktop: { src: '/code-to-experience/workstation.webp', ...PHOTO_SIZE }, mobile: { src: '/code-to-experience/workstation.webp', ...PHOTO_SIZE } },
  anchors: { screen: PHOTO_SCREEN_QUAD }, camera: { fov: CAMERA_FOV, fit: 'cover' },
  ambient: { representation: 'screen-overlay', replaceable: true },
  accessibility: { description: 'Original developer workspace photograph', fallback: 'poster' },
  quality: { balanced: { dpr: 1, decodedFrames: 6 }, cinematic: { dpr: 1.5, decodedFrames: 10 } },
  lifecycle: { loading: 'eager-poster', suspend: 'hidden-or-offscreen', dispose: 'on-replacement' },
};

// B2 living studio: the original photograph as a 16 s seamless loop (30 fps, no baked camera move). Frame 0 equals
// the poster, and the poster's screen is the live editor's rest state, so the scroll hand-off can fade the loop
// into the poster from any phase without a jump. The original photograph stays at /code-to-experience/workstation.webp.
const STUDIO = '/code-to-experience/studio';
export const LIVING_STUDIO = {
  id: 'living-studio', representation: 'video', loop: 16, fps: 30,
  poster: { desktop: `${STUDIO}/living-studio-poster-1086x1448.webp`, mobile: `${STUDIO}/living-studio-poster-720x960.webp` },
  video: {
    desktop: { webm: `${STUDIO}/living-studio-1086x1448.webm`, mp4: `${STUDIO}/living-studio-1086x1448.mp4` },
    mobile: { webm: `${STUDIO}/living-studio-720x960.webm`, mp4: `${STUDIO}/living-studio-720x960.mp4` },
  },
  // Screen-only fallback, mapped onto the display with the editor's own 820 × 528.925 base (object-fit: fill).
  screenLayer: { webm: `${STUDIO}/screen-layer-1640x1058.webm`, mp4: `${STUDIO}/screen-layer-1640x1058.mp4` },
  // Scroll progress over which the playing loop gives way to its poster (before the editor fades in at 0.06).
  handoff: [0.004, 0.05],
  original: '/code-to-experience/workstation.webp',
};

export const FILM_ENVIRONMENTS = ['pipeline','runtime','library'].map(id=>({
  id, representation:'sequence', variants: {
    desktop:{manifest:`/cinematic/${id}/desktop/manifest.json`},
    mobile:{manifest:`/cinematic/${id}/mobile/manifest.json`},
  },
  lifecycle:{loading:'director-dwell',suspend:'hidden-or-offscreen',dispose:'SequencePlayer.dispose'},
  accessibility:{fallback:'existing-demand-rendered-world-or-readable-page'},
}));

export const ENVIRONMENT_FORMATS = ['photograph','layers','video','overlay','model','hybrid'];
export const ASSET_LIMITS = { image: 8*1024*1024, video: 24*1024*1024, model: 16*1024*1024 };

export function validateLocalAsset(file, kind) {
  const extensions={image:/\.(avif|webp|png|jpe?g)$/i,video:/\.(webm|mp4)$/i,model:/\.(glb|gltf)$/i};
  if (!extensions[kind]?.test(file.name)) throw new Error(`Choose a browser-ready ${kind} export.`);
  if (file.size>ASSET_LIMITS[kind]) throw new Error(`${kind} exceeds the laboratory's ${ASSET_LIMITS[kind]/1024/1024} MB input budget.`);
}

export function assertEmbeddedGltf(json) {
  for(const item of [...(json.buffers||[]),...(json.images||[])]) {
    if(item.uri && !/^data:(application\/octet-stream|application\/gltf-buffer|image\/(png|jpeg|webp|avif));base64,/i.test(item.uri)) {
      throw new Error('Use a self-contained GLB or embedded glTF. External resource URLs are not loaded.');
    }
  }
}

// Chapter scenes 01–09: Scene = BaseComposition(scroll) + LocalAnimation(scroll, elapsed time).
// base     what the director positions from scroll (photograph/loop, live editor, rendered film)
// motion   time layers the ambient scheduler adds on top; weights blend across chapter boundaries
//   drift      slow camera breathing of the studio plate (photo, loop and editor together; no parallax)
//   twinkle    per-cell activity on the film's own light sources (LEDs, record rows, light strips)
//   flow       light travelling along the film's emitters towards the followed artifact (its exported track)
//   scan       a slow refresh band across lit panels and signage
//   daylight   moving window light for the library
// interface  live DOM that belongs to the scene (editor activity, pipeline steps, catalogue)
// fallback   what remains when motion is paused, reduced or saving data: the same frame, unanimated
// Emitter layers are derived from the frame actually on screen, so they stay attached at any scroll position.
export const CHAPTER_SCENES = [
  { id: 'studio', base: 'living-studio', motion: { drift: 1 }, interface: 'living-studio', fallback: 'poster' },
  { id: 'source', base: 'editor → pipeline film', motion: { twinkle: .3, flow: .7, scan: .5 }, interface: 'editor-activity', fallback: 'editor' },
  { id: 'build', base: 'pipeline film (CI hall)', motion: { twinkle: .45, flow: .6, scan: .7 }, interface: 'pipeline-steps', fallback: 'frame' },
  { id: 'deploy', base: 'pipeline film (data hall)', motion: { twinkle: 1, flow: .45, scan: .2 }, interface: 'activity', fallback: 'frame' },
  { id: 'request', base: 'runtime film (edge)', motion: { twinkle: .35, flow: 1, scan: .3 }, interface: 'activity', fallback: 'frame' },
  { id: 'backend', base: 'runtime film (middleware → service)', motion: { twinkle: .35, flow: 1, scan: .45 }, interface: 'request-flow', fallback: 'frame' },
  { id: 'database', base: 'runtime film (SQL Server vault)', motion: { twinkle: 1, flow: .55, scan: .2 }, interface: 'activity', fallback: 'frame' },
  { id: 'output', base: 'runtime film (JSON response)', motion: { twinkle: .4, flow: .5, scan: .8 }, interface: 'catalogue', fallback: 'frame' },
  { id: 'experience', base: 'library film', motion: { twinkle: .12, daylight: 1 }, interface: 'activity', fallback: 'frame' },
];
export const MOTION_LAYERS = ['drift', 'twinkle', 'flow', 'scan', 'daylight'];
