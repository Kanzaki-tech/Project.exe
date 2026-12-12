"use client";

import Image from "next/image";
import { useState } from "react";
import { shipporiMincho } from "../fonts";
import { projects } from "../data/projects";
import type { ProjectId } from "../types/project";

import SectionHeading from "./SectionHeading";
import ProjectModal from "./ProjectModal";
import Tags from "./Tags";

export default function Projects() {
  const [selectedProjectId, setSelectedProjectId] =
    useState<ProjectId | null>(null);

  const [isProjectModalClosing, setIsProjectModalClosing] =
    useState(false);

  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId,
  );

  const closeProjectModal = () => {
    if (isProjectModalClosing) return;

    setIsProjectModalClosing(true);

    setTimeout(() => {
      setSelectedProjectId(null);
      setIsProjectModalClosing(false);
    }, 400);
  };

  return (
    <section id="projects" className="section">
      <div className="site-container">
        <SectionHeading
          number="03"
          title="Selected Works"
          subtitle="個人開発・チーム開発の制作実績"
        />

        <div className="works-grid">
          {projects.map((project, index) => (
            <article
              key={project.id}
              className={`work-card reveal ${
                project.id === "calendar" ? "featured" : ""
              }`}
            >
              <button
                type="button"
                className="work-image"
                onClick={() => setSelectedProjectId(project.id)}
                aria-label={`${project.title}の詳細を見る`}
              >
                <Image
                  src={project.image.src}
                  alt={project.image.alt}
                  width={project.image.width}
                  height={project.image.height}
                />

                <span className="image-number">
                  WORK / 0{index + 1}
                </span>
              </button>

              <div className="work-body">
                <p className="eyebrow">{project.date}</p>

                <h3 className={shipporiMincho.className}>
                  {project.title}
                </h3>

                <p className="work-description">
                  {project.summary}
                </p>

                <Tags items={project.technologies ?? []} />

                <div className="work-actions">
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => setSelectedProjectId(project.id)}
                  >
                    詳しく見る ↗
                  </button>

                  {project.links?.map((link) => (
                    <a
                      key={link.href}
                      className="text-link"
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.label} ↗
                    </a>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selectedProject && (
        <ProjectModal
          key={selectedProject.id}
          project={selectedProject}
          isClosing={isProjectModalClosing}
          onClose={closeProjectModal}
        />
      )}
    </section>
  );
}
