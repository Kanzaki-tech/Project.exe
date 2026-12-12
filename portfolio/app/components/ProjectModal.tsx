"use client";

import Image from "next/image";
import { useState } from "react";

import { shipporiMincho } from "../fonts";
import type { Project } from "../types/project";
import ImagePreview from "./ImagePreview";

type ProjectModalProps = {
  project: Project;
  isClosing: boolean;
  onClose: () => void;
};

export default function ProjectModal({
  project,
  isClosing,
  onClose,
}: ProjectModalProps) {
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);

  const [isImagePreviewClosing, setIsImagePreviewClosing] = useState(false);

  const closeImagePreview = () => {
    setIsImagePreviewClosing(true);

    setTimeout(() => {
      setIsImagePreviewOpen(false);
      setIsImagePreviewClosing(false);
    }, 400);
  };

  return (
    <div className={`project-modal-overlay ${isClosing ? "closing" : ""}`}>
      <div className={`project-modal ${shipporiMincho.className}`}>
        <button
          type="button"
          className="project-modal-close"
          aria-label="プロジェクトを閉じる"
          onClick={onClose}
        >
          ×
        </button>

        <span>{project.label}</span>

        <h2>{project.title}</h2>

        <p>{project.description}</p>

        <div
          className="project-modal-image"
          onClick={
            project.enableImagePreview
              ? () => setIsImagePreviewOpen(true)
              : undefined
          }
        >
          <Image
            src={project.image.src}
            alt={project.image.alt}
            width={project.image.width}
            height={project.image.height}
          />
        </div>

        {project.technologies && (
          <div className="project-modal-tech">
            {project.technologies.map((technology) => (
              <span key={technology}>{technology}</span>
            ))}
          </div>
        )}

        {project.features && (
          <>
            <h3>FEATURES</h3>

            <ul>
              {project.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </>
        )}

        {project.roles && (
          <>
            <h3>MY ROLE</h3>

            <ul>
              {project.roles.map((role) => (
                <li key={role}>{role}</li>
              ))}
            </ul>
          </>
        )}

        {project.award && (
          <>
            <h3>AWARD</h3>
            <p>{project.award}</p>
          </>
        )}

        {project.links && (
          <div className="project-modal-links">
            {project.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {link.label} →
              </a>
            ))}
          </div>
        )}
      </div>

      {isImagePreviewOpen && (
        <ImagePreview
          image={project.image}
          isClosing={isImagePreviewClosing}
          onClose={closeImagePreview}
        />
      )}
    </div>
  );
}
