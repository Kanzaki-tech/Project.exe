"use client";

import { Fragment, useState } from "react";

import { shipporiMincho } from "../fonts";
import { projects } from "../data/projects";
import type { ProjectId } from "../types/project";

import ProjectModal from "./ProjectModal";

export default function Projects() {
  const [selectedProjectId, setSelectedProjectId] = useState<ProjectId | null>(
    null,
  );

  const [isProjectModalClosing, setIsProjectModalClosing] = useState(false);

  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId,
  );

  const closeProjectModal = () => {
    setIsProjectModalClosing(true);

    setTimeout(() => {
      setSelectedProjectId(null);
      setIsProjectModalClosing(false);
    }, 400);
  };

  return (
    <section id="projects">
      {selectedProject && (
        <ProjectModal
          key={selectedProject.id}
          project={selectedProject}
          isClosing={isProjectModalClosing}
          onClose={closeProjectModal}
        />
      )}

      <div>
        <p>03 — SELECTED WORKS</p>

        <h2 className={`reveal ${shipporiMincho.className}`}>
          MY
          <br />
          PROJECTS
        </h2>
      </div>

      <div className={shipporiMincho.className}>
        {projects.map((project) => (
          <article key={project.id} className={project.animation}>
            <span>{project.date}</span>

            <h3>{project.title}</h3>

            <p>
              {project.summary.split("\n").map((line, index) => (
                <Fragment key={index}>
                  {index > 0 && <br />}
                  {line}
                </Fragment>
              ))}
            </p>

            {project.summaryTechnologies && (
              <p>{project.summaryTechnologies.join(" / ")}</p>
            )}

            <button
              type="button"
              onClick={() => setSelectedProjectId(project.id)}
            >
              VIEW PROJECT →
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
