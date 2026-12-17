import React, { useId } from 'react';
import ProjectInformation from './ProjectInformation';
import ProjectGallery from './ProjectGallery';

export default function ProjectSection({ project, period, location, headingLevel = 3, onOpenPhoto, projectTitleId, showVideo = false }) {
  const id = useId();
  const Heading = 'h' + headingLevel;
  return (
    <article className="project-section" aria-labelledby={id + '-title'} data-project={project.id}>
      <header className="project-heading project-map-heading">
        {projectTitleId && <h2 className="page-title project-nav-title" id={projectTitleId}>{project.name}</h2>}

        <span className="section-marker">Trabajo en territorio · {period}</span>
        <Heading className="project-section-title" id={id + '-title'}>{location}</Heading>
      </header>
      <div className="project-layout">
        <ProjectGallery photos={project.photos} id={id + '-gallery'} onOpenPhoto={onOpenPhoto} />
        <ProjectInformation project={project} id={id + '-info'} />
      </div>

      {showVideo && project.videos?.srcVideo && (
        <section>
          <h2 className='page-title project-nav-title'>Video del proyecto: </h2>
          <section className="video-layout" aria-label={'Video de ' + project.name}>

            <div className="video-container">
              <iframe className="project-video" src={project.videos.srcVideo}
                title={'Video de ' + project.name}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen></iframe>
            </div>
          </section>
        </section>



      )}
    </article>
  );


}
