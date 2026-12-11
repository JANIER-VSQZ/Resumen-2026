import React from 'react';
import { Camera } from 'lucide-react';
import GalleryPhoto from '../photos/GalleryPhoto';
import ProjectCarousel from './ProjectCarousel';

export default function ProjectGallery({ photos, id, onOpenPhoto }) {
  const slides = photos.map((photo, position) => (
    <GalleryPhoto
      key={(photo.id || photo.src) + ':' + position}
      photo={photo}
      featured={position === 0}
      onClick={onOpenPhoto ? () => onOpenPhoto(photos, position) : undefined}
    />
  ));

  return (
    <ProjectCarousel id={id} title="Fotografías del proyecto" itemLabel="Fotografía" className="gallery-section" slides={slides} loop autoAdvanceMs={5000} empty={
      <div className="gallery-empty" role="status">
        <Camera size={24} aria-hidden="true" /><strong>Fotografías pendientes de incorporar</strong>
        <p>Las fotografías de este proyecto se mostrarán aquí cuando estén disponibles.</p>
      </div>
    } />
  );
}
