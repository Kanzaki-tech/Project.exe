"use client";

import { useState } from "react";
import { shipporiMincho } from "../fonts";

export default function Contact() {
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  return (
    <section id="contact" className={shipporiMincho.className}>
      <p>06 — CONTACT</p>

      <h2 className="reveal">
        LET&apos;S
        <br />
        BUILD
        <br />
        SOMETHING.
      </h2>

      <button type="button" onClick={() => setIsContactModalOpen(true)}>
        CONTACT ME →
      </button>

      {isContactModalOpen && (
        <div className="contact-modal-overlay">
          <div className={`contact-modal ${shipporiMincho.className}`}>
            <button
              type="button"
              className="contact-modal-close"
              onClick={() => setIsContactModalOpen(false)}
              aria-label="閉じる"
            >
              ×
            </button>

            <span>06 — CONTACT</span>

            <h2>GET IN TOUCH.</h2>

            <p>GitHubやSNSからお気軽にご連絡ください。</p>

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
