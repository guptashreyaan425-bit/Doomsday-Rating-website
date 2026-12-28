import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import ExcelJS from 'exceljs';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

interface ReviewRecord {
  id: string;
  handle: string;
  meta: string;
  rating: number;
  body: string;
  wishlist: string;
  spoiler: boolean;
  cosigns: number;
  tag: string;
  avatarUrl?: string;
  avatarAlt?: string;
  accent: 'green' | 'gold';
  surface: 'metallic' | 'container';
  isUserPost?: boolean;
  createdAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const WORKBOOK_PATH = path.resolve(DATA_DIR, 'reviews.xlsx');
const TEMP_WORKBOOK_PATH = path.resolve(DATA_DIR, 'reviews.tmp.xlsx');
const WORKSHEET_NAME = 'Reviews';
const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

if (
  !WORKBOOK_PATH.startsWith(DATA_DIR + path.sep) ||
  !TEMP_WORKBOOK_PATH.startsWith(DATA_DIR + path.sep)
) {
  throw new Error('Resolved workbook path escaped the data directory.');
}

const SEED_REVIEWS: ReviewRecord[] = [
  {
    id: 'seed-zuri',
    handle: '@zuri_in_latveria',
    meta: '2H AGO // IMAX 70MM',
    rating: 5,
    body: 'The second that brushed steel mask caught the green cloak lighting, my entire IMAX row lost its collective mind. Score goes crazy, pacing never lets up, and Doom actually feels terrifying.',
    wishlist: '10-MINUTE DOOM VS. STRANGE MAGIC DUEL IN SECRET WARS',
    spoiler: false,
    cosigns: 312,
    tag: 'VERIFIED TICKET',
    avatarUrl: '/src/assets/images/avatar_zuri_1798465595739.jpg',
    avatarAlt: "Zuri's avatar",
    accent: 'green',
    surface: 'metallic',
    isUserPost: false,
    createdAt: 1798460000000,
  },
  {
    id: 'seed-kai',
    handle: '@kai_multiverse',
    meta: '4H AGO // DOLBY ATMOS',
    rating: 5,
    body: "Zero filler, pure Latverian aura. The way the Russo brothers framed Doom's throne room felt straight out of Hickman's Secret Wars panels. Easily top 3 MCU theater experiences.",
    wishlist: 'GOD EMPEROR DOOM WHITE SUIT IN THE NEXT POST-CREDITS',
    spoiler: false,
    cosigns: 189,
    tag: 'OPENING NIGHT',
    avatarUrl: '/src/assets/images/avatar_kai_1798465596978.jpg',
    avatarAlt: "Kai's avatar",
    accent: 'gold',
    surface: 'container',
    isUserPost: false,
    createdAt: 1798452800000,
  },
  {
    id: 'seed-nova',
    handle: '@nova_variants',
    meta: '6H AGO // 4DXCHAOS',
    rating: 4,
    body: 'That third-act incursion sequence had my 4DX seat fighting for its life. Knocking one star only because I needed 20 more minutes of Reed Richards and Doom arguing over the multiverse math.',
    wishlist: 'FULL LATVERIA ORIGIN FLASHBACK + DOOMBOT ARMY',
    spoiler: true,
    cosigns: 94,
    tag: '4DX SURVIVOR',
    avatarUrl: '/src/assets/images/avatar_nova_1798465596716.jpg',
    avatarAlt: "Nova's avatar",
    accent: 'green',
    surface: 'metallic',
    isUserPost: false,
    createdAt: 1798445600000,
  },
];

const COLUMNS = [
  { header: 'ID', key: 'id', width: 22 },
  { header: 'Handle', key: 'handle', width: 24 },
  { header: 'Meta', key: 'meta', width: 26 },
  { header: 'Rating', key: 'rating', width: 10 },
  { header: 'Review', key: 'body', width: 64 },
  { header: 'Wishlist', key: 'wishlist', width: 44 },
  { header: 'Spoiler', key: 'spoiler', width: 12 },
  { header: 'Co-signs', key: 'cosigns', width: 12 },
  { header: 'Tag', key: 'tag', width: 18 },
  { header: 'Avatar URL', key: 'avatarUrl', width: 42 },
  { header: 'Avatar Alt', key: 'avatarAlt', width: 22 },
  { header: 'Accent', key: 'accent', width: 10 },
  { header: 'Surface', key: 'surface', width: 12 },
  { header: 'User Post', key: 'isUserPost', width: 12 },
  { header: 'Created At', key: 'createdAt', width: 26 },
] as const;

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const HANDLE_PATTERN = /^@[a-zA-Z0-9._-]{1,31}$/;

/**
 * Neutralizes characters that spreadsheet tools can interpret as formulas.
 */
function safeExcelText(value: string, allowLeadingAt = false): string {
  const cleaned = value.replace(/\r\n/g, ' ').replace(/[\r\n]/g, ' ').trim();
  if (!cleaned) return '';
  const first = cleaned[0];
  if (
    first === '=' ||
    first === '+' ||
    first === '-' ||
    first === '\t' ||
    (!allowLeadingAt && first === '@')
  ) {
    return `'${cleaned}`;
  }
  return cleaned;
}

function unescapeExcelText(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  const str = String(raw);
  if (str.length > 1 && str[0] === "'") {
    const second = str[1];
    if (
      second === '=' ||
      second === '+' ||
      second === '-' ||
      second === '@' ||
      second === '\t'
    ) {
      return str.slice(1);
    }
  }
  return str;
}

function buildWorkbookFromReviews(reviews: ReviewRecord[]): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'DOOMSDAY // VERDICT';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet(WORKSHEET_NAME, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0B4F2E' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.height = 24;

  for (const review of reviews) {
    const row = sheet.addRow({
      id: review.id,
      handle: safeExcelText(review.handle, true),
      meta: safeExcelText(review.meta),
      rating: review.rating,
      body: safeExcelText(review.body),
      wishlist: safeExcelText(review.wishlist),
      spoiler: review.spoiler ? 'TRUE' : 'FALSE',
      cosigns: review.cosigns,
      tag: safeExcelText(review.tag),
      avatarUrl: review.avatarUrl ?? '',
      avatarAlt: review.avatarAlt ? safeExcelText(review.avatarAlt) : '',
      accent: review.accent,
      surface: review.surface,
      isUserPost: review.isUserPost ? 'TRUE' : 'FALSE',
      createdAt: new Date(review.createdAt).toISOString(),
    });
    row.alignment = { vertical: 'top', wrapText: true };
  }

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: COLUMNS.length },
  };

  return workbook;
}

function parseCellBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  const normalized = String(value ?? '')
    .trim()
    .toUpperCase();
  return normalized === 'TRUE' || normalized === 'YES' || normalized === '1';
}

function parseCreatedAt(value: unknown): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = Date.parse(String(value ?? ''));
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function cellValueToPrimitive(value: ExcelJS.CellValue): unknown {
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    if ('text' in value && typeof value.text === 'string') return value.text;
    if ('result' in value) return value.result;
    return '';
  }
  return value;
}

async function writeReviewsToWorkbook(reviews: ReviewRecord[]): Promise<void> {
  await fs.promises.mkdir(DATA_DIR, { recursive: true });
  const workbook = buildWorkbookFromReviews(reviews);
  await workbook.xlsx.writeFile(TEMP_WORKBOOK_PATH);
  await fs.promises.rename(TEMP_WORKBOOK_PATH, WORKBOOK_PATH);
}

async function ensureWorkbookExists(): Promise<void> {
  try {
    await fs.promises.access(WORKBOOK_PATH, fs.constants.F_OK);
  } catch {
    await writeReviewsToWorkbook(SEED_REVIEWS);
  }
}

async function readReviewsFromWorkbook(): Promise<ReviewRecord[]> {
  await ensureWorkbookExists();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(WORKBOOK_PATH);
  const sheet =
    workbook.getWorksheet(WORKSHEET_NAME) ?? workbook.worksheets[0];

  if (!sheet) {
    return [];
  }

  const reviews: ReviewRecord[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;

    const id = unescapeExcelText(cellValueToPrimitive(row.getCell(1).value)).trim();
    if (!id) return;

    const rawRating = Number(cellValueToPrimitive(row.getCell(4).value));
    const rating = Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating)))
      : 5;

    const rawCosigns = Number(cellValueToPrimitive(row.getCell(8).value));
    const cosigns = Number.isFinite(rawCosigns)
      ? Math.max(0, Math.round(rawCosigns))
      : 0;

    const accentRaw = unescapeExcelText(
      cellValueToPrimitive(row.getCell(12).value)
    );
    const surfaceRaw = unescapeExcelText(
      cellValueToPrimitive(row.getCell(13).value)
    );
    const avatarUrl = unescapeExcelText(
      cellValueToPrimitive(row.getCell(10).value)
    ).trim();
    const avatarAlt = unescapeExcelText(
      cellValueToPrimitive(row.getCell(11).value)
    ).trim();

    const record: ReviewRecord = {
      id,
      handle: unescapeExcelText(cellValueToPrimitive(row.getCell(2).value)),
      meta: unescapeExcelText(cellValueToPrimitive(row.getCell(3).value)),
      rating,
      body: unescapeExcelText(cellValueToPrimitive(row.getCell(5).value)),
      wishlist: unescapeExcelText(cellValueToPrimitive(row.getCell(6).value)),
      spoiler: parseCellBoolean(cellValueToPrimitive(row.getCell(7).value)),
      cosigns,
      tag: unescapeExcelText(cellValueToPrimitive(row.getCell(9).value)),
      accent: accentRaw === 'gold' ? 'gold' : 'green',
      surface: surfaceRaw === 'container' ? 'container' : 'metallic',
      isUserPost: parseCellBoolean(cellValueToPrimitive(row.getCell(14).value)),
      createdAt: parseCreatedAt(cellValueToPrimitive(row.getCell(15).value)),
    };

    if (avatarUrl) record.avatarUrl = avatarUrl;
    if (avatarAlt) record.avatarAlt = avatarAlt;

    reviews.push(record);
  });

  reviews.sort((a, b) => b.createdAt - a.createdAt);
  return reviews;
}

async function getWorkbookUpdatedAt(): Promise<string> {
  const stats = await fs.promises.stat(WORKBOOK_PATH);
  return stats.mtime.toISOString();
}

let workbookLock: Promise<void> = Promise.resolve();

function withWorkbookLock<T>(task: () => Promise<T>): Promise<T> {
  const next = workbookLock.then(task, task);
  workbookLock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/reviews', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const payload = await withWorkbookLock(async () => {
        const reviews = await readReviewsFromWorkbook();
        const updatedAt = await getWorkbookUpdatedAt();
        return {
          reviews,
          totalRows: reviews.length,
          fileName: 'reviews.xlsx',
          updatedAt,
        };
      });
      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  router.get('/reviews/export', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const fileBuffer = await withWorkbookLock(async () => {
        await ensureWorkbookExists();
        return fs.promises.readFile(WORKBOOK_PATH);
      });
      res.setHeader('Content-Type', XLSX_MIME);
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="doomsday-reviews.xlsx"'
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      res.send(fileBuffer);
    } catch (err) {
      next(err);
    }
  });

  router.post('/reviews', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = req.body as Record<string, unknown> | undefined;
      if (!input || typeof input !== 'object') {
        res.status(400).json({ error: 'Invalid request body.' });
        return;
      }

      const rawHandle = typeof input.handle === 'string' ? input.handle.trim() : '';
      const formattedHandle = rawHandle
        ? rawHandle.startsWith('@')
          ? rawHandle
          : `@${rawHandle}`
        : '@doom_enjoyer';

      if (!HANDLE_PATTERN.test(formattedHandle)) {
        res.status(400).json({
          error:
            'Handle must be 1-31 letters, numbers, dots, underscores, or hyphens.',
        });
        return;
      }

      const rating = Number(input.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        res.status(400).json({ error: 'Rating must be a whole number from 1 to 5.' });
        return;
      }

      const body = typeof input.body === 'string' ? input.body.trim() : '';
      if (body.length === 0 || body.length > 1000) {
        res
          .status(400)
          .json({ error: 'Review text must be between 1 and 1000 characters.' });
        return;
      }

      const rawWishlist = typeof input.wishlist === 'string' ? input.wishlist.trim() : '';
      if (rawWishlist.length > 240) {
        res
          .status(400)
          .json({ error: 'Wishlist must be 240 characters or fewer.' });
        return;
      }

      const spoiler = Boolean(input.spoiler);

      const newReview: ReviewRecord = {
        id: `user-${crypto.randomUUID().slice(0, 8)}`,
        handle: formattedHandle,
        meta: 'JUST NOW // LIVE VERDICT',
        rating,
        body,
        wishlist: rawWishlist.toUpperCase(),
        spoiler,
        cosigns: 1,
        tag: 'NEW POST',
        accent: 'green',
        surface: 'metallic',
        isUserPost: true,
        createdAt: Date.now(),
      };

      const payload = await withWorkbookLock(async () => {
        const existing = await readReviewsFromWorkbook();
        const updated = [newReview, ...existing];
        await writeReviewsToWorkbook(updated);
        const updatedAt = await getWorkbookUpdatedAt();
        return {
          review: newReview,
          totalRows: updated.length,
          updatedAt,
        };
      });

      res.status(201).json(payload);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/reviews/:id/cosign',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!id || !ID_PATTERN.test(id)) {
          res.status(400).json({ error: 'Invalid review ID.' });
          return;
        }

        const delta = Number((req.body as { delta?: unknown } | undefined)?.delta);
        if (delta !== 1 && delta !== -1) {
          res.status(400).json({ error: 'Delta must be 1 or -1.' });
          return;
        }

        const result = await withWorkbookLock(async () => {
          const existing = await readReviewsFromWorkbook();
          const idx = existing.findIndex((item) => item.id === id);
          if (idx === -1) return null;

          const updatedReview: ReviewRecord = {
            ...existing[idx],
            cosigns: Math.max(0, existing[idx].cosigns + delta),
          };
          const updatedList = [...existing];
          updatedList[idx] = updatedReview;
          await writeReviewsToWorkbook(updatedList);
          const updatedAt = await getWorkbookUpdatedAt();
          return { review: updatedReview, updatedAt };
        });

        if (!result) {
          res.status(404).json({ error: 'Review not found.' });
          return;
        }

        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/reviews/:id',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = req.params.id;
        if (!id || !ID_PATTERN.test(id)) {
          res.status(400).json({ error: 'Invalid review ID.' });
          return;
        }

        const outcome = await withWorkbookLock(async () => {
          const existing = await readReviewsFromWorkbook();
          const target = existing.find((item) => item.id === id);
          if (!target) return { status: 404 as const };
          if (!target.isUserPost) return { status: 403 as const };

          const updatedList = existing.filter((item) => item.id !== id);
          await writeReviewsToWorkbook(updatedList);
          const updatedAt = await getWorkbookUpdatedAt();
          return {
            status: 200 as const,
            totalRows: updatedList.length,
            updatedAt,
          };
        });

        if (outcome.status === 404) {
          res.status(404).json({ error: 'Review not found.' });
          return;
        }
        if (outcome.status === 403) {
          res
            .status(403)
            .json({ error: 'Baseline community verdicts cannot be deleted.' });
          return;
        }

        res.json({
          ok: true,
          id,
          totalRows: outcome.totalRows,
          updatedAt: outcome.updatedAt,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return router;
}

async function startServer(): Promise<void> {
  await withWorkbookLock(async () => {
    await ensureWorkbookExists();
  });

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use('/api', createApiRouter());

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    console.error('[server]', message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DOOMSDAY // VERDICT server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[server] failed to start:', err);
  process.exit(1);
});
