import AdmZip from 'adm-zip';
import { load } from 'cheerio';

const url = 'https://standardebooks.org/ebooks/h-g-wells/the-time-machine/downloads/h-g-wells_the-time-machine.epub?source=download';
const r = await fetch(url, { headers: { 'user-agent': 'WORD/0.1' } });
const zip = new AdmZip(Buffer.from(await r.arrayBuffer()));
for (const entry of zip.getEntries().filter(e => /\.xhtml$/i.test(e.entryName))) {
  const $ = load(zip.readAsText(entry.entryName));
  const heading = $('h1,h2,h3').first().text().trim();
  const paragraphs = $('p').length;
  console.log(entry.entryName, '|', heading.slice(0, 60), '|', paragraphs);
}
