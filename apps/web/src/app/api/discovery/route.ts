// POST /api/discovery {url, speed} -> {id, speed}: starts URL discovery. Local testing only.
import { discoveryRequest } from '@webqa/validation';
import { error, json, rateLimited, readBody } from '@/server/http';
import { SERVER } from '@/server/config';
import { start } from '@/server/discovery';

export async function POST(req: Request) {
  if (!SERVER.discoveryEnabled) return error('not found', 404);
  const limited = rateLimited(req, 'fetch');
  if (limited) return limited;
  const body = await readBody(req, discoveryRequest);
  if ('response' in body) return body.response;
  const crawl = start(body.data.url, body.data.speed);
  return json({ id: crawl.id, speed: crawl.speed });
}
