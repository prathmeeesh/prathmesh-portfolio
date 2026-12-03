/* eslint-disable @next/next/no-html-link-for-pages -- Native navigation keeps Quick View independent of the cinematic runtime. */
import { CHAPTERS } from '../components/code-to-experience/data';
import { ProjectGrid, Experience, ProfileFacts, ContactActions, Roadmap } from '../components/code-to-experience/ProfessionalContent';
import '../components/code-to-experience/journey.css';
import '../components/code-to-experience/editorial.css';
import './quick.css';

export const metadata = {
  title: 'Quick View — Prathmesh Pawar | Software Engineer',
  description: 'Experience, engineering projects and contact details for Prathmesh Pawar. A lightweight view of the cinematic portfolio.',
  alternates: { canonical: '/' },
};

export default function QuickView() {
  return <div className="cte-site cte-quick" data-testid="quick-view">
    <a className="cte-skip" href="#work">Skip to projects</a>
    <header className="quick-header"><a href="/" className="quick-brand">PRATHMESH PAWAR</a><nav aria-label="Quick View navigation"><a href="#work">Work</a><a href="#about">Experience</a><a href="#skills">Skills</a><a href="#contact">Contact</a><a href="/Prathmesh_Pawar_CV.pdf" download>CV ↓</a></nav><a className="cte-text-link" href="/#studio">Cinematic experience ↗</a></header>
    <main>
      <section className="quick-intro cte-copy" aria-labelledby="quick-heading"><p className="cte-kicker">SOFTWARE ENGINEER · C#/.NET · BACKEND SYSTEMS · AI-ENABLED APPLICATIONS</p><h1 id="quick-heading">Prathmesh Pawar.</h1><p className="cte-description">{CHAPTERS[0].description}</p><ProfileFacts /><div className="cte-actions"><a className="cte-button cte-primary" href="#work">View My Projects ↗</a><a className="cte-button cte-secondary" href="mailto:prathmeshwork01@gmail.com">Get in touch ↗</a></div><p className="quick-mode-note">Quick View · the professional portfolio, without cinematic downloads.</p></section>
      <section id="work" aria-labelledby="quick-work"><div className="cte-copy"><p className="cte-kicker">SELECTED ENGINEERING</p><h2 id="quick-work">{CHAPTERS[9].heading} {CHAPTERS[9].emphasis}</h2></div><ProjectGrid /></section>
      <section id="about" aria-labelledby="quick-about"><div className="cte-copy"><p className="cte-kicker">EXPERIENCE & EDUCATION</p><h2 id="quick-about">{CHAPTERS[10].heading} {CHAPTERS[10].emphasis}</h2><p className="cte-description">{CHAPTERS[10].description}</p></div><Experience /></section>
      <section id="contact" className="cte-copy" aria-labelledby="quick-contact"><h2 id="quick-contact">{CHAPTERS[11].heading} {CHAPTERS[11].emphasis}</h2><p className="cte-description">{CHAPTERS[11].description}</p><ContactActions /><Roadmap /></section>
    </main>
    <footer className="cte-footer"><span>© 2026 Prathmesh Pawar</span><a href="/#studio">Return to the cinematic experience ↗</a></footer>
  </div>;
}
