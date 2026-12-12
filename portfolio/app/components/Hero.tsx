"use client";

import Image from "next/image";
import { shipporiMincho } from "../fonts";

export default function Hero() {
  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <section className={`reveal ${shipporiMincho.className}`}>
      <div>
        <p>WEB APPLICATION DEVELOPER</p>

        <div className="hero-title-row">
          <h1>
            一つ一つの
            <br />
            <span>学びを</span>
            <br />
            大切にする。
          </h1>

          <div className="hero-profile">
            <Image
              src="/profile.jpg"
              alt="プロフィール写真"
              width={600}
              height={600}
              className="hero-profile-photo"
            />
          </div>
        </div>

        <p>
          React / Next.js / JavaScript
          <br />
          Designing and developing modern web applications.
        </p>

        <div>
          <button onClick={() => scrollToSection("projects")}>
            VIEW PROJECTS →
          </button>

          <button onClick={() => scrollToSection("development-log")}>
            DEVELOPMENT LOG →
          </button>
        </div>
      </div>

      <div>
        <p>SCROLL TO EXPLORE</p>
        <div>↓</div>
      </div>
    </section>
  );
}
