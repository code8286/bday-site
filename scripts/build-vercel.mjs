import {
    copyFile,
    cp,
    lstat,
    mkdir,
    readdir,
    realpath,
    rm,
    stat,
    writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteContent } from '../static/js/content-config.js';

const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const prebuilt = process.argv.includes('--prebuilt');
const buildDirectory = prebuilt
    ? path.join(root, '.vercel', 'output')
    : path.join(root, 'dist');
const output = prebuilt ? path.join(buildDirectory, 'static') : buildDirectory;
const mediaDirectories = new Map([
    ['audio', 'audio'],
    ['photos', 'pics'],
    ['static', 'static'],
]);
const pageNames = ['index', 'spine', 'farewell'];

for (const { slug } of siteContent.months) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`Invalid month slug: ${slug}`);
    }
    pageNames.push(`month/${slug}`);
}
if (new Set(pageNames).size !== pageNames.length)
    throw new Error('Duplicate page paths');

const mediaUrls = new Set([
    ...Object.values(siteContent.audio),
    siteContent.finale.audio,
    ...siteContent.months.flatMap(({ audio, photos }) => [
        audio,
        ...photos.map(({ src }) => src),
    ]),
]);
const media = [];
for (const url of mediaUrls) {
    if (!url?.startsWith('/') || url.startsWith('//')) continue;
    const [directory, ...parts] = new URL(url, 'https://local.invalid').pathname
        .slice(1)
        .split('/')
        .map(decodeURIComponent);
    const sourceDirectory = mediaDirectories.get(directory);
    if (
        !sourceDirectory ||
        parts.length === 0 ||
        parts.some(
            (part) =>
                !part || part === '.' || part === '..' || /[/\\:]/.test(part),
        )
    ) {
        throw new Error(`Unsupported asset path: ${url}`);
    }
    let source = path.join(root, sourceDirectory);
    for (const part of parts) {
        if (!(await readdir(source)).includes(part))
            throw new Error(`Missing asset or filename case mismatch: ${url}`);
        source = path.join(source, part);
    }
    if (!(await stat(source)).isFile())
        throw new Error(`Expected a file: ${url}`);
    if (directory !== 'static')
        media.push([source, path.join(output, directory, ...parts)]);
}

const buildParent = path.dirname(buildDirectory);
await mkdir(buildParent, { recursive: true });
if ((await realpath(buildParent)) !== buildParent) {
    throw new Error(
        `Build directory must stay inside the project: ${buildDirectory}`,
    );
}
const previousOutput = await lstat(buildDirectory).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
});
if (previousOutput) {
    if (
        !previousOutput.isDirectory() ||
        (await realpath(buildDirectory)) !== buildDirectory
    ) {
        throw new Error(
            `Build output must be a directory inside the project: ${buildDirectory}`,
        );
    }
    await rm(buildDirectory, { recursive: true });
}
await mkdir(path.join(output, 'month'), { recursive: true });
await cp(path.join(root, 'static'), path.join(output, 'static'), {
    recursive: true,
});
const shell = path.join(root, 'templates', 'index.html');
await Promise.all(
    pageNames.map((page) => copyFile(shell, path.join(output, `${page}.html`))),
);
await Promise.all(
    media.map(async ([source, destination]) => {
        await mkdir(path.dirname(destination), { recursive: true });
        await copyFile(source, destination);
    }),
);
if (prebuilt) {
    const routes = pageNames.map((page) => ({
        src: page === 'index' ? '^/$' : `^/${page}/?$`,
        dest: `/${page}.html`,
    }));
    routes.push({ handle: 'filesystem' });
    await writeFile(
        path.join(buildDirectory, 'config.json'),
        JSON.stringify({ version: 3, routes }, null, 2) + '\n',
    );
}
console.log(
    `Built ${pageNames.length} pages and ${media.length} photo and audio assets in ${path.relative(root, output)}`,
);
