import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { prepareMap } from '../src/geometry.js';
import { buildProjectCatalog, getDepartmentProjects } from '../src/projects.js';

let server, DepartmentProjectsPage, MapPage, features;
before(async () => {
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: { ignored: ['**/release/**', '**/dist/**'] } } });
  DepartmentProjectsPage = (await server.ssrLoadModule('/src/pages/DepartmentProjectsPage.jsx')).default;
  MapPage = (await server.ssrLoadModule('/src/pages/MapPage.jsx')).default;
  features = prepareMap(JSON.parse(await readFile(new URL('../src/assets/honduras-departments.json', import.meta.url), 'utf8')));
});
after(async () => { await server?.close(); });

const project = (id, name) => ({
  id, name, verified: true,
  departments: [
    { names: ['Choluteca'], communities: ['Centro'], activities: ['ACTIVIDAD ' + name], achievements: ['LOGRO ' + name], photos: [{ src: '/assets/' + id + '.jpg', description: 'FOTO ' + name }] },
    { names: ['Comayagua', 'Intibucá'], activities: ['OTRO TERRITORIO ' + name], photos: [{ src: '/assets/otro-' + id + '.jpg', description: 'FOTO DE OTRO TERRITORIO ' + name }] },
  ],
});

test('a department shows its own activities and one title per project', () => {
  const catalog = buildProjectCatalog([project('a', 'Proyecto A'), project('b', 'Proyecto B')]);
  const html = renderToStaticMarkup(React.createElement(DepartmentProjectsPage, {
    department: 'Choluteca', projects: getDepartmentProjects(catalog, 'Choluteca'), period: '2026', features,
    thumbnails: { Choluteca: '/assets/mapa-choluteca.jpg' }, onBack: () => {}, onHome: () => {},
  }));
  assert.equal((html.match(/data-project-detail=/g) || []).length, 2);
  assert.equal((html.match(/class="honduras-map"/g) || []).length, 1);
  assert.equal((html.match(/class="gallery-img\b/g) || []).length, 2);
  assert.equal((html.match(/class="page-title project-nav-title"/g) || []).length, 2);
  assert.equal((html.match(/<main\b/g) || []).length, 1);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.equal(html.includes('data-project-link='), false);
  assert.match(html, /class="department-project-filters"/);
  assert.match(html, /Todos los proyectos/);
  for (const name of ['Proyecto A', 'Proyecto B']) {
    for (const label of ['ACTIVIDAD ', 'LOGRO ', 'FOTO ']) assert.ok(html.includes(label + name));
    assert.equal(html.includes('OTRO TERRITORIO ' + name), false);
  }
  const ids = [...html.matchAll(/(?:^|\s)id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'Each project and map needs its own element IDs.');
  const clips = [...html.matchAll(/clip-path="url\(#([^)]+)\)"/g)].map(match => match[1]);
  assert.equal(clips.length, 1);
  for (const clip of clips) assert.ok(ids.includes(clip));
});

test('shared activity details appear in every covered department', () => {
  const catalog = buildProjectCatalog([project('a', 'Proyecto A')]);
  const renderDepartment = department => renderToStaticMarkup(React.createElement(DepartmentProjectsPage, {
    department, projects: getDepartmentProjects(catalog, department), period: '2026', features, onBack: () => {}, onHome: () => {},
  }));
  for (const department of ['Comayagua', 'Intibucá']) {
    const html = renderDepartment(department);
    assert.match(html, /data-project-detail="a"/);
    assert.match(html, /Comayagua · Intibucá/);
    assert.match(html, /OTRO TERRITORIO Proyecto A/);
    assert.doesNotMatch(html, /ACTIVIDAD Proyecto A/);
  }
});

test('project videos render only in the project view', () => {
  const source = project('a', 'Proyecto A');
  source.departments[0].videos = { srcVideo: '/video-del-proyecto' };
  const catalog = buildProjectCatalog([source]);
  const props = { period: '2026', features };
  const html = renderToStaticMarkup(React.createElement(DepartmentProjectsPage, {
    ...props, department: 'Choluteca', projects: getDepartmentProjects(catalog, 'Choluteca'),
  }));
  assert.doesNotMatch(html, /<iframe\b|Video del proyecto/);

  for (const department of [undefined, 'Choluteca']) {
    const detail = renderToStaticMarkup(React.createElement(MapPage, { ...props, project: catalog[0], department }));
    assert.match(detail, /<iframe class="project-video" src="\/video-del-proyecto"/);
  }
});

test('project information pairs activities and achievements in separate cards', () => {
  const source = project('a', 'Proyecto A');
  const territory = source.departments[0];
  territory.summary = 'RESUMEN TERRITORIAL';
  territory.activities.push('SEGUNDA ACTIVIDAD', 'TERCERA ACTIVIDAD');
  territory.achievements.push('SEGUNDO LOGRO', 'TERCER LOGRO');
  territory.photos.push({ src: '/assets/segunda.jpg' });
  const catalog = buildProjectCatalog([source]);
  const html = renderToStaticMarkup(React.createElement(DepartmentProjectsPage, {
    department: 'Choluteca', projects: getDepartmentProjects(catalog, 'Choluteca'), period: '2026', features,
  }));

  const headings = [...html.matchAll(/<h5>([^<]+)<\/h5>/g)].map(match => match[1]);
  assert.deepEqual(headings, ['Resumen', 'Lugares de intervención', 'Actividades', 'Actividades', 'Logros', 'Logros']);
  const lists = [...html.matchAll(/<ol class="project-card-items" start="(\d+)">(.*?)<\/ol>/gs)];
  assert.deepEqual(lists.map(match => Number(match[1])), [1, 3, 1, 3]);
  assert.deepEqual(lists.map(match => [...match[2].matchAll(/<li><p>([^<]+)<\/p><\/li>/g)].map(item => item[1])), [
    ['ACTIVIDAD Proyecto A', 'SEGUNDA ACTIVIDAD'],
    ['TERCERA ACTIVIDAD'],
    ['LOGRO Proyecto A', 'SEGUNDO LOGRO'],
    ['TERCER LOGRO'],
  ]);
  assert.match(html, /RESUMEN TERRITORIAL/);
  assert.match(html, /<li>Centro<\/li>/);
  assert.equal((html.match(/data-carousel-copy="(?:before|after)"/g) || []).length, 2);
  assert.doesNotMatch(html, /aria-label="(?:Pausar|Reanudar) avance automático"/);
  assert.match(html, /aria-label="Fotografía anterior"/);
  assert.match(html, /aria-label="Fotografía siguiente"/);
});
