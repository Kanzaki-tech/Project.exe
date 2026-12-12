"use client";

import Image from "next/image";
import type { ProjectImage } from "../types/project";

type ImagePreviewProps = {
  image: ProjectImage;
  isClosing: boolean;
  onClose: () => void;
};

export default function ImagePreview({
  image,
  isClosing,
  onClose,
}: ImagePreviewProps) {
  return (
    <div
      className={`image-preview-overlay ${isClosing ? "closing" : ""}`}
      onClick={onClose}
    >
      <button
        type="button"
        className="image-preview-close"
        aria-label="画像を閉じる"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
      >
        ×
      </button>

      <div
        className="image-preview-content"
        onClick={(event) => event.stopPropagation()}
      >
        <Image
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
        />
      </div>
    </div>
  );
}
