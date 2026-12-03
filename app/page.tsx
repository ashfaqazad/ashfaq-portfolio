import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Skills from "@/components/Skills";
import Services from "@/components/Services";
import Projects from "@/components/Projects";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Testimonials from "@/components/Testimonials";
import { siteUrl } from "@/lib/site";

// Structured data so search engines understand who this site is about
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Ashfaque Ahmed Bhutto",
  alternateName: "Ashfaque Ahmed",
  jobTitle: "Full Stack Developer",
  url: siteUrl,
  image: `${siteUrl}/Images/image.jpg`,
  description:
    "Full Stack Developer building web apps and AI agents with React, Next.js, Node.js, Python/FastAPI and MongoDB.",
  knowsAbout: ["React", "Next.js", "Node.js", "Express.js", "MongoDB", "Python", "FastAPI", "AI Agents"],
  sameAs: ["https://www.linkedin.com/in/ashfaque-ahmed-bhutto-a0a44827b"],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
      <Navbar />
      <main>
        <Hero />
        <About />
        <Skills />
        <Services />
        <Projects />
        <Testimonials />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
