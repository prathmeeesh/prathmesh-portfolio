import Image from "next/image";
import { LEARNING, PROFILE, PROJECTS, ROADMAP } from "./data";

// Shared by the cinematic homepage and Quick View, so dates, skills and claims cannot drift apart.
export function ProjectGrid() {
  return <div className="cte-projects">{PROJECTS.map((item, i) => <article className={`cte-project${item.image ? " cte-project-featured" : ""}`} key={item.title}>
    {item.image && <figure className="cte-project-visual">
      <Image src={item.image} alt={item.imageAlt} width={1440} height={1273} sizes="(max-width: 800px) 100vw, 50vw" />
      <figcaption>{item.caption}</figcaption>
    </figure>}
    <div className="cte-project-content">
    <div className="cte-project-meta"><span className="cte-project-index">0{i + 1} / {item.category}</span><span>{item.status}</span></div>
    <h3>{item.title}</h3>
    <p className="cte-project-subtitle">{item.subtitle}</p>
    <p>{item.body}</p>
    <p className="cte-project-contribution"><strong>Engineering focus</strong>{item.contribution}</p>
    <p className="cte-project-stack">{item.stack}</p>
    <div className="cte-project-actions">
      <a href={item.href} aria-label={`${item.linkText}: ${item.title}`} target={item.href.startsWith("http") ? "_blank" : undefined} rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}>{item.linkText} ↗</a>
      {item.secondary && <a href={item.secondary} target="_blank" rel="noopener noreferrer">{item.secondaryText} ↗</a>}
      {item.source && <a href={item.source} target="_blank" rel="noopener noreferrer" aria-label={`${item.sourceLabel || "GitHub"}: ${item.title}`}>{item.sourceLabel || "GitHub"} ↗</a>}
    </div>
    </div>
  </article>)}</div>;
}

// Planned work, kept apart from completed projects and labelled; no demos, screenshots or completion figures.
export function Roadmap() {
  return <div className="cte-roadmap" id="next" data-cte-anchor>
    <div className="cte-roadmap-head">
      <h3 id="cte-roadmap-heading">Next in development</h3>
      <p>Where my engineering is heading. These projects are planned or in development, not finished work — no demos, deployments or results are claimed.</p>
    </div>
    <ol className="cte-roadmap-list">{ROADMAP.map(item => <li key={item.title}>
      <span className="cte-roadmap-label">{item.label}</span>
      <div><h4>{item.title}</h4><p className="cte-roadmap-area">{item.area}</p><p>{item.body}</p></div>
    </li>)}</ol>
    <div className="cte-learning"><h4>Learning focus</h4><p>{LEARNING.join(" · ")}</p><p className="cte-learning-note">Areas of current study. No certification is claimed.</p></div>
  </div>;
}

export function Experience() {
  const { experience, education, skills, about } = PROFILE;
  return <>
    <div className="cte-experience-grid">
      <div className="cte-experience-item cte-experience-commercial">
        <span>01 / COMMERCIAL EXPERIENCE</span>
        <h3>{experience.company}</h3>
        <ul className="cte-roles">{experience.roles.map(role => <li key={role.title}><strong>{role.title}</strong><span className="cte-tenure">{role.dates}</span></li>)}</ul>
        <p>{experience.summary}</p>
        <p className="cte-domains"><strong>Business domains</strong>{experience.domains.join(" · ")}</p>
      </div>
      {education.map((item, i) => <div className="cte-experience-item" key={item.degree}>
        <span>0{i + 2} / {i === 0 ? "POSTGRADUATE STUDY" : "UNDERGRADUATE STUDY"}</span>
        <h3>{item.degree}</h3>
        <p className="cte-tenure">{item.school} · {item.dates}{item.note ? <><br/>{item.note}</> : null}</p>
        {item.detail && <p>{item.detail}</p>}
      </div>)}
    </div>
    <div className="cte-skills" id="skills" data-cte-anchor>
      <h3 id="cte-skills-heading">Technical skills</h3>
      <div className="cte-skill-groups">{skills.map(group => <div className="cte-skill-group" key={group.group}>
        <h4>{group.group}<span>{group.note}</span></h4>
        <p>{group.items.join(" · ")}</p>
      </div>)}</div>
    </div>
    <div className="cte-profile" id="profile" data-cte-anchor><h3>About me</h3><p>{about}</p><a className="cte-text-link" href="/Prathmesh_Pawar_CV.pdf" download>Download my CV (PDF) ↓</a></div>
  </>;
}

export function ProfileFacts() {
  const msc = PROFILE.education[0];
  return <><div className="cte-hero-proof">
    <div><strong>2.5+ years</strong><span>Commercial C#/.NET<br/>including internship</span></div>
    <div><strong>Backend</strong><span>APIs, business logic<br/>and SQL databases</span></div>
    <div><strong>Applied AI</strong><span>MSc projects<br/>and research</span></div>
  </div><p className="cte-education">{msc.degree} · {msc.school}<br/><span>{msc.note}</span></p></>;
}

export function ContactActions() { return <div className="cte-contact-actions"><a className="cte-button cte-primary" href="mailto:prathmeshwork01@gmail.com">Email me ↗</a><a className="cte-button cte-secondary" href="https://linkedin.com/in/prathmesh-pawar-29b5a7228" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a><a className="cte-button cte-secondary" href="https://github.com/prathmeeesh" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a className="cte-button cte-secondary" href="/Prathmesh_Pawar_CV.pdf" download>Download CV ↓</a></div>; }
