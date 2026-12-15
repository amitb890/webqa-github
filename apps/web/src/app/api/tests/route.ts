// POST /api/tests  start a test of one page (Test Now forms)  -> {testable: true, id} | {testable: false, message}
// GET  /api/tests  the Previous Tests list: analyses and tool runs (?q, type, sort, dir, page, size)
import { listArchive } from '@webqa/db';
import { listTestsQuery, startTestRequest, firstError } from '@webqa/validation';
import { error, json, rateLimited, readBody } from '@/server/http';
import { startTest } from '@/server/tests-service';

export async function POST(req: Request) {
  const limited = rateLimited(req, 'fetch');
  if (limited) return limited;
  const body = await readBody(req, startTestRequest);
  if ('response' in body) return body.response;
  return json(await startTest(body.data));
}

export async function GET(req: Request) {
  const query = listTestsQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!query.success) return error(firstError(query.error), 400);
  const { rows, total } = await listArchive(query.data);
  return json({ total, page: query.data.page, size: query.data.size, rows: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) });
}
