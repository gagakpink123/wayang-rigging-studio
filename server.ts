import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  const runFfmpeg = (args: string[]) =>
    new Promise<void>((resolve, reject) => {
      const ff = spawn('ffmpeg', args);
      let stderr = '';
      ff.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
      });
      ff.on('error', reject);
      ff.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-400)}`));
      });
    });

  // Convert browser recording into CFR MP4 (H.264 + AAC) with synchronized audio/video
  app.post(
    '/api/convert-mp4',
    express.raw({ type: () => true, limit: '120mb' }),
    async (req: Request, res: Response) => {
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        res.status(400).json({ error: 'Video data is empty.' });
        return;
      }

      const fps = Number(req.query.fps) === 30 ? 30 : 60;
      const inputExt = req.query.ext === 'mp4' ? 'mp4' : 'webm';
      const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'angkrek-mp4-'));
      const inputPath = path.join(tmpDir, `input.${inputExt}`);
      const outputPath = path.join(tmpDir, 'output.mp4');

      try {
        await fs.promises.writeFile(inputPath, body);

        try {
          await runFfmpeg([
            '-y',
            '-fflags',
            '+genpts',
            '-i',
            inputPath,
            '-map',
            '0:v:0',
            '-map',
            '0:a:0?',
            '-vf',
            `fps=${fps},scale=trunc(iw/2)*2:trunc(ih/2)*2`,
            '-c:v',
            'libx264',
            '-profile:v',
            'main',
            '-level',
            '4.1',
            '-preset',
            'superfast',
            '-crf',
            '20',
            '-pix_fmt',
            'yuv420p',
            '-r',
            String(fps),
            '-vsync',
            'cfr',
            '-c:a',
            'aac',
            '-profile:a',
            'aac_low',
            '-b:a',
            '128k',
            '-ar',
            '48000',
            '-ac',
            '2',
            '-af',
            'aresample=async=1:first_pts=0',
            '-shortest',
            '-movflags',
            '+faststart',
            outputPath,
          ]);
        } catch (primaryErr) {
          console.warn('Primary conversion failed, retrying with silent audio fallback:', primaryErr);
          await runFfmpeg([
            '-y',
            '-fflags',
            '+genpts',
            '-i',
            inputPath,
            '-f',
            'lavfi',
            '-i',
            'anullsrc=channel_layout=stereo:sample_rate=48000',
            '-map',
            '0:v:0',
            '-map',
            '1:a:0',
            '-vf',
            `fps=${fps},scale=trunc(iw/2)*2:trunc(ih/2)*2`,
            '-c:v',
            'libx264',
            '-profile:v',
            'main',
            '-level',
            '4.1',
            '-preset',
            'superfast',
            '-crf',
            '20',
            '-pix_fmt',
            'yuv420p',
            '-r',
            String(fps),
            '-vsync',
            'cfr',
            '-c:a',
            'aac',
            '-profile:a',
            'aac_low',
            '-b:a',
            '96k',
            '-ar',
            '48000',
            '-ac',
            '2',
            '-shortest',
            '-movflags',
            '+faststart',
            outputPath,
          ]);
        }

        const mp4Buffer = await fs.promises.readFile(outputPath);
        if (mp4Buffer.length < 1024) {
          throw new Error('MP4 output file is too small or corrupt.');
        }
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Disposition', 'attachment; filename="angkrek-puppet.mp4"');
        res.send(mp4Buffer);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to convert video to MP4.';
        console.error('Failed to convert video to MP4:', message);
        res.status(500).json({ error: message });
      } finally {
        await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
      }
    }
  );

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Angkrek Puppet Simulator server running on http://0.0.0.0:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
