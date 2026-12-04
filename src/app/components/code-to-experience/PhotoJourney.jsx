"use client";

import dynamic from "next/dynamic";
import { ProjectGrid, Experience, ProfileFacts, ContactActions, Roadmap } from "./ProfessionalContent";
import AmbientStudio, { AmbientActivity } from "./AmbientStudio";
import { LIVING_STUDIO } from "./environments/scenes";
import { createLivingStudio } from "./livingStudio";
import { probeQuality } from "./quality";
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createAmbientScene } from "./ambientScene";
import { createSceneAnchors } from "./sceneAnchors";
import { createFilmScheduler } from "./filmScheduler";
import { chooseFilmVariant } from "./filmTier";
import { PREFERENCES_KEY, parsePreferences, preferenceStorage, writePreferences } from "./preferences";
import { CHAPTERS, FOLIO_API, FOLIO_CATEGORIES, searchCatalogue } from "./data";
import { TIMELINE, clamp, measureOpening, seekScenes, smooth } from "./opening";
import { SEQUENCES, SequencePlayer, layeredOpacities, sequenceActive, sequenceOpacity } from "./pipeline";
import "./journey.css";
import "./editorial.css";
import "./living.css";
import "./v5.css";

const World = dynamic(() => import("./World"), { ssr: false });

// Illustrative C# — kept short so it stays readable at every size.
const CODE = [
  [["p", "["], ["t", "ApiController"], ["p", "]"]],
  [["p", "["], ["t", "Route"], ["p", "("], ["s", "\"api/catalogue\""], ["p", ")]"]],
  [["k", "public class "], ["t", "BooksController"], ["p", "("], ["t", "IBookService"], ["n", " service"], ["p", ")"]],
  [["p", "    : "], ["t", "ControllerBase"]],
  [["p", "{"]],
  [["n", "    "], ["p", "["], ["t", "HttpGet"], ["p", "]"]],
  [["k", "    public async "], ["t", "Task"], ["p", "<"], ["t", "IActionResult"], ["p", "> "], ["m", "Search"], ["p", "("]],
  [["n", "        "], ["p", "["], ["t", "FromQuery"], ["p", "] "], ["k", "string"], ["n", " query"], ["p", ")"]],
  [["p", "    {"]],
  [["k", "        var"], ["n", " books = "], ["k", "await "], ["token", "service.SearchAsync(query)"], ["p", ";"]],
  [["k", "        return "], ["m", "Ok"], ["p", "("], ["n", "books"], ["p", ");"]],
  [["p", "    }"]],
  [["p", "}"]],
];
const TOKEN_TEXT = "service.SearchAsync(query)";

function CodeEditor({ decorative = false }) {
  return <div className="cte-editor" aria-hidden={decorative || undefined} aria-label={decorative ? undefined : "Illustrative ASP.NET Core controller code"} role={decorative ? undefined : "figure"}>
    <div className="cte-window-header">
      <span className="cte-window-dots" aria-hidden="true"><i/><i/><i/></span>
      <span className="cte-editor-path">Folio.Api — BooksController.cs</span>
      <span className="cte-editor-lang">C# · illustration</span>
    </div>
    <div className="cte-ide">
      <div className="cte-ide-explorer" aria-hidden="true">
        <span className="cte-ide-heading">EXPLORER</span>
        <span>▾ Folio.Api</span>
        <span className="cte-ide-indent">▾ Controllers</span>
        <span className="cte-ide-indent2 cte-ide-active">BooksController.cs</span>
        <span className="cte-ide-indent">▾ Services</span>
        <span className="cte-ide-indent2">IBookService.cs</span>
        <span className="cte-ide-indent2">BookService.cs</span>
        <span className="cte-ide-indent">▸ Data</span>
        <span className="cte-ide-indent">Program.cs</span>
      </div>
      <div className="cte-ide-main">
        <div className="cte-ide-tabs" aria-hidden="true"><span className="cte-ide-tab-active">BooksController.cs</span><span>BookService.cs</span></div>
        <div className="cte-editor-body">
          <div className="cte-gutter" aria-hidden="true">{CODE.map((_, i) => <span key={i}>{String(i + 1).padStart(2, "0")}</span>)}</div>
          <pre><code>{CODE.map((line, i) => <span className="cte-line" key={i}>{line.map(([kind, text], j) => kind === "token"
            ? <span key={j} className="cte-token">{text}</span>
            : <span key={j} className={`cte-c-${kind}`}>{text}</span>)}{"\n"}</span>)}</code></pre>
          {decorative && <><span className="cte-current-line" aria-hidden="true" /><span className="cte-hint" aria-hidden="true"><b>SearchAsync</b>(string query) · IBookService</span></>}
        </div>
      </div>
    </div>
    <div className="cte-editor-footer"><span><i className="cte-online"/> main · Editor connected</span><span>Conceptual code · not live source</span></div>
  </div>;
}

// The same commands the living studio's terminal runs before the change is committed.
const PIPELINE = [["Commit", "feature branch → main"], ["Restore", "dotnet restore"], ["Build", "dotnet build -c Release"], ["Test", "dotnet test"], ["Publish", "dotnet publish → artifact"]];

// Illustrative only: while the build chapter is on screen the steps run in order (no timings, counts or results).
function Pipeline({ active }) {
  return <div className="cte-pipeline" aria-label="Conceptual development pipeline">
    {PIPELINE.map(([step, command], i) => <div key={step} className="cte-pipeline-phase" style={{ "--step": i }}>
      <span className="cte-pipeline-index">0{i + 1}</span>
      <strong>{step}</strong>
      <small>{command}</small>
      <span className="cte-pipeline-indicator" aria-hidden="true"><span className="cte-step-done">{active ? "✓" : "·"}</span><i className="cte-step-run" /></span>
    </div>)}
  </div>;
}

// Word-masked headline: each word rises from its own mask. The text is ordinary text with or without JavaScript.
function Words({ text, from = 0 }) {
  return text.split(" ").map((word, i) => <Fragment key={i}>{i > 0 && " "}<span className="cte-word"><span style={{ "--w": from + i }}>{word}</span></span></Fragment>);
}

function NetworkDiagram() {
  return <div className="cte-network" aria-label="Conceptual ASP.NET Core request flow">
    {[
      ["HTTP", "GET /api/catalogue?search="],
      ["Middleware", "ASP.NET Core pipeline"],
      ["Routing", "catalogue endpoint"],
      ["Controller", "validates the query"],
      ["Service", "catalogue rules"],
      ["EF Core", "parameterised SQL"],
      ["SQL Server", "synthetic records"],
    ].map(([title, sub], i) => <div className="cte-network-node" key={title}>
      <span>{String(i + 1).padStart(2, "0")}</span>
      <strong>{title}</strong>
      <small>{sub}</small>
    </div>)}
  </div>;
}

function Catalogue() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [view, setView] = useState("ui");
  const fieldRef = useRef(null);
  // Text typed before hydration (slow devices) is kept: React adopts whatever is already in the field.
  useEffect(() => {
    const frame = requestAnimationFrame(() => { if (fieldRef.current?.value) setQuery(fieldRef.current.value); });
    return () => cancelAnimationFrame(frame);
  }, []);
  const result = useMemo(() => searchCatalogue({ search: query, category }), [query, category]);
  const request = `GET ${FOLIO_API.search}?${new URLSearchParams({ ...(query.trim() ? { search: query.trim() } : {}), ...(category ? { category } : {}), page: "1", pageSize: "12" })}`;
  return <div className="cte-catalogue" data-testid="cte-catalogue">
    <div className="cte-catalogue-header"><span className="cte-catalogue-mark">F<span>·</span></span><span>Folio / Public catalogue</span><span className="cte-demo-flag">SAMPLE DATA</span></div>
    <div className="cte-assembly" aria-hidden="true">
      <pre className="cte-assembly-json">{`{
  "items": [
    { "id": 7,
      "title": "Building Reliable Web Services",
      "author": "Rhea Calder",
      "category": "Technology" }
  ],
  "total": 1, "page": 1, "pageSize": 12
}`}</pre>
    </div>
    <div className="cte-catalogue-ui">
      <label htmlFor="cte-book-query">Try a catalogue search</label>
      <div className="cte-search-row">
        <input id="cte-book-query" ref={fieldRef} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search titles or authors" />
        <span aria-hidden="true">⌕</span>
      </div>
      <div className="cte-chips" role="group" aria-label="Filter by category">
        {["", ...FOLIO_CATEGORIES].map(name => <button type="button" key={name || "all"} aria-pressed={category === name} onClick={() => setCategory(name)}>{name || "All"}</button>)}
      </div>
      <div className="cte-view-toggle" role="group" aria-label="Show the interface or the JSON response">
        <button type="button" aria-pressed={view === "ui"} onClick={() => setView("ui")}>Interface</button>
        <button type="button" aria-pressed={view === "json"} onClick={() => setView("json")}>JSON response</button>
      </div>
      <p className="cte-request-line"><code>{request}</code></p>
      {view === "json"
        ? <pre className="cte-json" data-testid="cte-json" tabIndex={0} aria-label="JSON response">{JSON.stringify(result, null, 2)}</pre>
        : <div className="cte-results" aria-live="polite" tabIndex={0} aria-label="Search results">
          <p className="cte-result-count">{result.total} {result.total === 1 ? "book" : "books"}</p>
          {result.items.length ? result.items.map(book => <div className="cte-book" key={book.id}>
            <div className="cte-book-cover" aria-hidden="true" data-category={book.category}><span>{book.title.slice(0, 1)}</span></div>
            <div><strong>{book.title}</strong><small>{book.author}</small></div>
            <span className="cte-book-category">{book.category}</span>
            <span className="cte-book-status">Available</span>
          </div>) : <p className="cte-no-results">No matching sample titles. Try “reliable” or “Tessa”.</p>}
        </div>}
    </div>
    <div className="cte-catalogue-bottom"><span>Runs in your browser on the demo&apos;s synthetic records, with the same parameters and JSON shape as its API. Not connected to the live database.</span><a href="https://prathmesh-library.runasp.net/" target="_blank" rel="noopener noreferrer">Explore live Folio ↗</a></div>
  </div>;
}

// Remembered preferences as an external store (another tab changing them updates this one too).
const subscribePreferences = onChange => { window.addEventListener("storage", onChange); return () => window.removeEventListener("storage", onChange); };
const readStoredPreferences = () => { try { return preferenceStorage()?.getItem(PREFERENCES_KEY) ?? null; } catch { return null; } };

// Chapter content is static: memoised so a chapter change (rail highlight, announcer) never re-renders
// the whole page. Measured: those re-renders caused 0.2–0.6 s long tasks at chapter boundaries.
const ChapterSections = memo(function ChapterSections({ heroCopyRef, sourceCopyRef }) {
  return <>
    {CHAPTERS.map((chapter, i) => <section key={chapter.id} id={chapter.id} data-cte-step className={`cte-section cte-section-${chapter.id}`} aria-labelledby={`cte-heading-${chapter.id}`}>
      <div className="cte-section-grid">
        <div className="cte-copy" ref={i === 0 ? heroCopyRef : i === 1 ? sourceCopyRef : undefined}>
          <div className="cte-kicker"><span>{chapter.index}</span><i/> {chapter.kicker}</div>
          {i === 0
            ? <h1 id={`cte-heading-${chapter.id}`}><Words text={chapter.heading} /> <em><Words text={chapter.emphasis} from={chapter.heading.split(" ").length} /></em></h1>
            : <h2 id={`cte-heading-${chapter.id}`}><Words text={chapter.heading} /> <em><Words text={chapter.emphasis} from={chapter.heading.split(" ").length} /></em></h2>}
          <p className="cte-description">{chapter.description}</p>
          {i === 0 && <div className="cte-actions">
            <a className="cte-button cte-primary" href="#work">View My Projects <span aria-hidden="true">↗</span></a>
            <a className="cte-button cte-secondary" href="#source">Explore the Journey <span aria-hidden="true">↓</span></a>
            <a className="cte-scroll-cue" href="#work">Skip the film — straight to projects, experience and contact <span aria-hidden="true">→</span></a>
          </div>}
          {i === 0 && <ProfileFacts />}
          {i === 2 && <Pipeline active />}
          {i === 5 && <NetworkDiagram />}
          {i > 0 && i < 9 && <AmbientActivity scene={i} />}
          {i === 9 && <ProjectGrid />}
          {i === 10 && <Experience />}
          {i === 11 && <><ContactActions /><Roadmap /></>}
          <div className="cte-note">{chapter.note}</div>
        </div>
        <div className="cte-side">
          {i === 1 && <CodeEditor />}
          {i === 7 && <Catalogue />}
          {i > 1 && i !== 7 && <div className="cte-scene-title" aria-hidden="true"><span>SCENE / {chapter.index}</span><strong>{chapter.label}</strong><span>FROM CODE TO EXPERIENCE</span></div>}
        </div>
      </div>
    </section>)}
  </>;
});

// The WebGL world only depends on stable refs/settings; never re-render it for chapter changes.
const StageWorld = memo(World);
const StageEditor = memo(function StageEditor() { return <CodeEditor decorative />; });

// Annotation attached to the followed artifact: the stage of the film at the frame on screen (from the manifest beats).
const BEAT_LABELS = {
  pipeline: { git: "Commit · feature branch → main", ci: "CI · restore, build, test", deploy: "Deploy · publish the artifact" },
  runtime: { edge: "HTTP GET · the request arrives", middleware: "Middleware pipeline", routing: "Routing · /api/catalogue", controller: "Controller · validates the query", efcore: "EF Core · parameterised SQL", database: "SQL Server · synthetic records", response: "JSON response" },
};
const beatAt = (manifest, frame) => Object.entries(manifest?.beats ?? {}).find(([, [a, b]]) => frame >= a && frame <= b)?.[0];

// Mask for the living-studio loop: everything visible except the laptop screen (the solved quad, in the photo's own
// box, slightly enlarged to cover the bezel's anti-aliased edge), whose opacity is the hand-over amount.
function screenMask(geo, amount) {
  const { x, y, w, h } = geo.frame;
  const cx = geo.quad.reduce((s, p) => s + p[0], 0) / 4, cy = geo.quad.reduce((s, p) => s + p[1], 0) / 4;
  const pts = geo.quad.map(([px, py]) => [(((cx + (px - cx) * 1.015) - x) / w * 100).toFixed(2), (((cy + (py - cy) * 1.015) - y) / h * 100).toFixed(2)]);
  const poly = `M${pts.map(p => p.join(" ")).join("L")}Z`;
  // Alpha mask: opaque outside the screen (an even-odd hole), and 1 − amount inside it.
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path fill-rule='evenodd' fill='white' d='M0 0H100V100H0Z${poly}'/><path fill='white' fill-opacity='${(1 - amount).toFixed(2)}' d='${poly}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Section ids of the previous homepage, mapped to the chapter that now holds that content.
const LEGACY_ANCHORS = { projects: "work", journey: "source", skills: "about", top: "studio", main: "studio" };

export default function PhotoJourney() {
  const progressRef = useRef(0);
  const photoRef = useRef(null);
  const livingRef = useRef(null);
  const screenRef = useRef(null);
  const glowRef = useRef(null);
  const sheenRef = useRef(null);
  const packetRef = useRef(null);
  const heroCopyRef = useRef(null);
  const sourceCopyRef = useRef(null);
  const worldLayerRef = useRef(null);
  const sequenceRef = useRef(null);
  const runtimeRef = useRef(null);
  const libraryRef = useRef(null);
  const meterRef = useRef(null);
  const cameraRef = useRef(null);
  const ambientLightRef = useRef(null);
  const anchorsRef = useRef(null);
  const calloutRef = useRef(null);
  const railRef = useRef(null);
  const trackRef = useRef(null);
  const activeRef = useRef(0);
  const worldStarted = useRef(false);
  const [worldEnabled, setWorldEnabled] = useState(false);
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  // Experience and quality: this visit's choice, else the visitor's remembered choice (read from storage as an external
  // store, so the server render and hydration use the defaults and the stored values apply right after), else the
  // defaults Balanced + Automatic.
  const storedRaw = useSyncExternalStore(subscribePreferences, readStoredPreferences, () => null);
  const stored = useMemo(() => parsePreferences(storedRaw), [storedRaw]);
  const [chosen, setChosen] = useState({});
  const experience = chosen.experience ?? stored?.experience ?? "balanced";
  const quality = chosen.quality ?? stored?.quality ?? "auto";
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [automaticQuality, setAutomaticQuality] = useState('low');
  const preferencesRef = useRef({ experience: "balanced", choice: "auto", quality: "auto" });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    const frame = requestAnimationFrame(update);
    mq.addEventListener?.("change", update);
    return () => { cancelAnimationFrame(frame); mq.removeEventListener?.("change", update); };
  }, []);

  // Living studio (B2): ambient video, owned by attribute/media events only (see livingStudio.js).
  useEffect(() => {
    const root = livingRef.current?.closest(".cte-site");
    if (!root) return;
    const studio = createLivingStudio(root, { full: livingRef.current, screen: root.querySelector(".cte-screen-layer") });
    return () => studio.dispose();
  }, []);

  // The one scroll director. A single GSAP ScrollTrigger (loaded on demand) reports scroll;
  // measured DOM anchors turn it into chapter progress t; OPENING_SCENES map t to every visual.
  useEffect(() => {
    let anchors = [];
    let lastWorldAlpha = 1;
    let geo = null;
    let trigger = null;
    let observer = null;
    let disposed = false;
    let fallback = null;
    let fallbackResize = null;
    const frames = new Set();
    const schedule = callback => {
      if (disposed) return;
      const id = requestAnimationFrame(() => { frames.delete(id); if (!disposed) callback(); });
      frames.add(id);
    };
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const sections = Array.from(document.querySelectorAll("[data-cte-step]"));
    const siteEl = document.querySelector("[data-testid=code-to-experience]");
    const packet = packetRef.current;
    const refs = {
      photo: photoRef.current,
      img: photoRef.current?.querySelector("img"),
      photoCaption: photoRef.current?.querySelector(".cte-photo-caption"),
      screen: screenRef.current,
      ambientScreen: document.querySelector('.cte-ambient-screen'),
      living: livingRef.current,
      ambientBeacon: document.querySelector('.cte-ambient-beacon'),
      callout: calloutRef.current,
      calloutText: calloutRef.current?.querySelector(".cte-callout-text"),
      rail: railRef.current,
      token: screenRef.current?.querySelector(".cte-token"),
      glow: glowRef.current,
      pixels: document.querySelector(".cte-pixels"),
      sheen: sheenRef.current,
      glassBand: screenRef.current?.querySelector(".cte-glass i"),
      sequence: sequenceRef.current,
      catalogue: document.querySelector("[data-testid=cte-catalogue]"),
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      dim: document.querySelector(".cte-dim"),
      chapterCopies: sections.map(section => section.querySelector(".cte-copy")),
      heroCopy: heroCopyRef.current,
      sourceCopy: sourceCopyRef.current,
      worldLayer: worldLayerRef.current,
      packet,
      packetLabel: packet?.querySelector(".cte-packet-label"),
      packetCore: packet?.querySelector(".cte-packet-core"),
      packetRing: packet?.querySelector(".cte-packet-ring"),
    };

    // Blender-rendered films: pipeline (Git → CI → data hall), runtime (request → ASP.NET Core → SQL Server → JSON)
    // and library (the Folio screen → the reader). Each loads shortly before it is needed and never under reduced
    // motion; the portrait variant has its own framing.
    const motionMedia = matchMedia("(prefers-reduced-motion: reduce)");
    let motionOK = !motionMedia.matches;
    // Data saver or a 2G-class connection: skip the films (the page and the lightweight world stay complete).
    const connection = navigator.connection;
    const lowData = Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType || "");
    siteEl?.setAttribute("data-films", !motionOK ? "off-reduced-motion" : lowData ? "off-low-data" : "on");
    const canvases = { pipeline: sequenceRef.current, runtime: runtimeRef.current, library: libraryRef.current };
    const films = !lowData ? SEQUENCES.filter(seq => canvases[seq.scene]).map(seq => ({
      seq, canvas: canvases[seq.scene], wanted: false,
      player: new SequencePlayer(canvases[seq.scene], { base: `/cinematic/${seq.scene}` }),
    })) : [];
    const player = films.find(film => film.seq.scene === "pipeline")?.player ?? null;
    // Film tier (filmTier.js): Balanced + Automatic keeps the standard frames; Cinematic prefers the native HD masters
    // where the screen benefits; High always asks for them; Light and data saving keep the standard frames. It is
    // re-evaluated whenever the visitor changes Experience or quality, and on resize. `window.__cteFilmTier`
    // ("base" | "hd") pins a tier for measurements.
    const sequenceVariant = film => {
      const { experience, choice } = preferencesRef.current;
      return chooseFilmVariant({
        scene: film.seq.scene, portrait: window.innerWidth <= 800, experience, quality: choice,
        saveData: Boolean(navigator.connection?.saveData), cores: navigator.hardwareConcurrency || 4, memory: navigator.deviceMemory ?? 8,
        viewport: { w: window.innerWidth, h: window.innerHeight }, dpr: window.devicePixelRatio || 1, pinned: window.__cteFilmTier ?? null,
      });
    };
    // Loads a film, or switches an already loaded one to the variant the current preferences call for. A loaded film
    // switches in place (SequencePlayer.switchVariant): its picture, frame and the scroll position are kept until the
    // new variant's frame is drawn. An HD tier that fails to load falls back to the standard frames (same camera,
    // surfaces and light maps) and is not asked for again on this page.
    const loadFilm = film => {
      film.since ??= performance.now();
      const wanted = sequenceVariant(film);
      const variant = film.noHd ? wanted.replace(/-hd$/, "") : wanted;
      const go = v => (film.player.manifest ? film.player.switchVariant(v) : film.player.load(v));
      return go(variant).catch(error => {
        if (!variant.endsWith("-hd")) throw error;
        film.noHd = true;
        return go(variant.slice(0, -3));
      }).catch(() => { if (!film.player.manifest) { film.failed = true; schedule(render); } /* the film is skipped; the page stays complete */ });
    };
    const pipelineFilm = films.find(film => film.seq.scene === "pipeline");
    // The WebGL world is only the fallback: it is allocated when the pipeline film cannot carry the hand-off (no films,
    // a failed manifest, or a film still not ready 1.5 s after it was requested). Measured: mounting it while the film
    // plays cost a 0.5 s long task for a layer that stays at opacity 0.
    const needsWorld = t => !pipelineFilm || pipelineFilm.failed || (!pipelineFilm.player.ready && t > 1.25 && performance.now() - (pipelineFilm.since ?? Infinity) > 1500);
    for (const film of films) {
      film.player.onReady = () => render();
      film.player.onFirstPicture = () => schedule(render);   // cancelled if the route unmounts
      // A frame that finishes decoding after the last render (the scroll has stopped) still moves everything attached
      // to the picture (live surfaces); while the film is easing, the next eased render picks it up anyway.
      film.player.onDraw = () => { if (!easeFrame && !drawRender) { drawRender = true; schedule(() => { drawRender = false; render(); }); } };
    }

    // Time layers (one scheduler for chapters 01–09; see ambientScene.js). Capable devices start at the full tier.
    const capable = (navigator.hardwareConcurrency || 4) >= 8 && (navigator.deviceMemory ?? 8) >= 8;
    const ambientScene = createAmbientScene({ root: siteEl, canvas: ambientLightRef.current, camera: cameraRef.current, initialTier: capable ? 2 : 1 });
    const sceneAnchors = createSceneAnchors(films.length ? anchorsRef.current : null, { onReady: () => schedule(render) });
    // Typography reveals: a chapter's copy rises in once when it becomes the current chapter, and is only reset when it
    // is two or more chapters away, so small scroll movements never replay it.
    let revealedFor = -1;
    const reveal = selected => {
      if (selected === revealedFor) return;
      revealedFor = selected;
      sections.forEach((section, i) => {
        // The opening chapter is never put into the hidden state.
        const state = i === selected || i === 0 ? "true" : Math.abs(i - selected) >= 2 ? "false" : (section.dataset.revealed ?? (i < selected ? "true" : "false"));
        if (section.dataset.revealed !== state) section.dataset.revealed = state;
      });
      if (siteEl && siteEl.dataset.reveal !== "on") siteEl.dataset.reveal = "on";
    };
    // Safety net: copy that is actually on screen is never left in its hidden state (for example if a reveal was
    // skipped by a jump the director did not see), independent of the scroll director.
    const revealWatch = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target;
        setTimeout(() => {
          if (disposed || section.dataset.revealed !== "false") return;
          const box = section.getBoundingClientRect();
          if (box.top < window.innerHeight * 0.85 && box.bottom > window.innerHeight * 0.15) section.dataset.revealed = "true";
        }, 900);
      }
    }, { threshold: [0, 0.25] });
    for (const section of sections) revealWatch.observe(section);
    // Title cards (v5.css, desktop): a chapter's copy dissolves just before its plate would rise under the header,
    // and returns when the visitor scrolls back (hysteresis: no flicker). The progress at which each plate starts to
    // leave is derived from layout once per measure (no layout reads while scrolling): a pinned plate leaves when
    // the bottom of its grid reaches it, a plate in normal flow when its own top approaches the header.
    let plateExit = [];
    const measurePlates = () => {
      const header = document.querySelector(".cte-header")?.getBoundingClientRect().bottom ?? 80;
      const clear = header + 120;     // fading starts this far below the header (the fade takes ~0.55 s)
      plateExit = sections.map((section, i) => {
        if (i < 1 || i > 8) return null;
        const copy = section.querySelector(".cte-copy");
        if (!copy) return null;
        const pinned = getComputedStyle(copy).position === "sticky";
        const leave = pinned
          ? window.scrollY + copy.parentElement.getBoundingClientRect().bottom - copy.offsetHeight - clear
          : window.scrollY + copy.getBoundingClientRect().top - clear;
        return progressAt(leave);
      });
    };
    const plates = t => {
      for (let i = 1; i <= 8; i++) {
        const section = sections[i], exit = plateExit[i];
        if (!section || exit == null) continue;
        const now = section.dataset.plate;
        const next = t > exit ? "out" : t < exit - 0.05 ? "in" : (now ?? "in");
        if (now !== next) section.dataset.plate = next;
      }
    };
    let calloutKey = "";
    let screenHole = "";
    let lastRailT = "";
    const sceneMemo = new Map();

    const measure = () => {
      const vh = window.innerHeight;
      anchors = sections.map(section => window.scrollY + section.getBoundingClientRect().top + vh * 0.35);
      geo = measureOpening(refs, window.innerWidth, vh);
      measurePlates();
      for (const film of films) if (film.wanted) loadFilm(film); // switches variant when crossing the 800 px breakpoint
    };

    const progressAt = (scrollY) => {
      const y = scrollY + window.innerHeight * 0.35;
      if (!anchors.length || y < anchors[0]) return 0;
      for (let i = 0; i < anchors.length - 1; i++) {
        if (y < anchors[i + 1]) return i + clamp((y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]));
      }
      return anchors.length - 1;
    };

    // Rendered progress. A mouse wheel arrives as discrete notches (often 100 px or more); the films ease toward each
    // notch with a short, frame-rate-independent time constant instead of jumping several frames at once. Touch,
    // keyboard, scrollbar and programmatic jumps (links, restoration) stay 1:1, as does everything under reduced motion.
    let shown = null;
    let drawRender = false;
    // Adaptive film scheduling (filmScheduler.js): film frames per unit of progress for the film at t, so the scheduler
    // knows how fast the picture is being scrubbed.
    const filmScheduler = createFilmScheduler({ fixed: Boolean(window.__cteFixedFilmStride) });
    let presentFilm = true;
    const filmRate = t => {
      const film = films.find(f => f.player.manifest && sequenceActive(t, f.seq));
      const m = film?.player.manifest;
      return m ? (m.frames - 1) / Math.max(0.01, m.tEnd - m.tStart) : 0;
    };
    const schedule_ = (now, from, to) => {
      presentFilm = filmScheduler.frame(now, (to - from) * filmRate(to));
      const stride = String(filmScheduler.stride);
      if (siteEl && siteEl.dataset.filmStride !== stride) siteEl.dataset.filmStride = stride;
    };
    let lastWheel = -Infinity;
    let easeFrame = 0;
    let easeLast = 0;
    const EASE_SECONDS = 0.085;
    const onWheel = () => { lastWheel = performance.now(); };
    window.addEventListener("wheel", onWheel, { passive: true });
    const stopEase = () => { if (easeFrame) cancelAnimationFrame(easeFrame); easeFrame = 0; };
    const ease = now => {
      easeFrame = 0;
      if (disposed) return;
      const target = progressAt(window.scrollY);
      const dt = Math.min(0.05, Math.max(0.001, (now - easeLast) / 1000));
      easeLast = now;
      const before = shown;
      shown += (target - shown) * (1 - Math.exp(-dt / EASE_SECONDS));
      if (Math.abs(target - shown) < 0.0005) shown = target;
      schedule_(now, before, shown);
      render();
      presentFilm = true;
      if (shown !== target) easeFrame = requestAnimationFrame(ease);
    };
    // Scroll changed (ScrollTrigger update or the fallback listener).
    const update = () => {
      if (disposed) return;
      const target = progressAt(window.scrollY);
      const now = performance.now();
      if (shown === null || now - lastWheel > 400 || !motionOK || Math.abs(target - shown) > 0.75) {
        stopEase();
        const before = shown ?? target;
        shown = target;
        if (Math.abs(target - before) <= 0.75) schedule_(now, before, target);   // native/touch scrolling, frame by frame
        render();
        presentFilm = true;
        return;
      }
      if (!easeFrame) { easeLast = now - 16.7; ease(now); }
    };
    // Layout or position changed outside the wheel (resize, fonts, deep links, history): land exactly.
    const snap = () => { stopEase(); shown = progressAt(window.scrollY); render(); };

    const render = () => {
      if (disposed) return;
      if (document.hidden) return;
      const t = shown ?? progressAt(window.scrollY);
      const { experience, quality } = preferencesRef.current;
      const light = quality === "low" || (quality === "auto" && experience === "balanced");
      // Start just before the packet hand-off; retain one Canvas for rewind until unmount.
      // The photograph/editor and direct work links do not need GPU scene allocation.
      if (motionOK && t > 1.1 && t < 9 && !worldStarted.current && needsWorld(t)) {
        worldStarted.current = true;
        setWorldEnabled(true);
      }
      progressRef.current = t;
      const professionalContent = t >= 9 - 1 / window.innerHeight;
      siteEl?.setAttribute("data-progress", t.toFixed(5)); // QA hook: the director's own progress
      const selected = Math.min(CHAPTERS.length - 1, Math.floor(t + 0.3));
      const ambientSceneValue = String(professionalContent ? 9 : Math.floor(t));
      if (siteEl.dataset.ambientScene !== ambientSceneValue) siteEl.dataset.ambientScene = ambientSceneValue;
      if (selected !== activeRef.current) { activeRef.current = selected; setActive(selected); }
      reveal(selected);
      plates(t);
      const railT = (Math.round(t * 40) / 40).toFixed(3);   // 1/40 of a chapter is under a pixel of rail fill
      if (railT !== lastRailT) { lastRailT = railT; refs.rail?.style.setProperty("--t", railT); }
      for (const film of films) {
        if (!motionOK) { film.alpha = 0; film.player.release(); continue; }
        // Decoded-frame budget (~3.7 MB per 1280×720 frame, ~8.3 MB at 1920×1080): bounded per film, larger where the
        // device can hold it; the HD tier keeps fewer frames so its memory stays close to the base tier's.
        const hd = film.player.variant?.endsWith("-hd") ? 0.6 : 1;
        film.player.configure(light
          ? { maxDpr: 1, cacheSize: Math.round((capable ? 12 : 8) * hd), decodeWindow: filmScheduler.stride > 1 ? 2 : capable ? 4 : 3, concurrency: capable ? 3 : 2 }
          : { maxDpr: 1.5, cacheSize: Math.round((capable ? 14 : 10) * hd), decodeWindow: capable ? 5 : 4, concurrency: 4 });
        // Only the film the visitor stays in (or is about to enter) downloads. A short dwell means a jump, a smooth
        // deep-link scroll or a fast fling across a film's range fetches nothing; settling inside it starts the download.
        const inRange = !professionalContent && t > film.seq.load && t < film.seq.fadeOut[1];
        if (!film.wanted && inRange && !film.dwell) {
          film.dwell = setTimeout(() => {
            film.dwell = 0;
            const now = progressRef.current;
            if (motionOK && !film.wanted && now < 9 - 1 / window.innerHeight && now > film.seq.load && now < film.seq.fadeOut[1]) { film.wanted = true; loadFilm(film); render(); }
          }, 220);
        }
        if (!professionalContent && sequenceActive(t, film.seq)) film.player.resize(window.innerWidth, window.innerHeight);
        const alpha = !professionalContent && film.player.ready && film.player.hasPicture ? sequenceOpacity(t, film.seq) : 0;
        film.alpha = alpha;
        // Prewarm: draw (and decode around) the current frame while still invisible as a film approaches, so the
        // first visible frame is not also the first canvas draw (measured: a 79 ms long task at t 1.53 on mobile).
        // Under measured pressure during a fast scrub the film presents on every second display frame (always the
        // latest-needed frame); everything else, including the surfaces tracking the presented frame, updates every frame.
        if (!professionalContent && sequenceActive(t, film.seq)) { if (presentFilm) film.player.seek(t); }
        else film.player.release(); // decoded frames are freed off screen; compressed frames stay for a quick return
      }
      const ctx = { refs, geo, vw: window.innerWidth, vh: window.innerHeight, state: {}, sequence: player?.ready ? player : null };
      // Only the scenes that are active at this progress (plus one settling call each) touch the DOM per frame.
      seekScenes(t, ctx, sceneMemo);
      // Living studio through the zoom: the room keeps living (curtain, city, light) at every camera position while
      // the photograph is on screen. Only the loop's own screen hands over, from whatever phase it is in, to its rest
      // state (the poster underneath, which the live editor then covers): a masked hole over the solved screen quad
      // opens over the first steps of scroll. A pure function of t, so rewinding restores the full loop.
      const studio = 1 - smooth(...LIVING_STUDIO.handoff, t);
      const photoEnd = (geo?.compact ? TIMELINE.photoFadeCompact : TIMELINE.photoFade)[1];
      const live = t < photoEnd && !professionalContent ? "true" : "false";
      if (siteEl && siteEl.dataset.studioLive !== live) siteEl.dataset.studioLive = live;
      if (refs.living && geo) {
        const hole = (1 - studio).toFixed(2);
        if (hole !== screenHole) {
          screenHole = hole;
          const mask = Number(hole) > 0 ? screenMask(geo, Number(hole)) : "";
          refs.living.style.maskImage = mask;
          refs.living.style.webkitMaskImage = mask;
        }
      }
      if (refs.ambientScreen && geo) {
        // Screen-only fallback layer: the editor's solved homography; it never moves the camera or photograph.
        const screenOpacity = studio.toFixed(3);
        if (screenOpacity !== "0.000" || refs.ambientScreen.style.opacity !== "0.000") {
          refs.ambientScreen.style.width = `${geo.base.w}px`;
          refs.ambientScreen.style.height = `${geo.base.h}px`;
          refs.ambientScreen.style.transform = refs.screen.style.transform;
          refs.ambientScreen.style.opacity = screenOpacity;
        }
      }
      const shownAlphas = layeredOpacities(films.map(film => film.alpha ?? 0), films.map(film => film.player.hasPicture));
      films.forEach((film, i) => { film.canvas.style.opacity = shownAlphas[i].toFixed(3); });
      sceneAnchors.update(films.map((film, i) => ({ scene: film.seq.scene, player: film.player, opacity: shownAlphas[i] })));
      // The film on screen (if any) for the time layers and the artifact annotation.
      let dominant = null;
      for (const film of films) if (film.alpha > 0.5 && (!dominant || film.alpha > dominant.alpha)) dominant = film;
      ambientScene.update({ t, film: dominant ? { player: dominant.player, alpha: dominant.alpha } : null, studio: professionalContent ? 0 : studio });
      if (refs.callout) {
        const player = dominant?.player;
        const point = player && dominant.alpha > 0.85 ? player.packetAt(t) : null;
        const label = point && BEAT_LABELS[dominant.seq.scene]?.[beatAt(player.manifest, player.frameFor(t))];
        if (label && point.x > 0 && point.y > 0 && point.x < window.innerWidth && point.y < window.innerHeight) {
          if (calloutKey !== label) { calloutKey = label; refs.calloutText.textContent = label; }
          const side = point.x > window.innerWidth * 0.62 ? "left" : "right";
          if (refs.callout.dataset.side !== side) refs.callout.dataset.side = side;
          refs.callout.style.transform = `translate3d(${point.x.toFixed(1)}px,${point.y.toFixed(1)}px,0)`;
          if (refs.callout.style.opacity !== "1") refs.callout.style.opacity = "1";
        } else if (refs.callout.style.opacity !== "0") refs.callout.style.opacity = "0";
      }
      // The beacon is shown only in the Cinematic experience; elsewhere it is display:none and is not updated at all.
      if (refs.ambientBeacon && siteEl?.dataset.experience === "cinematic") {
        const film = films.find(f => Number(f.canvas.style.opacity) > .5);
        const point = film?.player.packetAt(t);
        refs.ambientBeacon.style.opacity = point && t >= 1.6 && !professionalContent ? '.16' : '0';
        if (point) {
          const diameter = Math.max(30, Math.min(160, point.r * 5));
          refs.ambientBeacon.style.transform = `translate(${point.x - diameter / 2}px,${point.y - diameter / 2}px)`;
          refs.ambientBeacon.style.width = refs.ambientBeacon.style.height = `${diameter}px`;
        }
      }
      meterRef.current?.setAttribute("aria-valuenow", String(Math.round((t / (CHAPTERS.length - 1)) * 100)));
      if (trackRef.current) trackRef.current.style.transform = `scaleX(${t / (CHAPTERS.length - 1)})`;
      // Only wake the WebGL world while it is (or was just) visible; hidden, it renders nothing.
      const worldAlpha = ctx.state.worldAlpha ?? 1;
      if (worldAlpha > 0 || lastWorldAlpha > 0) window.dispatchEvent(new Event("cte:progress"));
      lastWorldAlpha = worldAlpha;
    };

    measure();
    // Deep links (/code-to-experience#about) land on their chapter even though layout settles after hydration
    // (fonts, measured sections); a visitor who has already started scrolling is never moved.
    let userMoved = false;
    const markMoved = () => { userMoved = true; };
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(type, markMoved, { once: true, passive: true });
    const deepLink = (force = false) => {
      let id = "";
      try { id = location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : ""; } catch { return; }   // malformed %-escape
      id = LEGACY_ANCHORS[id] ?? id;
      const el = id ? document.getElementById(id) : null;
      if (!el?.matches("[data-cte-step], [data-cte-anchor]") || (userMoved && !force)) return;
      // Professional subsections use their native scroll margin; chapter origins remain exactly zero.
      const margin = el.hasAttribute("data-cte-anchor") ? parseFloat(getComputedStyle(el).scrollMarginTop) || 0 : 0;
      const root = document.documentElement;
      const previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";            // WebKit animates "instant" under a CSS smooth scroll-behavior
      window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - margin);
      root.style.scrollBehavior = previous;
    };
    deepLink();
    // Restore a professional fragment before allocating any cinematic resources on reload.
    // Firefox/WebKit can initially expose the previous document's scroll offset during hydration.
    measure();
    snap();
    const onSettled = () => schedule(() => { deepLink(); measure(); snap(); });
    document.fonts?.ready.then(onSettled);
    window.addEventListener("load", onSettled);
    window.addEventListener("pageshow", onSettled);
    // Back/forward between chapter URLs: the router does not restore the position, so jump to the chapter.
    const onPop = () => schedule(() => { deepLink(true); measure(); snap(); });
    window.addEventListener("popstate", onPop);
    const onVisibility = () => {
      for (const film of films) {
        film.player.setSuspended(document.hidden);
        if (document.hidden) { clearTimeout(film.dwell); film.dwell = 0; film.player.release(); }
      }
      if (!document.hidden) schedule(render);
    };
    document.addEventListener('visibilitychange', onVisibility);
    const onMotionPreference = () => {
      motionOK = !motionMedia.matches;
      refs.reducedMotion = motionMedia.matches;
      siteEl.setAttribute('data-films', !motionOK ? 'off-reduced-motion' : lowData ? 'off-low-data' : 'on');
      for (const film of films) {
        clearTimeout(film.dwell); film.dwell = 0; film.wanted = false;
        film.player.reset(); film.player.variant = null;
      }
      schedule(render);
    };
    motionMedia.addEventListener('change', onMotionPreference);
    // Experience or quality changed: films already playing switch tier in place; the decode budget follows in render.
    const onSettings = () => { for (const film of films) if (film.wanted) loadFilm(film); render(); };
    window.addEventListener('cte:settings', onSettings);
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, s]) => {
      if (disposed) return;
      const ScrollTrigger = s.ScrollTrigger;
      g.gsap.registerPlugin(ScrollTrigger);
      trigger = ScrollTrigger.create({
        id: "cte-director", start: 0, end: "max",
        onUpdate: update,
        onRefresh: () => { measure(); deepLink(); snap(); },
      });
      document.querySelector("[data-testid=code-to-experience]")?.setAttribute("data-director", "scrolltrigger");
      observer = new ResizeObserver(() => ScrollTrigger.refresh());
      observer.observe(document.getElementById("cte-main"));
      document.fonts?.ready.then(() => { if (!disposed) ScrollTrigger.refresh(); });
    }).catch(() => {
      if (disposed) return;
      // GSAP failed to load: keep the page fully usable with a plain rAF-throttled listener.
      let frame = 0;
      fallback = () => { if (!frame) { frame = 1; schedule(() => { frame = 0; update(); }); } };
      fallbackResize = () => { measure(); deepLink(); snap(); };
      window.addEventListener("scroll", fallback, { passive: true });
      window.addEventListener("resize", fallbackResize);
      document.querySelector("[data-testid=code-to-experience]")?.setAttribute("data-director", "fallback");
    });
    return () => {
      disposed = true;
      stopEase();
      ambientScene.dispose();
      sceneAnchors.dispose();
      revealWatch.disconnect();
      window.removeEventListener("wheel", onWheel);
      for (const id of frames) cancelAnimationFrame(id);
      for (const film of films) { clearTimeout(film.dwell); film.player.dispose(); }
      for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(type, markMoved);
      window.removeEventListener("popstate", onPop);
      document.removeEventListener('visibilitychange', onVisibility);
      motionMedia.removeEventListener('change', onMotionPreference);
      window.removeEventListener('cte:settings', onSettings);
      window.removeEventListener("load", onSettled);
      window.removeEventListener("pageshow", onSettled);
      trigger?.kill();
      observer?.disconnect();
      if (fallback) window.removeEventListener("scroll", fallback);
      if (fallbackResize) window.removeEventListener("resize", fallbackResize);
      history.scrollRestoration = restoration;
    };
  }, []);

  useEffect(() => { window.dispatchEvent(new Event("cte:progress")); }, [paused, quality, reduced]);
  useEffect(() => {
    if(experience!=='cinematic'||quality!=='auto'||reduced)return;
    return probeQuality(setAutomaticQuality);
  },[experience,quality,reduced]);
  useEffect(() => {
    preferencesRef.current = { experience, choice: quality, quality: quality==='auto'&&experience==='cinematic'?automaticQuality:quality };
  }, [experience, quality, automaticQuality]);
  // Measured caps apply on the next user-driven render; the probe must not redraw an idle film.
  useEffect(() => { window.dispatchEvent(new Event('cte:settings')); }, [experience, quality]);
  const goTo = useCallback((id) => {
    setMenuOpen(false);
    const destination = document.getElementById(id);
    if (!destination) return;
    // Chapter jumps retain native-link history without animating through unrelated film ranges.
    // The existing popstate handler restores each chapter when visitors go back/forward.
    const hash = `#${id}`;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    destination.scrollIntoView({ behavior: "instant", block: "start" });
  }, []);
  const selectExperience = (event) => {
    if (event.target.value === 'quick') {
      // A document boundary releases the cinematic runtime; Quick View must not inherit its GPU resources.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/quick');
    } else { const value = event.target.value; setChosen(c => ({ ...c, experience: value })); writePreferences(preferenceStorage(), { experience: value }); }
  };
  const selectQuality = (event) => { const value = event.target.value; setChosen(c => ({ ...c, quality: value })); writePreferences(preferenceStorage(), { quality: value }); };

  return <div className="cte-site" data-testid="code-to-experience" data-studio-live="false" data-ambient-scene="0" data-ambient-running="false" data-ambient-enabled={String(ambientEnabled)} data-motion={paused ? "paused" : "running"} data-experience={experience}>
    <a className="cte-skip" href="#work">Skip the film — go to projects</a>
    <div className="cte-stage" aria-hidden="true">
      <div className="cte-atmosphere" />
      <canvas className="cte-sequence" ref={sequenceRef} data-testid="cte-sequence" />
      <canvas className="cte-sequence" ref={runtimeRef} data-testid="cte-sequence-runtime" />
      <canvas className="cte-sequence" ref={libraryRef} data-testid="cte-sequence-library" />
      <div className="cte-anchors" ref={anchorsRef} data-testid="scene-anchors" />
      <canvas className="cte-ambient-light" ref={ambientLightRef} data-testid="ambient-light" width="2" height="2" />
      <div className="cte-dim" />
      <div className="cte-world-layer" ref={worldLayerRef}>
        <StageWorld progressRef={progressRef} paused={paused} quality={quality === 'auto' ? experience === 'balanced' ? 'low' : automaticQuality : quality} reduced={reduced} enabled={worldEnabled} />
      </div>
      <div className="cte-stage-vignette" />
      <div className="cte-stage-grid" />
      {/* The studio "camera": photograph, loop and live editor breathe together (never separately, so no parallax). */}
      <div className="cte-camera" ref={cameraRef}>
      <div className="cte-photo" ref={photoRef}>
        {/* The graded living-studio poster (frame 0 of the loop, pixel-aligned with the original photograph) is the
            base of the opening, so the loop, the hand-off and the zoom share one colour grade. */}
        <picture>
          <source media="(max-width: 800px)" srcSet={LIVING_STUDIO.poster.mobile} />
          <img src={LIVING_STUDIO.poster.desktop} alt="" className="cte-photo-image" fetchPriority="high" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        </picture>
        <video ref={livingRef} className="cte-photo-image cte-living-studio" data-testid="living-studio" muted playsInline loop preload="none" disablePictureInPicture tabIndex={-1} aria-hidden="true" />
        <div className="cte-photo-caption">THE REAL STARTING POINT · A DEVELOPER&apos;S DESK</div>
      </div>
      <div className="cte-screen" ref={screenRef}><span className="cte-screen-glow" ref={glowRef} /><StageEditor /><span className="cte-screen-sheen" ref={sheenRef} /><span className="cte-glass"><i /></span></div>
      <AmbientStudio />
      </div>
      <div className="cte-ambient-beacon" aria-hidden="true"><i className="ambient-beacon-light" /></div>
      <div className="cte-pixels" />
      <div className="cte-grain" />
    </div>
    <div className="cte-callout" ref={calloutRef} aria-hidden="true"><i /><span className="cte-callout-text" /></div>
    <div className="cte-packet" ref={packetRef} aria-hidden="true">
      <span className="cte-packet-ring" />
      <span className="cte-packet-label">{TOKEN_TEXT}</span>
      <span className="cte-packet-core" />
    </div>
    <header className="cte-header">
      <a href="#studio" className="cte-brand" onClick={event=>{event.preventDefault();goTo("studio");}} >
        <span className="cte-logo" aria-hidden="true">p<span>.</span></span><span>PRATHMESH PAWAR<span className="cte-brand-role">SOFTWARE ENGINEER</span></span><span className="cte-sr"> — back to beginning</span>
      </a>
      <nav id="cte-main-menu" aria-label="Main navigation" className={menuOpen ? "cte-nav cte-nav-open" : "cte-nav"}>
        <a href="#work" onClick={()=>setMenuOpen(false)}>Work</a>
        <a href="#about" onClick={()=>setMenuOpen(false)}>Experience</a>
        <a href="#skills" onClick={()=>setMenuOpen(false)}>Skills</a>
        <a href="#profile" onClick={()=>setMenuOpen(false)}>About</a>
        <a href="#contact" onClick={()=>setMenuOpen(false)}>Contact</a>
        <a href="/Prathmesh_Pawar_CV.pdf" download aria-label="CV, curriculum vitae (PDF)" onClick={()=>setMenuOpen(false)}>CV ↓</a>
      </nav>
      <div className="cte-tools">
        <details className="cte-experience-controls"><summary>Experience</summary><div className="cte-display-panel">
          <label>Experience mode<select aria-label="Experience mode" value={experience} onChange={selectExperience}><option value="balanced">Balanced</option><option value="cinematic">Cinematic</option><option value="quick">Quick View</option></select></label>
          <label>Rendering quality<select aria-label="3D rendering quality" value={quality} onChange={selectQuality}><option value="auto">Automatic</option><option value="low">Light</option><option value="high">High</option></select></label>
          <label className="cte-ambient-toggle"><input type="checkbox" checked={ambientEnabled} onChange={e=>setAmbientEnabled(e.target.checked)} /> Living studio &amp; ambient effects</label>
          <p id="cte-motion-help">Pause Motion stops the living studio, ambient effects and the 3D fallback. Your scrolling still controls film playback. Reduced motion removes both.</p>
          <a href="/quick">Open lightweight Quick View ↗</a>
        </div></details>
        <button type="button" onClick={()=>setPaused(value=>!value)} aria-describedby="cte-motion-help" aria-label={paused ? "Resume Motion" : "Pause Motion"}>{paused ? "Resume" : "Pause"}<span className="cte-motion-word"> Motion</span></button>
        <button type="button" className="cte-menu-toggle" aria-expanded={menuOpen} aria-controls="cte-main-menu" onClick={()=>setMenuOpen(value=>!value)}>{menuOpen ? "Close" : "Menu"}</button>
      </div>
    </header>
    <div className="cte-progress" role="progressbar" aria-label="Engineering journey progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} ref={meterRef}><span ref={trackRef} /></div>
    <nav className="cte-rail" aria-label="Jump to a chapter" ref={railRef}>
      {/* Native links also work before hydration; JS keeps the chapter URL and closes the menu. */}
      {CHAPTERS.map((chapter, i) => <a key={chapter.id} href={`#${chapter.id}`} className={active === i ? "cte-rail-active" : ""} aria-current={active === i ? "step" : undefined} onClick={event=>{event.preventDefault();goTo(chapter.id);}} aria-label={`Go to ${chapter.label}`} title={chapter.label} style={{ "--i": i }}><span/></a>)}
    </nav>
    <main id="cte-main" className="cte-main">
      <ChapterSections heroCopyRef={heroCopyRef} sourceCopyRef={sourceCopyRef} />
    </main>
    <footer className="cte-footer"><span>© 2026 PRATHMESH PAWAR</span><span>ENGINEERING OBSERVATORY / CONCEPT STUDY</span><button type="button" onClick={()=>goTo("studio")}>Back to top ↑</button></footer>
    <div className="cte-bottom"><span>SCROLL TO TRAVEL · SCROLL UP TO REWIND</span><span>{reduced ? "REDUCED MOTION" : paused ? "AMBIENT MOTION PAUSED · SCROLL TO SCRUB" : `CHAPTER ${CHAPTERS[active].index} / ${CHAPTERS.length}`}</span></div>
    <div className="cte-sr" aria-live="polite" aria-atomic="true" data-testid="cte-announcer">Chapter {chapterDisplay(active)} of {CHAPTERS.length}: {CHAPTERS[active].label}</div>
  </div>;
}

function chapterDisplay(index) { return String(index + 1).padStart(2, "0"); }
