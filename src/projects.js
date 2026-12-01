import { hasContent, normalizeProject, orderedPhotos } from './content.js';

function summarizeProject(project, entries) {
  return {
    ...project,
    entries,
    departments: [...new Set(entries.flatMap(entry => entry.departments))].sort((a, b) => a.localeCompare(b, 'es')),
    photos: orderedPhotos(entries.flatMap(entry => entry.project.photos)),
    activityCount: entries.reduce((count, entry) => count + entry.project.activities.length, 0),
  };
}

// Cada proyecto del JSON produce una entrada del menú con sus propios territorios.
export function buildProjectCatalog(projects) {
  return (projects || []).filter(hasContent).map(source => {
    const project = normalizeProject(source);
    const entries = project.departments.map(department => ({
      id: department.id,
      departments: department.names,
      project: { ...department, name: project.name },
    }));
    return summarizeProject(project, entries);
  }).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

// Los filtros se aplican a la misma intervención para conservar su cobertura real.
export function filterProjectCatalog(projects, filters, includeEntry = () => true) {
  return projects.filter(project => !filters.project || project.id === filters.project).map(project => {
    const entries = project.entries.filter(entry => (!filters.axis || entry.project.axis === filters.axis) && includeEntry(entry));
    return summarizeProject(project, entries);
  }).filter(project => project.entries.length);
}

// Cada actividad principal aparece en la ficha del primer departamento de su bloque.
export function getDepartmentProjects(projects, department, filters = {}) {
  return filterProjectCatalog(projects, filters, entry => entry.departments[0] === department);
  /*const entry = project.entries.find(entry => entry.departments.includes(department));
    return summarizeProject(project, [entry]);*/
}
