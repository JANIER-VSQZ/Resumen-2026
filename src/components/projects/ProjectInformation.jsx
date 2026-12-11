import React from 'react';
import { ClipboardList, FileText, MapPin, Trophy } from 'lucide-react';
import ProjectCarousel from './ProjectCarousel';

function InformationCard({ icon: Icon, title, children, className = '' }) {
  return (
    <article className={`project-card ${className}`}>
      <div className="project-card-icon" aria-hidden="true"><Icon size={23} /></div>
      <h5>{title}</h5>
      {children}
    </article>
  );
}

function groupInformationCards(items, { icon, title, className }) {
  const cards = [];
  for (let start = 0; start < items.length; start += 2) {
    cards.push(
      <InformationCard key={`${className}-${start}`} icon={icon} title={title} className={className}>
        <ol className="project-card-items" start={start + 1}>
          {items.slice(start, start + 2).map((item, index) => (
            <li key={start + index}><p>{item}</p></li>
          ))}
        </ol>
      </InformationCard>,
    );
  }
  return cards;
}

export default function ProjectInformation({ project, id }) {
  const slides = [
    <InformationCard key="summary" icon={FileText} title="Resumen">
      {project.axis && <p className="project-card-axis">{project.axis}</p>}
      <p>{project.summary || 'Resumen pendiente de incorporar.'}</p>
    </InformationCard>,
    <InformationCard key="places" icon={MapPin} title="Lugares de intervención">
      {project.communities.length ? (
        <ul className="project-card-places">
          {project.communities.map((name, index) => <li key={index}>{name}</li>)}
        </ul>
      ) : <p>Lugares pendientes de incorporar.</p>}
    </InformationCard>,
    ...groupInformationCards(project.activities, { icon: ClipboardList, title: 'Actividades', className: 'project-card-activity' }),
    ...groupInformationCards(project.achievements, { icon: Trophy, title: 'Logros', className: 'project-card-achievement' }),
  ];

  return <ProjectCarousel id={id} title="Información del proyecto" itemLabel="Tarjeta" className="project-info" slides={slides} />;
}
