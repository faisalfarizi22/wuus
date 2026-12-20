// Isolated integration check: real local Postgres + a simulated Supabase HTTP
// adapter + the actual Next.js API. No production keys, databases or accounts.
import assert from 'node:assert/strict';
import { createServer, request as httpRequest } from 'node:http';
import { spawn, execFile } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

const database = new PGlite();
const ownerId = '0b2e3106-11fd-470b-96f9-52953565b9df';
const mockSegments = new Map();
const mockImports = new Map();
const optedOut = new Set(['optout@example.com']);
let importReady = false;
const mockBroadcasts = new Map();
let testSends = 0;
let legacySends = 0;
let directUnavailable = false;
const directSends = new Map();
const base = 'http://127.0.0.1:3110';
let storageFailure = false;
let tableRequests = 0;
let app;
let appOutput = '';
const results = [];
const reply = (response, value, status = 200) => {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(value));
};
const mock = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/auth/v1/user') {
      const token = request.headers.authorization;
      const id = token === 'Bearer qa-owner-token' ? ownerId : token === 'Bearer qa-other-token' ? 'd3acdbd7-60bc-4308-8de6-5b099b0d30fe' : null;
      return id ? reply(response, { id, aud: 'authenticated', role: 'authenticated', email: 'qa@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() })
        : reply(response, { message: 'Invalid token', code: 'bad_jwt' }, 401);
    }
    let body = '';
    for await (const chunk of request) body += chunk.toString();
    if (url.pathname.startsWith('/resend/')) {
      assert.equal(request.headers.authorization, 'Bearer qa-broadcast-key');
      if (url.pathname === '/resend/segments') {
        throw new Error('No campaign should create a segment.');
      }
      if (url.pathname === '/resend/contacts/imports') {
        const data = await new Request(url, { method: 'POST', headers: { 'Content-Type': request.headers['content-type'] }, body }).formData();
        const [{ id: segment }] = JSON.parse(data.get('segments'));
        assert.ok(mockSegments.has(segment));
        assert.equal(data.get('on_conflict'), 'upsert');
        assert.deepEqual(JSON.parse(data.get('column_map')), { email: 'email' });
        const [header, ...uploaded] = (await data.get('file').text()).split('\r\n');
        assert.equal(header, 'email');
        const contacts = uploaded.map(value => {
          const email = value.slice(1, -1);
          return { id: randomUUID(), email, unsubscribed: optedOut.has(email) };
        });
        mockSegments.set(segment, contacts);
        const id = randomUUID();
        mockImports.set(id, { id, counts: { failed: 0 } });
        return reply(response, { id }, 201);
      }
      if (url.pathname.startsWith('/resend/contacts/imports/')) {
        const job = mockImports.get(url.pathname.split('/').at(-1));
        assert.ok(job);
        return reply(response, { ...job, status: importReady ? 'completed' : 'in_progress' });
      }
      if (url.pathname === '/resend/contacts') {
        const segment = url.searchParams.get('segment_id');
        const data = segment ? mockSegments.get(segment) : [...optedOut].map(email => ({ id: randomUUID(), email, unsubscribed: true }));
        assert.ok(data);
        return reply(response, { data, has_more: false });
      }
      if (url.pathname === '/resend/suppressions') {
        return reply(response, { data: [{ id: randomUUID(), email: 'bounced@example.com' }], has_more: false });
      }
      if (url.pathname === '/resend/emails') {
        const input = JSON.parse(body);
        if (input.to[0] !== 'owner-test@example.com') {
          assert.equal(input.to.length, 1);
          const key = request.headers['idempotency-key'];
          assert.match(key, /^wuus-campaign\//);
          assert.ok(!directSends.has(key));
          assert.match(input.headers['List-Unsubscribe'], /^<https:\/\/webuntukusaha\.com\/api\/campaigns\/unsubscribe\//);
          assert.equal(input.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
          assert.ok(!input.html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'));
          if (directUnavailable) return reply(response, { name: 'rate_limit_exceeded' }, 429);
          directSends.set(key, input);
          return input.to[0] === 'unknown@example.com' ? reply(response, {}, 503) : reply(response, { id: randomUUID() });
        }
        assert.deepEqual(input.to, ['owner-test@example.com']);
        assert.ok(request.headers['idempotency-key']);
        assert.ok(input.html.includes('href="https://webuntukusaha.com/contoh"'));
        assert.ok(!input.html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'));
        testSends++;
        return reply(response, { id: randomUUID() });
      }
      if (url.pathname === '/resend/broadcasts') {
        const input = JSON.parse(body);
        assert.equal(input.send, undefined);
        assert.ok(mockSegments.has(input.segment_id));
        assert.ok(input.html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'));
        const id = randomUUID();
        mockBroadcasts.set(id, { ...input, id, status: 'draft' });
        return reply(response, { id });
      }
      const [id, action] = url.pathname.slice('/resend/broadcasts/'.length).split('/');
      const draft = mockBroadcasts.get(id);
      if (!draft) return reply(response, {}, 404);
      if (action === 'recipients') {
        assert.equal(url.searchParams.get('type'), 'delivered');
        return reply(response, { data: [{ id: 'first-page', email: 'subscriber@example.com' }], has_more: false });
      }
      if (action === 'send') {
        legacySends++;
        draft.status = 'sent';
        return reply(response, { id });
      }
      return reply(response, draft);
    }
    assert.equal(request.headers.apikey, 'qa-service-key');
    if (storageFailure) return reply(response, { message: 'Synthetic unavailable storage' }, 503);
    if (url.pathname === '/rest/v1/wuus_email_campaigns') {
      const id = url.searchParams.get('id')?.replace(/^eq\./, '') ?? null;
      const version = url.searchParams.get('version')?.replace(/^eq\./, '') ?? null;
      if (request.method === 'GET') {
        const result = await database.query('SELECT * FROM public.wuus_email_campaigns WHERE ($1::uuid IS NULL OR id=$1) ORDER BY updated_at DESC', [id]);
        return reply(response, result.rows);
      }
      const values = JSON.parse(body);
      if (request.method === 'POST') {
        const saved = await database.query('INSERT INTO public.wuus_email_campaigns(id,content,actor_id,csv_count,csv_recipients) VALUES($1,$2::jsonb,$3,$4,$5) RETURNING *', [values.id, JSON.stringify(values.content), values.actor_id, values.csv_count ?? null, values.csv_recipients ?? null]);
        return reply(response, saved.rows[0], 201);
      }
      const columns = ['content','status','version','provider_id','provider_status','provider_segment_id','provider_from','provider_content','recipient_count','csv_count','csv_recipients','csv_consent','provider_import_id','actor_id','updated_at'];
      const changes = columns.filter(key => Object.hasOwn(values, key));
      const bindings = changes.map(key => ['content', 'provider_content', 'csv_consent'].includes(key) && values[key] ? JSON.stringify(values[key]) : values[key]);
      const result = await database.query(`UPDATE public.wuus_email_campaigns SET ${changes.map((key, i) => key + '= $' + (i + 3)).join(', ')}
        WHERE id=$1 AND ($2::int IS NULL OR version=$2) AND ($${bindings.length + 3}::text IS NULL OR status=$${bindings.length + 3}) RETURNING *`, [id, version, ...bindings, url.searchParams.get('status')?.replace(/^eq\./, '') ?? null]);
      return reply(response, result.rows);
    }
    if (url.pathname === '/rest/v1/wuus_campaign_deliveries') {
      if (request.method === 'GET') {
        assert.equal(url.searchParams.get('select'), 'email,status');
        const result = await database.query('SELECT email,status FROM public.wuus_campaign_deliveries WHERE campaign_id=$1 ORDER BY email',
          [url.searchParams.get('campaign_id').slice(3)]);
        return reply(response, result.rows);
      }
      const values = JSON.parse(body);
      await database.query(`UPDATE public.wuus_campaign_deliveries SET status=$1,provider_email_id=$2,updated_at=$3 WHERE id=$4 AND status=$5`, [
        values.status, values.provider_email_id, values.updated_at, url.searchParams.get('id').slice(3), url.searchParams.get('status').slice(3),
      ]);
      response.writeHead(204);
      return response.end();
    }
    if (url.pathname.startsWith('/rest/v1/rpc/wuus_campaign_') ||
        url.pathname === '/rest/v1/rpc/wuus_queue_campaign' || url.pathname === '/rest/v1/rpc/wuus_claim_campaign_deliveries') {
      const input = JSON.parse(body);
      const name = url.pathname.split('/').at(-1);
      if (name === 'wuus_queue_campaign') {
        const { rows: [row] } = await database.query('SELECT public.wuus_queue_campaign($1,$2,$3,$4,$5,$6) AS value', [
          input.p_id, input.p_version, input.p_owner, input.p_recipients, input.p_consent, input.p_payload,
        ]);
        return reply(response, row.value);
      }
      if (name === 'wuus_claim_campaign_deliveries') {
        return reply(response, (await database.query('SELECT * FROM public.wuus_claim_campaign_deliveries($1)', [input.p_id])).rows);
      }
      if (name === 'wuus_campaign_blocked_addresses') {
        const { rows } = await database.query('SELECT public.wuus_campaign_blocked_addresses($1) AS email', [input.p_emails]);
        return reply(response, rows.map(row => row.email));
      }
      if (name === 'wuus_campaign_delivery_summary') {
        const { rows: [row] } = await database.query('SELECT public.wuus_campaign_delivery_summary($1) AS value', [input.p_id]);
        return reply(response, row.value);
      }
      if (name === 'wuus_campaign_sales_summary') {
        const { rows: [row] } = await database.query('SELECT public.wuus_campaign_sales_summary($1) AS value', [input.p_id]);
        return reply(response, row.value);
      }
      if (name === 'wuus_campaign_unsubscribe') {
        const { rows: [row] } = await database.query('SELECT public.wuus_campaign_unsubscribe($1,$2) AS value', [input.p_token, input.p_apply]);
        return reply(response, row.value);
      }
      throw new Error('Unexpected campaign function in local mock.');
    }
    if (url.pathname === '/rest/v1/rpc/submit_wuus_inquiry') {
      const input = JSON.parse(body);
      const result = await database.query('SELECT public.submit_wuus_inquiry($1::uuid,$2::text,$3::jsonb) AS outcome', [input.p_request_id, input.p_network_key, JSON.stringify(input.p_payload)]);
      return reply(response, result.rows[0].outcome);
    }
    if (url.pathname === '/rest/v1/rpc/wuus_sales_summary') {
      const result = await database.query('SELECT * FROM public.wuus_sales_summary()');
      return reply(response, result.rows);
    }
    if (url.pathname === '/rest/v1/rpc/wuus_dashboard_summary') {
      const result = await database.query('SELECT public.wuus_dashboard_summary($1) AS summary', [JSON.parse(body).p_today]);
      return reply(response, result.rows[0].summary);
    }
    if (url.pathname === '/rest/v1/wuus_chat_conversations' && request.method === 'HEAD') {
      const result = await database.query("SELECT count(*) AS total FROM public.wuus_chat_conversations WHERE version > 0 AND status = 'waiting' AND resolved_at IS NULL");
      response.writeHead(200, { 'Content-Range': `0-0/${result.rows[0].total}` });
      response.end();
      return;
    }
    if (url.pathname === '/rest/v1/wuus_chat_conversations') {
      const id = url.searchParams.get('id')?.replace(/^eq\./, '') ?? null;
      if (request.method === 'PATCH') {
        const version = url.searchParams.get('version')?.replace(/^eq\./, '');
        const result = await database.query('UPDATE public.wuus_chat_conversations SET resolved_at=$1 WHERE id=$2 AND version=$3 RETURNING resolved_at', [
          JSON.parse(body).resolved_at, id, version,
        ]);
        return reply(response, result.rows);
      }
      const result = await database.query('SELECT * FROM public.wuus_chat_conversations WHERE ($1::uuid IS NULL OR id=$1)', [id]);
      return reply(response, result.rows);
    }
    if (url.pathname === '/rest/v1/rpc/admin_read_wuus_chat') {
      const result = await database.query('SELECT public.admin_read_wuus_chat($1::uuid) AS thread', [JSON.parse(body).p_conversation_id]);
      return reply(response, result.rows[0].thread);
    }
    if (url.pathname === '/rest/v1/wuus_inquiry_notifications' && request.method === 'HEAD') {
      tableRequests++;
      const status = url.searchParams.get('status')?.replace(/^eq\./,'');
      const result = await database.query('SELECT count(*)::int as total FROM public.wuus_inquiry_notifications WHERE status=$1',[status]);
      response.writeHead(200, {'Content-Range': `0-0/${result.rows[0].total}`});response.end();return;
    }
    if (url.pathname === '/rest/v1/wuus_dashboard_contacts') {
      tableRequests++;
      const predicates = [];
      const values = [];
      for (const field of ['is_test', 'is_website', 'pipeline_stage', 'search_text', 'created_at', 'follow_up_on', 'review_on', 'status', 'email_campaign_id']) {
        for (const filter of url.searchParams.getAll(field)) {
          if (filter === 'not.in.(closed,completed)' && field === 'pipeline_stage') {
            predicates.push("pipeline_stage NOT IN ('closed','completed')");
            continue;
          }
          const [operator, ...parts] = filter.split('.');
          const sqlOperator = { eq: '=', neq: '<>', ilike: 'ILIKE', gte: '>=', gt: '>', lte: '<=' }[operator];
          assert.ok(sqlOperator, operator);
          values.push(parts.join('.'));
          predicates.push(`${field} ${sqlOperator} $${values.length}`);
        }
      }
      const clause = predicates.length ? 'WHERE ' + predicates.join(' AND ') : '';
      const sort = url.searchParams.get('order')?.startsWith('created_at.asc') ? 'ASC' : 'DESC';
      const count = await database.query(`SELECT count(*) AS total FROM public.wuus_dashboard_contacts ${clause}`, values);
      const result = await database.query(`SELECT *, dashboard_intake AS intake FROM public.wuus_dashboard_contacts ${clause}
        ORDER BY created_at ${sort},id ${sort} LIMIT $${values.length + 1} OFFSET $${values.length + 2}`, [
        ...values, Number(url.searchParams.get('limit') ?? 100), Number(url.searchParams.get('offset') ?? 0),
      ]);
      const total = count.rows[0].total;
      response.setHeader('Content-Range', result.rows.length ? `0-${result.rows.length - 1}/${total}` : `*/${total}`);
      return reply(response, result.rows);
    }
    if (url.pathname === '/rest/v1/hospitality_inquiries') {
      tableRequests++;
      if (request.method === 'GET') {
        const filters = url.searchParams.get('or') ?? '';
        const webOnly = filters.includes('source.neq.manual');
        const stageFilter = filters.includes('sales_stage.eq.intake') ? 'open' : filters.includes('sales_stage.neq.intake') ? 'handled' : 'all';
        const offset=Number(url.searchParams.get('offset')??0),limit=Number(url.searchParams.get('limit')??101);
        const matchId = url.searchParams.get('id')?.replace(/^eq\./, '') ?? null;
        const matchVersion = url.searchParams.get('sales_version')?.replace(/^eq\./, '') ?? null;
        const requestId = url.searchParams.get('request_id')?.replace(/^eq\./, '') ?? null;
        const contactEmail = url.searchParams.get('email')?.replace(/^ilike\./, '') ?? null;
        const businessName = url.searchParams.get('hotel_name')?.replace(/^eq\./, '') ?? null;
        const result = await database.query(`SELECT id,request_id,hotel_name,website_url,contact_name,email,notes,status,created_at,source,request_type,consent_at,consent_version,
          sales_record,sales_version,sales_stage,request_payload->'intake' AS intake
          FROM public.hospitality_inquiries
          WHERE ($3::bigint IS NULL OR id=$3) AND ($4::int IS NULL OR sales_version=$4)
            AND (NOT $5::boolean OR source IS DISTINCT FROM 'manual')
            AND ($6='all' OR ($6='open')=(coalesce(sales_stage,case when status='archived' then 'closed' else 'intake' end)='intake'))
            AND ($7::uuid IS NULL OR request_id=$7)
            AND ($8::text IS NULL OR email ILIKE $8) AND ($9::text IS NULL OR hotel_name=$9)
          ORDER BY created_at DESC,id DESC LIMIT $1 OFFSET $2`,[limit,offset,matchId,matchVersion,webOnly,stageFilter,requestId,contactEmail,businessName]);
        if (request.headers.prefer?.includes('count=exact')) {
          response.setHeader('Content-Range', result.rows.length ? `0-${result.rows.length - 1}/${result.rows.length}` : '*/0');
        }
        return reply(response, result.rows);
      }
      if (request.method === 'POST') {
        const value = JSON.parse(body);
        const rows = await database.query(`INSERT INTO public.hospitality_inquiries
          (hotel_name, contact_name, email, notes, request_id, website_url, source, sales_record)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb) ON CONFLICT (request_id) DO NOTHING RETURNING *`, [
          value.hotel_name, value.contact_name, value.email, value.notes, value.request_id, value.website_url, value.source, JSON.stringify(value.sales_record),
        ]);
        if (!rows.rows.length) return reply(response, { code: '23505', message: 'Already saved' }, 409);
        return reply(response, rows.rows[0], 201);
      }
      if (request.method === 'PATCH') {
        const input = JSON.parse(body);
        const id = url.searchParams.get('id')?.replace(/^eq\./, '');
        if (input.sales_record) {
          const version = url.searchParams.get('sales_version')?.replace(/^eq\./, '');
          const result = await database.query(`UPDATE public.hospitality_inquiries
            SET sales_stage=$1,sales_record=$2::jsonb,sales_version=$3,status=coalesce($6,status),
              hotel_name=coalesce($7,hotel_name),contact_name=coalesce($8,contact_name),email=coalesce($9,email)
            WHERE id=$4 AND sales_version=$5 RETURNING *, request_payload->'intake' AS intake`,[
              input.sales_stage, JSON.stringify(input.sales_record), input.sales_version, id, version, input.status ?? null,
              input.hotel_name ?? null, input.contact_name ?? null, input.email ?? null,
            ]);
          return reply(response, result.rows);
        }
        const result = await database.query('UPDATE public.hospitality_inquiries SET status=$1 WHERE id=$2 RETURNING id,status', [input.status, id]);
        return reply(response, result.rows);
      }
    }
    reply(response, { message: 'Unknown QA endpoint' }, 404);
  } catch { reply(response, { message: 'QA adapter failed' }, 500); }
});

async function call(path, method, body, token, expected) {
  const response = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json', Origin: base, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(30_000),
  });
  const result = await response.json();
  assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(result)}`);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  results.push(`${method} ${path} → ${expected}`);
  return result;
}

try {
  await database.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;');
  await database.exec(await readFile(new URL('../supabase/migrations/202610070001_secure_inquiries.sql', import.meta.url), 'utf8'));
  await database.exec(await readFile(new URL('../supabase/migrations/202610070002_inquiry_notifications.sql', import.meta.url), 'utf8'));
  await database.exec(await readFile(new URL('../supabase/migrations/202610070003_retire_score_tracking.sql', import.meta.url), 'utf8'));
  await database.exec(await readFile(new URL('../supabase/manual/04-sales-workspace.sql', import.meta.url), 'utf8'));
  await database.exec(await readFile(new URL('../supabase/manual/07-email-campaigns.sql', import.meta.url), 'utf8'));
  await database.exec(await readFile(new URL('../supabase/migrations/202610190001_website_chat.sql', import.meta.url), 'utf8'));
  await database.exec(await readFile(new URL('../supabase/manual/08-dashboard-review.sql', import.meta.url), 'utf8'));
  const directMigration = await readFile(new URL('../supabase/manual/09-email-campaign-delivery.sql', import.meta.url), 'utf8');
  await database.exec(directMigration);
  await database.exec(directMigration);
  const trackingMigration = await readFile(new URL('../supabase/manual/10-campaign-sales-tracking.sql', import.meta.url), 'utf8');
  await database.exec(trackingMigration);
  await database.exec(trackingMigration);
  await database.exec('SET ROLE authenticated');
  await assert.rejects(database.query('SELECT id FROM public.wuus_email_campaigns'), /permission denied/);
  await assert.rejects(database.query('SELECT id FROM public.wuus_campaign_deliveries'), /permission denied/);
  await assert.rejects(database.query("SELECT public.wuus_campaign_unsubscribe(gen_random_uuid(), true)"), /permission denied/);
  await assert.rejects(database.query("SELECT public.wuus_campaign_sales_summary(gen_random_uuid())"), /permission denied/);
  await assert.rejects(database.query('SELECT id FROM public.wuus_dashboard_contacts'), /permission denied/);
  await assert.rejects(database.query("SELECT public.wuus_dashboard_summary('2026-12-20')"), /permission denied/);
  await database.exec('RESET ROLE');
  await new Promise(resolve => mock.listen(0, '127.0.0.1', resolve));
  const mockUrl = `http://127.0.0.1:${mock.address().port}`;
  const preload = 'data:text/javascript,' + encodeURIComponent(`
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      const url = String(input);
      if (url.startsWith('https://api.resend.com/')) return originalFetch(${JSON.stringify(mockUrl + '/resend/')} + url.slice('https://api.resend.com/'.length), init);
      return originalFetch(input, init);
    };
  `);
  app = spawn(process.execPath, ['--import', preload, 'node_modules/next/dist/bin/next', 'dev', '--port', '3110', '--hostname', '127.0.0.1'], {
    cwd: process.cwd(), windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1',
      NEXT_PUBLIC_SUPABASE_URL: mockUrl, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'qa-anon-key',
      SUPABASE_SERVICE_ROLE_KEY: 'qa-service-key', WUUS_ADMIN_USER_IDS: ownerId,
      WUUS_RATE_LIMIT_SECRET: 'local-qa-secret-never-use-in-production-32',
      WUUS_ALLOWED_ORIGINS: base, VERCEL: '0',
      RESEND_API_Key: 'qa-broadcast-key', WUUS_NOTIFICATION_FROM: '', CRON_SECRET: 'local-qa-cron-secret-never-use-in-production',
      WUUS_RESEND_BROADCAST_KEY: '',
      WUUS_CAMPAIGN_FROM: 'hallo@webuntukusaha.com', WUUS_CAMPAIGN_ADDRESS: 'Alamat usaha sintetis, Jakarta',
      WUUS_CAMPAIGN_SEND_ENABLED: 'true',
      WUUS_OWNER_EMAIL: 'owner-test@example.com',
    },
  });
  app.stdout.on('data', chunk => { appOutput = (appOutput + chunk.toString()).slice(-6000); });
  app.stderr.on('data', chunk => { appOutput = (appOutput + chunk.toString()).slice(-6000); });
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (app.exitCode !== null) throw new Error('QA app exited before ready.');
    try { ready = (await fetch(base + '/api/admin/inquiries', { signal: AbortSignal.timeout(1000) })).status === 401; }
    catch { /* local startup */ }
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert.ok(ready, 'QA app did not start; ensure no other next dev runs in this repository.');
  const redirect=await new Promise((resolve,reject)=>{
    const req=httpRequest(base+'/hospitality?source=qa',{headers:{Host:'www.webuntukusaha.com'}},response=>{response.resume();resolve({status:response.statusCode,location:response.headers.location});});
    req.on('error',reject);req.setTimeout(10_000,()=>req.destroy(new Error('Redirect test timed out')));req.end();
  });
  assert.equal(redirect.status,308);assert.equal(redirect.location,'https://webuntukusaha.com/hospitality?source=qa');
  results.push('www Host → apex 308 with path and query preserved (local configuration)');
  const payload = {
    requestId: randomUUID(), hotelName: 'WUUS QA ONLY', websiteUrl: 'example.com', contactName: 'QA Owner',
    email: 'qa@example.com', notes: 'Synthetic only', source: 'review', requestType: 'review', consent: true, companyWebsite: '',
  };
  assert.equal((await call('/api/inquiries', 'POST', payload, null, 201)).received, true);
  assert.equal((await call('/api/inquiries', 'POST', payload, null, 200)).received, true);
  await call('/api/inquiries', 'POST', { ...payload, notes: 'Changed retry' }, null, 409);
  const list = await call('/api/admin/inquiries', 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(list.inquiries.length, 1);
  assert.ok(list.inquiries[0].consent_at);
  assert.equal(list.inquiries[0].consent_version, '2026-10-07');
  assert.equal(list.inquiries[0].website_url, 'https://example.com/');
  const readsBeforeDenied = tableRequests;
  await call('/api/admin/session', 'GET', undefined, null, 401);
  await call('/api/admin/session', 'GET', undefined, 'qa-other-token', 403);
  assert.deepEqual(await call('/api/admin/session', 'GET', undefined, 'qa-owner-token', 200), { verified: true });
  await call('/api/admin/inquiries', 'GET', undefined, null, 401);
  await call('/api/admin/inquiries', 'GET', undefined, 'forged-token', 401);
  await call('/api/admin/inquiries', 'GET', undefined, 'qa-other-token', 403);
  await call('/api/admin/inquiries', 'PATCH', { id: String(list.inquiries[0].id), status: 'won' }, 'qa-other-token', 403);
  assert.equal(tableRequests, readsBeforeDenied, 'Denied identity reached the inquiry table.');
  const chatRedirect = await fetch(base + '/admin/chat', { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
  assert.equal(chatRedirect.status, 307);
  assert.equal(chatRedirect.headers.get('location'), '/admin?tab=inbox');
  results.push('GET /admin/chat → unified dashboard inbox');
  const archiveRedirect = await fetch(base + '/admin/inquiries', { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
  assert.equal(archiveRedirect.status, 307);
  assert.equal(archiveRedirect.headers.get('location'), '/admin?tab=archive');
  results.push('GET /admin/inquiries → unified dashboard archive');
  await call('/api/admin/notifications','GET',undefined,null,401);
  await call('/api/admin/notifications','POST',undefined,'qa-other-token',403);
  await call('/api/cron/notifications','GET',undefined,'forged-token',401);
  assert.equal(tableRequests,readsBeforeDenied,'Denied notification identity reached storage.');
  const health=await call('/api/admin/notifications','GET',undefined,'qa-owner-token',200);
  assert.equal(health.configured,false);assert.equal(health.counts.pending,0);
  assert.equal((await call('/api/admin/notifications','POST',undefined,'qa-owner-token',200)).configured,false);
  assert.equal((await call('/api/cron/notifications','GET',undefined,'local-qa-cron-secret-never-use-in-production',200)).paused,true);
  await call('/api/admin/inquiries', 'PATCH', { id: String(list.inquiries[0].id), status: 'won' }, 'qa-owner-token', 200);
  assert.equal((await database.query('SELECT status FROM public.hospitality_inquiries')).rows[0].status, 'won');
  await call('/api/admin/inquiries', 'PATCH', { id: String(list.inquiries[0].id), status: 'paid' }, 'qa-owner-token', 400);
  await call('/api/admin/inquiries', 'PATCH', { id: '999999', status: 'won' }, 'qa-owner-token', 404);
  storageFailure = true;
  await call('/api/inquiries', 'POST', { ...payload, requestId: randomUUID() }, null, 503);
  await call('/api/admin/inquiries', 'PATCH', { id: String(list.inquiries[0].id), status: 'new' }, 'qa-owner-token', 503);
  storageFailure = false;
  await call('/api/inquiries', 'POST', { ...payload, requestId: randomUUID(), source: 'hospitality', requestType: 'proposal' }, null, 201);
  const contact = { source: 'umkm', contactName: 'Synthetic QA', consent: true, companyWebsite: '' };
  for (const [intake, email, requestType] of [
    [{ mode: 'solution', situation: 'Pesanan melalui chat', problem: 'Status sulit dipantau', goal: 'Daftar pesanan terpusat', whatsapp: '0812 0000 0000' }, '', 'solution'],
    [{ mode: 'quote', packageId: 'tumbuh', message: 'Katalog usaha', whatsapp: '', budget: 'Rp2 juta', attribution: { source: 'qa', campaign: 'uji-form' } }, 'QA@example.com', 'proposal'],
    [{ mode: 'general', message: 'Apakah bisa pakai domain sendiri?', whatsapp: '' }, 'qa@example.com', 'general'],
  ]) {
    const requestId = randomUUID();
    const submission = { ...contact, requestId, email, intake };
    assert.equal((await call('/api/inquiries', 'POST', submission, null, 201)).requestId, requestId);
    assert.equal((await call('/api/inquiries', 'POST', submission, null, 200)).requestId, requestId);
    const { rows: [saved] } = await database.query("SELECT email, website_url, notes, request_type, request_payload->'intake' AS intake, sales_version FROM public.hospitality_inquiries WHERE request_id=$1", [requestId]);
    assert.equal(saved.request_type, requestType);
    assert.equal(saved.email, email.toLowerCase());
    assert.equal(saved.website_url, '');
    assert.equal(saved.sales_version, 0);
    assert.equal(saved.intake.mode, intake.mode);
    if (intake.mode === 'solution') {
      assert.equal(saved.intake.whatsapp, '+6281200000000');
      assert.ok(saved.notes.includes(intake.problem));
    }
    if (intake.mode === 'quote') {
      assert.ok(saved.notes.includes('Paket: Pro'));
      assert.equal(saved.intake.budget, 'Rp2 juta');
      assert.deepEqual(saved.intake.attribution, { source: 'qa', campaign: 'uji-form' });
    }
    if (intake.mode === 'general') assert.ok(saved.notes.includes(intake.message));
  }
  await call('/api/inquiries', 'POST', { ...contact, requestId: randomUUID(), email: '', intake: { mode: 'general', whatsapp: '', message: 'No contact' } }, null, 400);
  await call('/api/inquiries', 'POST', { ...contact, requestId: randomUUID(), email: 'qa@example.com', intake: { mode: 'general', whatsapp: '0812 0000 0000', message: 'Two channels' } }, null, 400);
  const dashboard = await call('/api/admin/clients', 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(dashboard.count, 5);
  const overview = await call('/api/admin/summary', 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(overview.inquiries, 5);
  assert.deepEqual(dashboard.clients.flatMap(client => client.intake ? [client.intake.mode] : []).sort(), ['general', 'quote', 'solution']);
  assert.equal(dashboard.clients.find(client => client.intake?.mode === 'solution')?.intake.whatsapp, '+6281200000000');
  const clientReads = tableRequests;
  await call('/api/admin/clients', 'GET', undefined, 'qa-other-token', 403);
  assert.equal(tableRequests, clientReads);
  let project = dashboard.clients.find(client => client.intake?.mode === 'solution');
  const openQueue = '/api/admin/clients?view=inquiries&status=open';
  assert.equal((await call(openQueue, 'GET', undefined, 'qa-owner-token', 200)).count, 5);
  const reviewDate = new Date(Date.now() + 31 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const defer = { id: String(project.id), version: project.sales_version, action: 'deferInquiry' };
  const deferred = await call('/api/admin/clients', 'PATCH', { ...defer, reviewOn: reviewDate }, 'qa-owner-token', 200);
  assert.equal(deferred.client.sales_record.reviewOn, reviewDate);
  assert.equal((await call('/api/admin/summary', 'GET', undefined, 'qa-owner-token', 200)).inquiries, 4);
  const scheduled = await call('/api/admin/clients?view=inquiries&status=scheduled', 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(scheduled.count, 1);
  assert.equal(scheduled.clients[0].id, project.id);
  const restored = await call('/api/admin/clients', 'PATCH', { ...defer, version: deferred.client.sales_version, reviewOn: '' }, 'qa-owner-token', 200);
  project = restored.client;
  assert.equal((await call(openQueue, 'GET', undefined, 'qa-owner-token', 200)).count, 5);
  const review = { id: String(project.id), version: project.sales_version, action: 'reviewInquiry' };
  await call('/api/admin/clients', 'PATCH', review, 'qa-other-token', 403);
  project = (await call('/api/admin/clients', 'PATCH', review, 'qa-owner-token', 200)).client;
  assert.equal(project.sales_stage, 'discovery');
  assert.equal(project.sales_record.problem, 'Status sulit dipantau');
  assert.equal((await call(openQueue, 'GET', undefined, 'qa-owner-token', 200)).count, 4);
  assert.equal((await call('/api/admin/clients?view=inquiries&status=handled', 'GET', undefined, 'qa-owner-token', 200)).clients[0].id, project.id);
  const recordLink = await call('/api/admin/clients?id=' + project.id, 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(recordLink.client.sales_stage, 'discovery');
  const allArchive = await call('/api/admin/inquiries?view=archive', 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(allArchive.inquiries.find(row => row.id === project.id).pipeline_stage, 'discovery');
  const date = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const docEntry = { ref: 'BUKTI-QA', on: date, notes: 'Catatan sintetis' };
  const saveDoc = async (action, data, status = 200, token = 'qa-owner-token') => {
    const result = await call('/api/admin/clients', 'PATCH', { id: String(project.id), version: project.sales_version, action, data }, token, status);
    if (status === 200) {
      assert.equal(result.client.sales_version, project.sales_version + 1);
      project = result.client;
    }
    return result;
  };
  const draft = {
    ref: 'PROP-QA', title: 'Sistem pesanan', context: 'Ringkasan kebutuhan sintetis', scope: '',
    exclusions: '', schedule: '', total: '', currency: 'IDR',
  };
  await saveDoc('saveProposal', draft, 403, 'qa-other-token');
  await saveDoc('signSkp', docEntry, 409);
  const parallelDraft = { id: String(project.id), version: project.sales_version, action: 'saveProposal', data: draft };
  const parallel = await Promise.all([1, 2].map(() => fetch(base + '/api/admin/clients', {
    method: 'PATCH', headers: { Authorization: 'Bearer qa-owner-token', 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify(parallelDraft), signal: AbortSignal.timeout(30_000),
  })));
  assert.deepEqual(parallel.map(response => response.status).sort(), [200, 409]);
  const parallelResults = await Promise.all(parallel.map(response => response.json()));
  const savedDraft = parallelResults.find(result => result.client)?.client;
  assert.equal(savedDraft?.sales_version, project.sales_version + 1);
  project = savedDraft;
  results.push('Concurrent draft saves → one saved, one version conflict');
  await saveDoc('approveProposal', undefined, 400);
  await saveDoc('saveProposal', { ...draft, scope: 'Daftar dan status pesanan', schedule: '7 hari kerja', total: '1199001' });
  await saveDoc('approveProposal');
  const firstApproved = project.sales_record.workflow.proposal;
  await saveDoc('saveProposal', { ...draft, title: 'Diubah setelah disetujui' }, 409);
  await saveDoc('reopenProposal');
  await saveDoc('signSkp', docEntry, 409);
  await saveDoc('approveProposal');
  assert.deepEqual(project.sales_record.workflow.approvals[0].proposal, firstApproved);
  assert.equal(project.sales_record.workflow.approvals[0].ownerId, ownerId);
  await saveDoc('acceptProposal', docEntry);
  await saveDoc('issueDeposit', { ...docEntry, due: date }, 409);
  await saveDoc('signSkp', docEntry);
  await saveDoc('issueDeposit', { ...docEntry, ref: 'INV-QA-DP', due: date });
  await saveDoc('signBap', docEntry, 409);
  await saveDoc('payDeposit', docEntry);
  await saveDoc('signBap', docEntry);
  await saveDoc('issueFinal', { ...docEntry, ref: 'INV-QA-DP', due: date }, 400);
  await saveDoc('issueFinal', { ...docEntry, ref: 'INV-QA-FINAL', due: date });
  await saveDoc('payFinal', docEntry);
  assert.equal(project.sales_stage, 'completed');
  const confirmedWorkflow = project.sales_record.workflow;
  await call('/api/admin/clients', 'PATCH', {
    id: String(project.id), version: project.sales_version - 1, action: 'payFinal', data: docEntry,
  }, 'qa-owner-token', 409);
  const updated = await call('/api/admin/clients', 'PATCH', {
    id: String(project.id), version: project.sales_version, stage: 'intake',
    sales: { situation: 'Catatan baru', problem: '', implication: '', need: '', strategy: '', nextStep: '', workflow: {} },
  }, 'qa-owner-token', 200);
  assert.equal(updated.client.sales_stage, 'completed');
  assert.equal(updated.client.sales_record.situation, 'Catatan baru');
  assert.deepEqual(updated.client.sales_record.workflow, confirmedWorkflow);
  const refreshed = await call('/api/admin/clients?stage=completed', 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(refreshed.count, 1);
  const quote = dashboard.clients.find(client => client.intake?.mode === 'quote');
  const prospect = await call('/api/admin/clients', 'PATCH', {
    id: String(quote.id), version: quote.sales_version, stage: 'intake', followUpOn: date,
    identity: { name: quote.hotel_name, contact: 'Kontak diperbarui', email: quote.email },
    contact: { whatsapp: '0812 3456 7890', channel: 'Formulir website', service: 'Katalog', budget: 'Rp2 juta' },
    sales: Object.fromEntries(['situation','problem','implication','need','strategy','nextStep','proposalRef','skpSignedOn','dpInvoiceRef','dpPaidOn','bapSignedOn','finalInvoiceRef','finalPaidOn'].map(key => [key, ''])),
  }, 'qa-owner-token', 200);
  assert.equal(prospect.client.sales_record.contact.whatsapp, '+6281234567890');
  assert.equal(prospect.client.contact_name, 'Kontak diperbarui');
  assert.equal((await call('/api/admin/clients?followUp=due', 'GET', undefined, 'qa-owner-token', 200)).count, 1);
  const closed = await call('/api/admin/clients', 'PATCH', {
    id: String(quote.id), version: prospect.client.sales_version, action: 'closeInquiry',
  }, 'qa-owner-token', 200);
  assert.equal(closed.client.sales_stage, 'closed');
  assert.equal((await call('/api/admin/clients?followUp=due', 'GET', undefined, 'qa-owner-token', 200)).count, 0);
  const campaignApi = '/api/admin/campaigns';
  const campaignContent = {
    name: 'Contoh QA', subject: 'Contoh website', preview: 'Pratinjau', title: 'Website usaha',
    body: 'Isi draf <b>aman</b>.', button: 'Lihat contoh', destination: 'https://webuntukusaha.com/contoh', showExample: false,
  };
  await call(campaignApi, 'GET', undefined, null, 401);
  await call(campaignApi, 'GET', undefined, 'qa-other-token', 403);
  const csvTemplate = await fetch(base + '/templates/penerima-wuus.csv', { signal: AbortSignal.timeout(10_000) });
  assert.equal(csvTemplate.status, 200);
  assert.equal((await csvTemplate.text()).trim(), 'Email');
  results.push('Campaign CSV template → one Email column, no sample recipients');
  const initialId = randomUUID();
  await call(campaignApi, 'POST', { action: 'save', id: initialId, version: 0, content: { ...campaignContent, destination: 'https://example.com/' } }, 'qa-owner-token', 400);
  let campaign = (await call(campaignApi, 'POST', { action: 'save', id: initialId, version: 0, content: campaignContent }, 'qa-owner-token', 201)).campaign;
  const campaignAction = async (action, expected, extra = {}) => {
    const result = await call(campaignApi, 'POST', { id: campaign.id, version: campaign.version, action, ...extra }, 'qa-owner-token', expected);
    if (result.campaign) campaign = result.campaign;
    return result;
  };
  await campaignAction('test', 200, { to: 'external@example.com' });
  assert.equal(testSends, 1);
  await campaignAction('send', 409);
  await campaignAction('sendDirect', 409);
  const csv = '\uFEFFName;Email;unsubscribed\r\n"Nama; Uji"; SUBSCRIBER@example.com;false\r\nUji;subscriber@example.com;\r\nSalah;not-an-email;\r\nBerhenti;stopped@example.com;yes\r\nOptout;optout@example.com;\r\n';
  const inspected = await campaignAction('inspectCsv', 200, { csv });
  assert.deepEqual(inspected.csv, {
    recipients: ['optout@example.com', 'subscriber@example.com'], invalid: 1, duplicates: 1, unsubscribed: 1,
  });
  const editorialContent = {
    ...campaignContent, layout: 'introduction-v1', lead: 'Bantu pelanggan menemukan usaha Anda.', showExample: true,
    button: 'Diskusikan kebutuhan website', destination: 'https://webuntukusaha.com/inquiries?jenis=solution', showcaseLink: true,
    offer: { price: 'Rp1.199.000', details: 'DP 50%. Pemeliharaan bulan pertama sudah termasuk.' },
  };
  const directCsv = csv + 'Blocked;bounced@example.com;\r\nUnknown;unknown@example.com;\r\n';
  await campaignAction('save', 200, { content: editorialContent, csv: directCsv });
  assert.deepEqual(campaign.content, editorialContent);
  assert.equal(campaign.csv_count, 4);
  const reviewCampaign = async () => (await call(campaignApi + '?view=audience&id=' + campaign.id, 'GET', undefined, 'qa-owner-token', 200)).audience;
  const audience = await reviewCampaign();
  assert.deepEqual(audience.recipients, ['subscriber@example.com', 'unknown@example.com']);
  assert.equal(audience.excluded, 2);
  await campaignAction('sendDirect', 400);
  const confirmSend = { confirmation: 'SEND_WUUS_SUBSCRIBERS', consent: true, consentSource: 'Formulir sintetis',
    count: audience.count, audienceFingerprint: audience.fingerprint };
  optedOut.add('subscriber@example.com');
  await campaignAction('sendDirect', 409, confirmSend);
  assert.equal(directSends.size, 0);
  optedOut.delete('subscriber@example.com');

  const confirmedAttempt = { id: campaign.id, version: campaign.version, action: 'sendDirect', ...confirmSend };
  directUnavailable = true;
  const campaignRace = await Promise.all([1, 2].map(() => fetch(base + campaignApi, {
    method: 'POST', headers: { Authorization: 'Bearer qa-owner-token', 'Content-Type': 'application/json' },
    body: JSON.stringify(confirmedAttempt), signal: AbortSignal.timeout(40_000),
  })));
  assert.deepEqual(campaignRace.map(response => response.status).sort(), [200, 409]);
  const [confirmed] = await Promise.all(campaignRace.sort((a, b) => a.status - b.status).map(response => response.json()));
  assert.equal(confirmed.campaign.status, 'sending');
  assert.equal(confirmed.delivery.queued, 2);
  assert.equal(confirmed.deferred, true);
  assert.equal(directSends.size, 0);
  assert.equal(mockSegments.size, 0);
  campaign = confirmed.campaign;
  directUnavailable = false;
  const completed = await campaignAction('processDirect', 200);
  assert.equal(campaign.status, 'submitted');
  assert.deepEqual(completed.delivery, { queued: 0, processing: 0, accepted: 1, failed: 0, blocked: 0, uncertain: 1 });
  await campaignAction('processDirect', 409);
  assert.equal(directSends.size, 2);
  const directMessage = [...directSends.values()].find(email => email.to[0] === 'subscriber@example.com');
  assert.match(directMessage.html, /images\/email\/ruang-kayu\.jpg/);
  assert.match(directMessage.html, /&lt;b&gt;aman&lt;\/b&gt;/);
  assert.match(directMessage.html, /Rp1\.199\.000/);
  assert.match(directMessage.text, /DP 50%/);
  assert.ok(directMessage.html.includes('https://webuntukusaha.com/inquiries?jenis=solution&amp;utm_source=wuus&amp;utm_medium=email&amp;utm_campaign=' + campaign.id));
  assert.match(directMessage.html, /href="https:\/\/webuntukusaha\.com\/contoh"/);
  assert.ok(directMessage.text.includes('utm_campaign=' + campaign.id));
  const trackingCampaignId = campaign.id;
  assert.ok(directMessage.text.includes('Alamat usaha sintetis, Jakarta'));
  const unsubscribeURL = new URL(directMessage.headers['List-Unsubscribe'].slice(1, -1));
  assert.equal((await fetch(base + unsubscribeURL.pathname)).status, 200);
  assert.equal((await database.query('SELECT count(*)::int AS total FROM public.wuus_campaign_optouts')).rows[0].total, 0);
  assert.equal((await fetch(base + unsubscribeURL.pathname, { method: 'POST', body: 'List-Unsubscribe=One-Click' })).status, 200);
  assert.equal((await fetch(base + unsubscribeURL.pathname, { method: 'POST' })).status, 200);
  assert.equal((await database.query('SELECT count(*)::int AS total FROM public.wuus_campaign_optouts')).rows[0].total, 1);
  assert.deepEqual((await call(campaignApi + '?view=delivery&id=' + campaign.id, 'GET', undefined, 'qa-owner-token', 200)).delivery, completed.delivery);
  assert.deepEqual((await call(campaignApi + '?view=delivery&details=1&id=' + campaign.id, 'GET', undefined, 'qa-owner-token', 200)).receipts, [
    { email: 'subscriber@example.com', status: 'accepted' }, { email: 'unknown@example.com', status: 'uncertain' },
  ]);
  assert.deepEqual((await call(campaignApi + '?view=csv&id=' + campaign.id, 'GET', undefined, 'qa-owner-token', 200)).recipients, []);
  results.push('Direct campaign → no segment, consent and suppression checks, no duplicates, retry of throttled queue and one-click opt-out');

  campaign = (await call(campaignApi, 'POST', { id: randomUUID(), action: 'save', version: 0, content: campaignContent, csv }, 'qa-owner-token', 201)).campaign;
  assert.equal((await reviewCampaign()).count, 0);
  const legacyId = randomUUID();
  const legacyProviderId = randomUUID();
  mockBroadcasts.set(legacyProviderId, { id: legacyProviderId, status: 'sent' });
  await database.query("INSERT INTO public.wuus_email_campaigns(id, content, actor_id, provider_id, status) VALUES($1, $2, $3, $4, 'submitted')",
    [legacyId, campaignContent, ownerId, legacyProviderId]);
  const reportResponse = await call(campaignApi + '?view=report&event=delivered&id=' + legacyId, 'GET', undefined, 'qa-owner-token', 200);
  assert.deepEqual(reportResponse, { count: 1, hasMore: false, next: null });
  results.push('Existing Broadcast receipt remains available alongside direct-delivery history');

  const pendingLegacy = randomUUID();
  const legacySegment = randomUUID();
  const pendingProvider = randomUUID();
  const legacyPayload = {
    name: 'Legacy prepared', from: 'WUUS <hallo@webuntukusaha.com>', subject: campaignContent.subject,
    segment_id: legacySegment, reply_to: ['hallo@webuntukusaha.com'], preview_text: campaignContent.preview, html: '<p>Legacy receipt</p>',
  };
  mockSegments.set(legacySegment, [{ id: randomUUID(), email: 'subscriber@example.com', unsubscribed: false }]);
  mockBroadcasts.set(pendingProvider, { ...legacyPayload, id: pendingProvider, status: 'draft' });
  await database.query(`INSERT INTO public.wuus_email_campaigns
    (id, content, actor_id, provider_id, provider_segment_id, provider_content, provider_from, status, csv_recipients)
    VALUES ($1,$2,$3,$4,$5,$6,$7,'prepared',$8)`,
  [pendingLegacy, campaignContent, ownerId, pendingProvider, legacySegment, legacyPayload, legacyPayload.from, ['subscriber@example.com']]);
  await call(campaignApi + '?view=audience&id=' + pendingLegacy, 'GET', undefined, 'qa-owner-token', 409);
  assert.equal(legacySends, 0);
  results.push('Legacy prepared Broadcast cannot review a recipient who opted out in WUUS');
  await call('/api/inquiries', 'POST', { ...payload, requestId: randomUUID() }, null, 429);
  assert.equal((await database.query('SELECT count(*)::int AS total FROM public.hospitality_inquiries')).rows[0].total, 5);
  assert.equal((await database.query('SELECT count(*)::int AS total FROM public.wuus_inquiry_notifications')).rows[0].total,0);
  await call('/api/admin/inquiries?page=-1','GET',undefined,'qa-owner-token',400);
  assert.equal((await call('/api/admin/inquiries?page=1','GET',undefined,'qa-owner-token',200)).inquiries.length,0);
  // More than the previous 500-row cutoff must remain reachable to the owner.
  await database.exec("INSERT INTO public.hospitality_inquiries(hotel_name,website_url,contact_name,email) SELECT 'Paging QA '||n,'https://example.com','QA','qa@example.com' FROM generate_series(1,501) n");
  const firstPage=await call('/api/admin/inquiries?page=0','GET',undefined,'qa-owner-token',200);
  const lastPage=await call('/api/admin/inquiries?page=5','GET',undefined,'qa-owner-token',200);
  assert.equal(firstPage.inquiries.length,100);assert.equal(firstPage.hasMore,true);
  assert.equal(lastPage.inquiries.length,6);assert.equal(lastPage.hasMore,false);
  assert.equal(new Set([...firstPage.inquiries,...lastPage.inquiries].map(row=>row.id)).size,106);
  const search = await call('/api/admin/clients?q=Paging%20QA%20123', 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(search.count, 1);
  assert.equal(search.clients[0].hotel_name, 'Paging QA 123');
  assert.equal((await call('/api/admin/inquiries?view=archive&q=Paging%20QA%20123', 'GET', undefined, 'qa-owner-token', 200)).count, 1);
  const conversationId = randomUUID();
  await database.query("INSERT INTO public.wuus_chat_conversations(id,version,status) VALUES ($1,1,'waiting')", [conversationId]);
  const chatContact = { action: 'saveContact', conversationId, name: 'Chat QA', contact: 'QA Visitor', email: 'visitor@example.com', notes: 'Konteks sintetis' };
  await call('/api/admin/chat', 'POST', chatContact, 'qa-other-token', 403);
  const linked = await call('/api/admin/chat', 'POST', chatContact, 'qa-owner-token', 201);
  assert.equal((await call('/api/admin/chat', 'POST', chatContact, 'qa-owner-token', 200)).clientId, linked.clientId);
  assert.equal((await call('/api/admin/chat?id=' + conversationId, 'GET', undefined, 'qa-owner-token', 200)).clientId, linked.clientId);
  await call('/api/admin/chat', 'POST', { action: 'resolve', conversationId, expectedVersion: 1, resolved: true }, 'qa-owner-token', 200);
  assert.equal((await call('/api/admin/summary', 'GET', undefined, 'qa-owner-token', 200)).waitingChat, 0);
  await database.query("UPDATE public.wuus_chat_conversations SET version=2,status='waiting' WHERE id=$1", [conversationId]);
  assert.equal((await call('/api/admin/chat?id=' + conversationId, 'GET', undefined, 'qa-owner-token', 200)).conversation.resolved_at, null);
  assert.equal((await call('/api/admin/summary', 'GET', undefined, 'qa-owner-token', 200)).waitingChat, 1);
  await database.query("UPDATE public.hospitality_inquiries SET sales_record=sales_record || '{\"isTest\":true}'::jsonb WHERE id=$1", [linked.clientId]);
  assert.equal((await call('/api/admin/clients?q=Chat%20QA', 'GET', undefined, 'qa-owner-token', 200)).count, 0);
  assert.equal((await call('/api/admin/clients?q=Chat%20QA&test=true', 'GET', undefined, 'qa-owner-token', 200)).count, 1);
  const manual = { name: 'Manual QA', contact: 'Kontak QA', email: 'manual@example.com', notes: '', requestId: randomUUID() };
  await call('/api/admin/clients', 'POST', manual, 'qa-owner-token', 201);
  await call('/api/admin/clients', 'POST', { ...manual, requestId: randomUUID() }, 'qa-owner-token', 409);
  const campaignReportPath = campaignApi + '?view=sales&id=' + trackingCampaignId;
  const reportSales = async () => (await call(campaignReportPath, 'GET', undefined, 'qa-owner-token', 200)).sales;
  assert.deepEqual(await reportSales(), { accepted: 1, responses: 0, closed: 0, depositPaid: 0 });
  const websiteResponse = randomUUID();
  await database.exec("UPDATE wuus_private.inquiry_rate_limits SET window_start = now() - interval '16 minutes'");
  await call('/api/inquiries', 'POST', { ...contact, requestId: websiteResponse, email: 'campaign-form@example.com',
    intake: { mode: 'general', message: 'Tertarik membahas website usaha.', whatsapp: '',
      attribution: { source: 'wuus', medium: 'email', campaign: trackingCampaignId } },
  }, null, 201);
  let responseContact = (await call('/api/admin/clients', 'POST', { ...manual, email: 'campaign-reply@example.com', requestId: randomUUID(), campaignId: trackingCampaignId }, 'qa-owner-token', 201)).client;
  assert.equal(responseContact.sales_record.campaignId, trackingCampaignId);
  const campaignClients = await call('/api/admin/clients?campaign=' + trackingCampaignId, 'GET', undefined, 'qa-owner-token', 200);
  assert.equal(campaignClients.count, 2);
  assert.ok(campaignClients.clients.some(item => item.request_id === websiteResponse));
  const campaignMilestone = async (action, data = {}) => {
    responseContact = (await call('/api/admin/clients', 'PATCH',
      { action, id: String(responseContact.id), version: responseContact.sales_version, data }, 'qa-owner-token', 200)).client;
  };
  await campaignMilestone('saveProposal', { ref: 'PROP-CAMPAIGN', title: 'Website contoh', context: 'Kebutuhan website', scope: 'Website profil', exclusions: '', schedule: 'Dua minggu', currency: 'IDR', total: '1200000' });
  await campaignMilestone('approveProposal');
  assert.deepEqual(await reportSales(), { accepted: 1, responses: 2, closed: 0, depositPaid: 0 });
  await campaignMilestone('acceptProposal', docEntry);
  assert.deepEqual(await reportSales(), { accepted: 1, responses: 2, closed: 1, depositPaid: 0 });
  await campaignMilestone('signSkp', docEntry);
  await campaignMilestone('issueDeposit', { ...docEntry, due: docEntry.on });
  await campaignMilestone('payDeposit', docEntry);
  assert.deepEqual(await reportSales(), { accepted: 1, responses: 2, closed: 1, depositPaid: 1 });
  const formContact = campaignClients.clients.find(item => item.request_id === websiteResponse);
  const emptyNotes = Object.fromEntries(['situation','problem','implication','need','strategy','nextStep','proposalRef','skpSignedOn','dpInvoiceRef','dpPaidOn','bapSignedOn','finalInvoiceRef','finalPaidOn'].map(key => [key, '']));
  await call('/api/admin/clients', 'PATCH', { id: String(formContact.id), version: formContact.sales_version, stage: 'intake', sales: emptyNotes, campaignId: '' }, 'qa-owner-token', 200);
  assert.equal((await reportSales()).responses, 1);
  await database.query("UPDATE public.hospitality_inquiries SET sales_record=sales_record || '{\"isTest\":true}'::jsonb WHERE id=$1", [responseContact.id]);
  assert.deepEqual(await reportSales(), { accepted: 1, responses: 0, closed: 0, depositPaid: 0 });
  const trackedPage = await fetch(base + '/inquiries?jenis=solution&utm_source=wuus&utm_medium=email&utm_campaign=' + trackingCampaignId);
  assert.match(await trackedPage.text(), new RegExp('href="[^"]*utm_campaign=' + trackingCampaignId + '[^"]*jenis=quote'));
  results.push('Campaign sales → tracked form and manual reply, written acceptance, paid deposit, test exclusion and manual override');
  for (const [path, label] of [
    ['/inquiries', 'Apa kendala utamanya?'],
    ['/inquiries?paket=tumbuh', '2.749.000'],
    ['/inquiries?paket=alur', '6.999.000'],
    ['/inquiries?paket=custom', '9.999.000'],
    ['/inquiries?jenis=general', 'Pertanyaan Anda'],
  ]) {
    const response = await fetch(base + path, { signal: AbortSignal.timeout(30_000) });
    assert.equal(response.status, 200);
    assert.ok((await response.text()).includes(label), path);
    results.push(`GET ${path} → 200, expected form rendered`);
  }
  const pricing = await fetch(base + '/paket', { signal: AbortSignal.timeout(30_000) });
  assert.equal(pricing.status, 200);
  const pricingPage = await pricing.text();
  for (const detail of ['2.699.000', '2.849.000', '4.749.000', '4.949.000', '10.499.000', '10.849.000', 'Uang muka 50%', '160.000', '250.000']) {
    assert.ok(pricingPage.includes(detail), `Missing pricing detail ${detail}`);
  }
  results.push('GET /paket → 200, first-year totals, deposit and domain estimate rendered');
  const report={checkedAt:new Date().toISOString(),passed:results.length,checks:results,storedSyntheticLeads:6,pagingFixtures:501,queuedNotifications:0,limitation:'Local Postgres with simulated Auth/PostgREST and no live email sender.'};
  if (process.argv.includes('--write-report')) {
    await mkdir(new URL('../docs/client-readiness/qa/',import.meta.url),{recursive:true});
    await writeFile(new URL('../docs/client-readiness/qa/integration-report.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  }
  console.log(JSON.stringify(report,null,2));
} catch (error) {
  console.error(error.message);
  // All environment values here are synthetic; never add real user keys to this harness.
  if (appOutput) console.error(appOutput);
  process.exitCode = 1;
} finally {
  if (app?.pid && app.exitCode === null) {
    if (process.platform === 'win32') await new Promise(resolve => execFile('taskkill', ['/PID', String(app.pid), '/T', '/F'], { windowsHide: true }, () => resolve()));
    else app.kill('SIGTERM');
  }
  await new Promise(resolve => mock.close(resolve));
  await database.close();
}
