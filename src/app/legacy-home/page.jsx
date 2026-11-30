import Navbar from "../components/Navbar";
import EngineeringWorld from "../components/world/EngineeringWorld";
import About from "../components/About";
import Skills from "../components/Skills";
import Projects from "../components/Projects";
import Experience from "../components/Experience";
import Education from "../components/Education";
import Contact from "../components/Contact";
import Footer from "../components/Footer";
import MotionProvider from "../components/MotionProvider";
import ScrollReveal from "../components/ScrollReveal";
export default function Page() {
  return (
    <MotionProvider>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <EngineeringWorld />
        <div className="portfolio-content">
          <Projects />
          <About />
          <Skills />
          <Experience />
          <Education />
          <Contact />
        </div>
      </main>
      <Footer />
      <ScrollReveal />
    </MotionProvider>
  );
}

export const metadata = {
  title: "Portfolio Archive | Prathmesh Pawar",
  robots: { index: false, follow: false },
  alternates: { canonical: "/legacy-home" },
};
