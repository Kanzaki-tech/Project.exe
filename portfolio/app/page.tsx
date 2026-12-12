"use client";

import Header from "./components/Header";
import Hero from "./components/Hero";
import About from "./components/About";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import DevelopmentLog from "./components/DevelopmentLog";
import Values from "./components/Values";
import Contact from "./components/Contact";
import Footer from "./components/Footer";

import { useScrollReveal } from "./hooks/useScrollReveal";

export default function Home() {
  useScrollReveal();

  return (
    <main>
      <Header />
      <Hero />
      <About />
      <Skills />
      <Projects />
      <DevelopmentLog />
      <Values />
      <Contact />
      <Footer />
    </main>
  );
}
