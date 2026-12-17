import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = fileURLToPath(new URL('../dist', import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 4173);
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
    const target = resolve(directory, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!target.startsWith(directory + sep) || !(await stat(target)).isFile()) throw new Error('not found');
    response.writeHead(200, { 'content-type': (types[extname(target)] ?? 'application/octet-stream') + '; charset=utf-8' });
    createReadStream(target).pipe(response);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found.');
  }
});

server.listen(port, host, () => console.log(`Open http://${host}:${port}`));
