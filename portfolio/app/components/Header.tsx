"use client";

import { useState } from "react";

const navigation = [
  { label: "ABOUT", href: "#about" },
  { label: "SKILLS", href: "#skills" },
  { label: "WORKS", href: "#projects" },
  { label: "LOG", href: "#development-log" },
  { label: "VALUES", href: "#values" },
  { label: "CONTACT", href: "#contact" },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <a href="#top" className="brand">
          <span className="brand-mark">K.</span>
          <span>
            PORTFOLIO
            <small>WEB DEVELOPMENT</small>
          </span>
        </a>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={isMenuOpen}
          aria-controls="navigation"
          onClick={() => setIsMenuOpen((previous) => !previous)}
        >
          {isMenuOpen ? "CLOSE" : "MENU"}
        </button>

        <nav
          id="navigation"
          aria-label="メインナビゲーション"
          className={isMenuOpen ? "is-open" : ""}
        >
          {navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setIsMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
