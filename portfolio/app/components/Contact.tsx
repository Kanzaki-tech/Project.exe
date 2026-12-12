"use client";

import { useState } from "react";
import { shipporiMincho } from "../fonts";

export default function Contact() {
  const [isContactModalOpen, setIsContactModalOpen] =
    useState(false);

  return (
    <section id="contact" className="section contact-section">
      <div className="site-container contact-inner">
        <div>
          <p className="eyebrow">06 — CONTACT</p>

          <h2 className={shipporiMincho.className}>
            Let&apos;s build
            <br />
            something<span>.</span>
          </h2>

          <p>最後までご覧いただきありがとうございます。</p>
        </div>

        <button
          type="button"
          className="button primary"
          onClick={() => setIsContactModalOpen(true)}
        >
          CONTACT ME ↗
        </button>
      </div>

      {isContactModalOpen && (
        <div className="contact-modal-overlay">
          <div className="contact-modal">
            <button
              type="button"
              className="contact-modal-close"
              aria-label="閉じる"
              onClick={() => setIsContactModalOpen(false)}
            >
              ×
            </button>

            <span>06 — CONTACT</span>
            <h2>GET IN TOUCH.</h2>
            <p>GitHubはこちらからご覧いただけます。</p>

            <div className="contact-links">
              <a
                href="https://github.com/kanzaki-tech"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
