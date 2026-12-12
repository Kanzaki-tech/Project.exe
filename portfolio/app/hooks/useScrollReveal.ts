"use client";

import { useEffect } from "react";

const REVEAL_SELECTORS = [
  ".reveal",
  ".reveal-left",
  ".reveal-right",
  ".reveal-from-top",
  ".reveal-from-bottom",
].join(", ");

export function useScrollReveal() {
  useEffect(() => {
    const elements =
      document.querySelectorAll<HTMLElement>(REVEAL_SELECTORS);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const element = entry.target as HTMLElement;

          if (entry.isIntersecting) {
            element.classList.remove("active");

            // 再描画を発生させ、アニメーションを再実行する
            void element.offsetWidth;

            element.classList.add("active");
          } else {
            element.classList.remove("active");
          }
        });
      },
      {
        threshold: 0.3,
      },
    );

    elements.forEach((element) => {
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);
}