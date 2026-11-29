/**
 * Builds a small, fully-readable classics shelf from Standard Ebooks.
 * This gives WORD real long-form text for the reader and vault without
 * bundling any copyrighted web-novel content.
 *
 * Usage: node scripts/build-classics.mjs
 */

import AdmZip from 'adm-zip';
import { load } from 'cheerio';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outFile = path.join(root, 'src', 'data', 'classics.seed.json');

const BOOKS = [
  {
    id: 'classic:the-time-machine',
    title: 'The Time Machine',
    author: 'H. G. Wells',
    year: 1895,
    cover: 'https://covers.openlibrary.org/b/id/9009316-L.jpg',
    description:
      'A Victorian inventor builds a machine that carries him far beyond his own century. What he finds at the end of human history is stranger, and sadder, than he imagined.',
    url: 'https://standardebooks.org/ebooks/h-g-wells/the-time-machine',
    epub: 'https://standardebooks.org/ebooks/h-g-wells/the-time-machine/downloads/h-g-wells_the-time-machine.epub?source=download',
    limit: 10,
  },
  {
    id: 'classic:frankenstein',
    title: 'Frankenstein',
    author: 'Mary Shelley',
    year: 1818,
    cover: 'https://covers.openlibrary.org/b/id/12356249-L.jpg',
    description:
      'A young scientist gives life to a creature assembled from the dead, then abandons it. What follows is a study of ambition, loneliness, and the cost of refusing responsibility.',
    url: 'https://standardebooks.org/ebooks/mary-shelley/frankenstein',
    epub: 'https://standardebooks.org/ebooks/mary-shelley/frankenstein/downloads/mary-shelley_frankenstein.epub?source=download',
    limit: 10,
  },
];

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function toParagraphs($, node) {
  const paragraphs = [];
  $(node)
    .find('p')
    .each((_, element) => {
      const text = $(element).text().replace(/\s+/g, ' ').trim();
      if (text.length > 40) {
        paragraphs.push(text);
      }
    });
  return paragraphs;
}

async function parseEpub(book) {
  const response = await fetch(book.epub, {
    headers: { 'user-agent': 'WORD/0.1 (classics seed builder)' },
  });
  if (!response.ok) {
    throw new Error(`${response.status} downloading ${book.epub}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const zip = new AdmZip(buffer);
  const entries = zip
    .getEntries()
    .filter(entry => /\.xhtml$/i.test(entry.entryName))
    .map(entry => entry.entryName)
    .filter(name => !/toc|titlepage|imprint|colophon|halftitle|uncopyright|introduction|preface|dedication|endnotes|loi|afterword|appendix/i.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/chapter-(\d+)/i)?.[1] ?? 0);
      const nb = Number(b.match(/chapter-(\d+)/i)?.[1] ?? 0);
      return na - nb || a.localeCompare(b);
    });

  const chapters = [];
  for (const name of entries) {
    if (chapters.length >= book.limit) break;
    const xml = zip.readAsText(name);
    const $ = load(xml, { xmlMode: false });
    const heading =
      $('h1').first().text().trim() ||
      $('h2').first().text().trim() ||
      $('h3').first().text().trim() ||
      `Chapter ${chapters.length + 1}`;
    const section = $('section').first().length ? $('section').first() : $('body');
    const paragraphs = toParagraphs($, section);
    if (paragraphs.length < 2) continue;
    const isChapter = /^chapter\b/i.test(heading);
    const isRoman = /^[IVXLCDM]+$/i.test(heading);
    if (!isChapter && !isRoman) continue;
    chapters.push({
      title: isRoman ? `Chapter ${heading}` : heading.replace(/\s+/g, ' '),
      paragraphs,
    });
  }

  return chapters;
}

async function main() {
  const books = [];
  for (const book of BOOKS) {
    console.log(`Fetching ${book.title}…`);
    const chapters = await parseEpub(book);
    console.log(`  ${chapters.length} chapters`);
    books.push({
      id: book.id,
      provider: 'standardebooks',
      providerId: book.id,
      kind: 'classic',
      title: book.title,
      altTitles: [],
      author: book.author,
      description: book.description,
      cover: book.cover,
      genres: ['Classics'],
      tags: ['Public domain', 'Classic literature'],
      year: book.year,
      rating: 4.4,
      votes: 0,
      chapters: chapters.length,
      status: 'Completed',
      completed: true,
      licensed: false,
      publisher: 'Standard Ebooks',
      sourceUrl: book.url,
      lastUpdated: null,
      popularity: 0,
      recommendations: [],
      chapterContent: chapters,
    });
    await sleep(600);
  }

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(
    outFile,
    JSON.stringify({
      version: 1,
      generatedAt: new Date().toISOString(),
      credit: 'Texts from Standard Ebooks (public domain).',
      books,
    }),
  );
  console.log(`Wrote ${books.length} classics to ${path.relative(root, outFile)}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
