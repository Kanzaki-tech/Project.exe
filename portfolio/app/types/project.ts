export type ProjectId = "calendar" | "hackathon" | "reizouko";

export type ProjectImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type ProjectLink = {
  label: string;
  href: string;
};

export type Project = {
  id: ProjectId;
  date: string;
  label: string;
  title: string;
  summary: string;
  description: string;
  image: ProjectImage;
  animation: "reveal-left" | "reveal-right";

  summaryTechnologies?: string[];
  technologies?: string[];
  features?: string[];
  roles?: string[];
  award?: string;
  links?: ProjectLink[];
  enableImagePreview?: boolean;
};