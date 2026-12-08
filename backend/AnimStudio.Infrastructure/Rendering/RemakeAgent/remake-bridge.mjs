import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

/**
 * Headless Chromium/Edge HTML5 Canvas -> raw RGBA -> FFmpeg encoder bridge
 * used by AnimStudio's local Remake & Delivery Agent. Supports --mode still|video.
 */
function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--') && i + 1 < argv.length) {
      args[k.slice(2)] = argv[++i];
    }
  }
  return args;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function main() {
  const args = parseArgs(process.argv);
  const htmlPath = args.html;
  const scriptPath = args.script;
  const jobPath = args.job;
  const browserPath = args.browser;
  const ffmpegPath = args.ffmpeg || 'ffmpeg';
  const assetsDir = args.assets || '';
  const outPath = args.out;
  const stillMode = args.mode === 'still';
  const audioPath = args.audio || '';
  const crf = args.crf || '19';
  const preset = args.preset || 'veryfast';

  if (!htmlPath || !scriptPath || !jobPath || !browserPath || !outPath) {
    console.error('Usage: node remake-bridge.mjs --html <htmlPath> --script <jsPath> --job <json> --browser <exe> --out <outPath>');
    process.exit(2);
  }

  const jobRaw = fs.readFileSync(jobPath, 'utf8').replace(/^\uFEFF/, '');
  const job = JSON.parse(jobRaw);
  const width = job.width | 0;
  const height = job.height | 0;
  const fps = job.fps || 20;
  const expectedBytes = width * height * 4;
  const htmlBytes = fs.readFileSync(htmlPath);
  const scriptBytes = fs.readFileSync(scriptPath);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  let ffmpegProc = null;
  if (!stillMode) {
    const ffArgs = [
      '-y', '-v', 'error',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${width}x${height}`,
      '-r', String(fps),
      '-i', 'pipe:0',
    ];
    if (audioPath && fs.existsSync(audioPath)) {
      ffArgs.push('-i', audioPath);
    }
    ffArgs.push(
      '-c:v', 'libx264',
      '-preset', preset,
      '-crf', crf,
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart'
    );
    if (audioPath && fs.existsSync(audioPath)) {
      ffArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest');
    }
    ffArgs.push(outPath);

    ffmpegProc = spawn(ffmpegPath, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    ffmpegProc.stderr.on('data', (d) => process.stderr.write(d.toString()));
  }

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'animstudio-remake-'));
  let browserProc = null;
  let server = null;
  let finished = false;
  let framesWritten = 0;
  let lastActivityMs = Date.now();

  const cleanup = () => {
    try { if (browserProc && !browserProc.killed) browserProc.kill('SIGKILL'); } catch {}
    try { server?.close(); } catch {}
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  };

  const watchdog = setInterval(() => {
    if (Date.now() - lastActivityMs > 90_000) {
      console.error(`Remake render watchdog stalled at frame ${framesWritten}`);
      clearInterval(watchdog);
      cleanup();
      process.exit(1);
    }
  }, 5000);

  const writeFfmpeg = (buf) => new Promise((resolve, reject) => {
    if (!ffmpegProc || ffmpegProc.stdin.destroyed) return reject(new Error('ffmpeg stdin closed'));
    const ok = ffmpegProc.stdin.write(buf, (err) => { if (err) reject(err); });
    if (ok) resolve();
    else ffmpegProc.stdin.once('drain', resolve);
  });

  server = http.createServer(async (req, res) => {
    try {
      const urlPath = (req.url || '/').split('?')[0];
      if (req.method === 'GET' && urlPath === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(htmlBytes);
        return;
      }
      if (req.method === 'GET' && urlPath === '/renderer.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(scriptBytes);
        return;
      }
      if (req.method === 'GET' && urlPath === '/job.json') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(jobRaw);
        return;
      }
      if (req.method === 'GET' && urlPath.startsWith('/asset/') && assetsDir) {
        const rawName = decodeURIComponent(urlPath.slice('/asset/'.length));
        const safeName = path.basename(rawName);
        const file = safeName === rawName ? path.join(assetsDir, safeName) : '';
        if (file && fs.existsSync(file)) {
          const ext = path.extname(safeName).toLowerCase();
          const mime = ext === '.png' ? 'image/png' : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'application/octet-stream';
          res.writeHead(200, { 'Content-Type': mime });
          fs.createReadStream(file).pipe(res);
          return;
        }
        res.writeHead(404);
        res.end();
        return;
      }
      if (req.method === 'POST' && urlPath === '/still') {
        const body = await readBody(req);
        fs.writeFileSync(outPath, body);
        finished = true;
        clearInterval(watchdog);
        res.writeHead(204);
        res.end();
        setTimeout(() => { cleanup(); process.exit(0); }, 80);
        return;
      }
      if (req.method === 'POST' && urlPath.startsWith('/frame/')) {
        const body = await readBody(req);
        if (body.length !== expectedBytes) {
          res.writeHead(400);
          res.end(`Expected ${expectedBytes}, got ${body.length}`);
          return;
        }
        await writeFfmpeg(body);
        framesWritten++;
        lastActivityMs = Date.now();
        res.writeHead(204);
        res.end();
        return;
      }
      if (req.method === 'POST' && urlPath === '/done') {
        finished = true;
        clearInterval(watchdog);
        res.writeHead(204);
        res.end();
        if (ffmpegProc) {
          ffmpegProc.stdin.end();
          ffmpegProc.on('close', (code) => {
            cleanup();
            process.exit(code || 0);
          });
        } else {
          cleanup();
          process.exit(0);
        }
        return;
      }
      if (req.method === 'POST' && urlPath === '/error') {
        const msg = (await readBody(req)).toString('utf8');
        clearInterval(watchdog);
        console.error('Remake canvas error:', msg);
        res.writeHead(204);
        res.end();
        cleanup();
        process.exit(1);
        return;
      }
      res.writeHead(404);
      res.end();
    } catch (err) {
      clearInterval(watchdog);
      console.error('Remake bridge error:', err);
      cleanup();
      process.exit(1);
    }
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const browserArgs = [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--force-device-scale-factor=1',
    `--user-data-dir=${profileDir}`,
    `http://127.0.0.1:${port}/`,
  ];
  if (process.platform === 'linux') browserArgs.push('--no-sandbox', '--disable-dev-shm-usage');

  browserProc = spawn(browserPath, browserArgs, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  browserProc.stderr.on('data', (d) => { if (stderr.length < 3000) stderr += d.toString(); });
  browserProc.on('exit', (code) => {
    if (!finished) {
      clearInterval(watchdog);
      console.error(`Browser exited prematurely (code=${code}, frames=${framesWritten}): ${stderr}`);
      cleanup();
      process.exit(1);
    }
  });
}

main().catch((err) => { console.error(err); process.exit(1); });
