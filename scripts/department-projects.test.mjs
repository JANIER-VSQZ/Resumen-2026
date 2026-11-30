import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { prepareMap } from '../src/geometry.js';
import { buildProjectCatalog, getDepartmentProjects } from '../src/projects.js';

let server, DepartmentProjectsPage, features;
before(async () => {
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: { ignored: ['**/release/**', '**/dist/**'] } } });
  DepartmentProjectsPage = (await server.ssrLoadModule('/src/pages/DepartmentProjectsPage.jsx')).default;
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

test('shared activity details appear only in their first department', () => {
  const catalog = buildProjectCatalog([project('a', 'Proyecto A')]);
  const renderDepartment = department => renderToStaticMarkup(React.createElement(DepartmentProjectsPage, {
    department, projects: getDepartmentProjects(catalog, department), period: '2026', features, onBack: () => {}, onHome: () => {},
  }));
  const primary = renderDepartment('Comayagua');
  assert.match(primary, /Comayagua · Intibucá/);
  assert.match(primary, /OTRO TERRITORIO Proyecto A/);
  assert.doesNotMatch(primary, /ACTIVIDAD Proyecto A/);

  const secondary = renderDepartment('Intibucá');
  assert.match(secondary, /No hay actividades para consultar desde Intibucá/);
  assert.match(secondary, /Volver al mapa/);
  assert.doesNotMatch(secondary, /data-project-detail=/);
});
