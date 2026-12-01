import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import type { Book } from '@/data/types';

export interface VaultLocation {
  uri: string;
  name: string;
}

export interface VaultResult {
  saved: number;
  skipped: number;
  folderName: string;
}

const SAF = FileSystem.StorageAccessFramework;

function safeName(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[/\\:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '')
    .slice(0, 72);
}

export function displayNameFromUri(uri: string): string {
  const decoded = decodeURIComponent(uri).replace(/\/$/, '');
  const tail = decoded.split('/').pop() ?? 'Vault';
  return tail.includes(':') ? tail.split(':').pop() || 'Vault' : tail;
}

export async function chooseVault(
  initialUri?: string | null,
): Promise<VaultLocation | null> {
  if (Platform.OS === 'android') {
    const permission =
      await SAF.requestDirectoryPermissionsAsync(initialUri ?? null);
    if (!permission.granted) return null;
    return {
      uri: permission.directoryUri,
      name: displayNameFromUri(permission.directoryUri),
    };
  }

  if (Platform.OS === 'ios') {
    if (!FileSystem.documentDirectory) return null;
    const uri = `${FileSystem.documentDirectory}WORD/`;
    await FileSystem.makeDirectoryAsync(uri, { intermediates: true }).catch(
      () => undefined,
    );
    return { uri, name: 'WORD (On My iPhone)' };
  }

  return { uri: 'browser-downloads', name: 'Browser downloads' };
}

function markdownForChapter(book: Book, index: number): string {
  const chapter = book.chapterContent?.[index];
  if (!chapter) return '';
  const escape = (value: string) => JSON.stringify(value);
  const downloaded = new Date().toISOString();

  return [
    '---',
    `title: ${escape(chapter.title)}`,
    `book: ${escape(book.title)}`,
    `author: ${escape(book.author)}`,
    `chapter: ${index + 1}`,
    `of: ${book.chapterContent?.length ?? 0}`,
    `source: ${escape(book.publisher ?? book.provider)}`,
    `source_url: ${escape(book.sourceUrl ?? '')}`,
    `downloaded: ${escape(downloaded)}`,
    '---',
    '',
    `# ${chapter.title}`,
    '',
    ...chapter.paragraphs.flatMap(paragraph => [paragraph, '']),
  ].join('\n');
}

function fileNameForChapter(book: Book, index: number): string {
  const chapter = book.chapterContent?.[index];
  const number = String(index + 1).padStart(3, '0');
  const title = safeName(chapter?.title ?? `Chapter ${index + 1}`) || `Chapter ${index + 1}`;
  return `${number} - ${title}.md`;
}

async function findChild(
  parentUri: string,
  name: string,
): Promise<string | undefined> {
  const children = await SAF.readDirectoryAsync(parentUri).catch(() => []);
  const target = name.toLowerCase();
  return children.find(child => {
    const decoded = decodeURIComponent(child).replace(/\/$/, '');
    const last = (decoded.split('/').pop() ?? '').split(':').pop() ?? '';
    return last.toLowerCase() === target;
  });
}

async function ensureBookDirectory(
  vaultUri: string,
  bookTitle: string,
): Promise<string> {
  const folder = safeName(bookTitle) || 'Untitled';
  const existing = await findChild(vaultUri, folder);
  if (existing) return existing;
  return SAF.makeDirectoryAsync(vaultUri, folder);
}

function downloadInBrowser(
  filename: string,
  contents: string,
): void {
  const scope = globalThis as unknown as {
    document?: any;
    Blob?: any;
    URL?: any;
  };
  if (!scope.document || !scope.Blob || !scope.URL) return;
  const blob = new scope.Blob([contents], { type: 'text/markdown;charset=utf-8' });
  const url = scope.URL.createObjectURL(blob);
  const anchor = scope.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  scope.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  scope.URL.revokeObjectURL(url);
}

export async function downloadChapters(
  book: Book,
  vault: VaultLocation,
  indexes: number[],
  onProgress?: (done: number, total: number) => void,
): Promise<VaultResult> {
  if (!book.chapterContent?.length) {
    throw new Error('No chapter text is available for this book yet.');
  }

  const folderName = safeName(book.title) || 'Untitled';
  let saved = 0;
  let skipped = 0;

  if (Platform.OS === 'web') {
    for (let position = 0; position < indexes.length; position += 1) {
      const index = indexes[position];
      downloadInBrowser(fileNameForChapter(book, index), markdownForChapter(book, index));
      saved += 1;
      onProgress?.(position + 1, indexes.length);
      await new Promise(resolve => setTimeout(resolve, 180));
    }
    return { saved, skipped, folderName: 'Downloads' };
  }

  let bookDir: string;
  if (Platform.OS === 'android') {
    bookDir = await ensureBookDirectory(vault.uri, book.title);
  } else {
    bookDir = `${vault.uri}${folderName}/`;
    await FileSystem.makeDirectoryAsync(bookDir, { intermediates: true }).catch(
      () => undefined,
    );
  }

  const existing =
    Platform.OS === 'android'
      ? await SAF.readDirectoryAsync(bookDir).catch(() => [])
      : await FileSystem.readDirectoryAsync(bookDir).catch(() => []);

  for (let position = 0; position < indexes.length; position += 1) {
    const index = indexes[position];
    const fileName = fileNameForChapter(book, index);
    const alreadyThere = existing.some(uri => {
      const decoded = decodeURIComponent(uri).replace(/\/$/, '');
      return (decoded.split('/').pop() ?? '').toLowerCase() === fileName.toLowerCase();
    });

    if (alreadyThere) {
      skipped += 1;
      onProgress?.(position + 1, indexes.length);
      continue;
    }

    const contents = markdownForChapter(book, index);

    if (Platform.OS === 'android') {
      const fileUri = await SAF.createFileAsync(
        bookDir,
        fileName,
        'text/markdown',
      );
      await SAF.writeAsStringAsync(fileUri, contents, {
        encoding: FileSystem.EncodingType.UTF8,
      });
    } else {
      await FileSystem.writeAsStringAsync(`${bookDir}${fileName}`, contents, {
        encoding: FileSystem.EncodingType.UTF8,
      });
    }

    saved += 1;
    onProgress?.(position + 1, indexes.length);
  }

  return { saved, skipped, folderName };
}

export interface LiveChapter {
  bookTitle: string;
  author: string;
  chapterTitle: string;
  chapterNumber: number;
  chapterCount?: number;
  paragraphs: string[];
  source: string;
  sourceUrl: string;
}

function markdownForLiveChapter(chapter: LiveChapter): string {
  const escape = (value: string) => JSON.stringify(value);
  return [
    '---',
    `title: ${escape(chapter.chapterTitle)}`,
    `book: ${escape(chapter.bookTitle)}`,
    `author: ${escape(chapter.author)}`,
    `chapter: ${chapter.chapterNumber}`,
    chapter.chapterCount ? `of: ${chapter.chapterCount}` : null,
    `source: ${escape(chapter.source)}`,
    `source_url: ${escape(chapter.sourceUrl)}`,
    `downloaded: ${escape(new Date().toISOString())}`,
    '---',
    '',
    `# ${chapter.chapterTitle}`,
    '',
    ...chapter.paragraphs.flatMap(paragraph => [paragraph, '']),
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}

export async function saveLiveChapter(
  chapter: LiveChapter,
  vault: VaultLocation,
): Promise<{ fileName: string; skipped: boolean }> {
  const fileName = `${String(chapter.chapterNumber).padStart(3, '0')} - ${
    safeName(chapter.chapterTitle) || `Chapter ${chapter.chapterNumber}`
  }.md`;
  const contents = markdownForLiveChapter(chapter);
  const folderName = safeName(chapter.bookTitle) || 'Untitled';

  if (Platform.OS === 'web') {
    downloadInBrowser(fileName, contents);
    return { fileName, skipped: false };
  }

  const bookDir =
    Platform.OS === 'android'
      ? await ensureBookDirectory(vault.uri, chapter.bookTitle)
      : `${vault.uri}${folderName}/`;

  if (Platform.OS !== 'android') {
    await FileSystem.makeDirectoryAsync(bookDir, { intermediates: true }).catch(
      () => undefined,
    );
  }

  const existing =
    Platform.OS === 'android'
      ? await SAF.readDirectoryAsync(bookDir).catch(() => [])
      : await FileSystem.readDirectoryAsync(bookDir).catch(() => []);
  const alreadyThere = existing.some(uri => {
    const decoded = decodeURIComponent(uri).replace(/\/$/, '');
    return (decoded.split('/').pop() ?? '').toLowerCase() === fileName.toLowerCase();
  });
  if (alreadyThere) return { fileName, skipped: true };

  if (Platform.OS === 'android') {
    const fileUri = await SAF.createFileAsync(bookDir, fileName, 'text/markdown');
    await SAF.writeAsStringAsync(fileUri, contents, {
      encoding: FileSystem.EncodingType.UTF8,
    });
  } else {
    await FileSystem.writeAsStringAsync(`${bookDir}${fileName}`, contents, {
      encoding: FileSystem.EncodingType.UTF8,
    });
  }

  return { fileName, skipped: false };
}

export async function saveSingleChapter(
  book: Book,
  index: number,
  vault: VaultLocation,
): Promise<VaultResult> {
  return downloadChapters(book, vault, [index]);
}
