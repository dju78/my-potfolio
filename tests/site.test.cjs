const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve('_site');
const pages = ['/', '/awards/', '/experience/', '/projects/', '/cv/', '/academic-research/', '/publications/', '/books/', '/policy-contributions/', '/expertise/', '/impact/', '/public-engagement/', '/contact/'];
const html = url => fs.readFileSync(path.join(root, url, 'index.html'), 'utf8');
test('core portfolio routes, navigation and skip targets exist', () => {
  for (const url of pages) {
    const source = html(url);
    assert.ok(/id="main-content"/.test(source), url + " missing skip target");
    assert.ok(/href="#main-content"/.test(source), url + " missing skip link");
    assert.ok(/<h1\b/i.test(source), url + " missing h1");
    assert.ok(/<link[^>]+rel="canonical"/i.test(source), url + " missing canonical");
  }
});
test('homepage local assets and project fragments resolve', () => {
  const source = html('/');
  const targets = [...source.matchAll(/\b(?:href|src)="(\/[^"?#]*)(?:#([^"]+))?"/g)];
  for (const [, url, fragment] of targets) {
    if (url.startsWith('//')) continue;
    const target = path.join(root, url, url.endsWith('/') ? 'index.html' : '');
    assert.ok(fs.existsSync(target), url);
    if (fragment && url.endsWith('/')) assert.ok(html(url).includes('id="' + fragment + '"'), url + '#' + fragment);
  }
});
test('downloadable CV formats and award images exist', () => {
  const pdf = fs.readFileSync(path.join(root, 'Daramola_Joseph_Omoyele_CV.pdf'));
  const docx = fs.readFileSync(path.join(root, 'Daramola_Joseph_Omoyele_CV.docx'));
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.equal(docx.subarray(0, 2).toString(), 'PK');
  for (const name of ['certificate', 'sash']) {
    const source = fs.readFileSync(path.join(root, 'images', 'takete-cultural-ambassador-' + name + '.svg'), 'utf8');
    assert.match(source, /<svg\b/);
    assert.match(source, /data:image\/jpeg;base64,/);
  }
});

test('new Business Intelligence publication is featured without removing the Power BI book', () => {
  for (const route of ['/books/']) {
    const source = html(route);
    assert.match(source, /id="business-intelligence-book"/);
    assert.match(source, /id="power-bi-book"/);
    assert.match(source, /B0HX4MSWHD/);
    assert.match(source, /B0HRCGMWMF/);
    assert.match(source, /979-8155225959/);
    assert.match(source, /556 pages/);
  }
  assert.ok(fs.existsSync(path.join(root, 'images', 'business-intelligence-cover.jpg')));
});

test('publication records use published details and real covers', () => {
  const papers = html('/publications/');
  assert.match(papers, /10\.1007\/s43546-026-01303-5/);
  assert.match(papers, /Segun Emmanuel Kutu/);
  const books = html('/books/');
  assert.match(books, /B0HXRSFTMS/);
  for (const [, src] of books.matchAll(/<img src="(\/images\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(root, src)), src);
  assert.doesNotMatch(books, /hmrc_investigation_handbook_cover|mtd_book_cover/);
});

test('homepage leads with work, and links to books without featuring them', () => {
  const home = html('/');
  assert.doesNotMatch(home, /class="featured-book"/);
  assert.ok(home.indexOf('id="featured"') < home.indexOf('href="/books/">View books'));
});
