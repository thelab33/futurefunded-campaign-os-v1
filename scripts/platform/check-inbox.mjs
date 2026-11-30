#!/usr/bin/env node
// Explicit migration only; never runs during build or public requests.
import fs from 'node:fs/promises'
import { Client } from 'pg'
const apply = process.argv.includes('--apply')
const raw = process.env.FF_PLATFORM_DATABASE_URL ?? ''
let url
try {
  url = new URL(raw)
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1) || url.searchParams.get('sslmode') !== 'verify-full') throw Error()
} catch { console.error('STOP: Set FF_PLATFORM_DATABASE_URL privately with sslmode=verify-full.'); process.exit(1) }
const db = new Client({ connectionString: url.href, connectionTimeoutMillis: 5000, statement_timeout: 15000 })
try {
  await db.connect()
  if (apply) {
    const sql = await fs.readFile(new URL('../../db/migrations/platform-inbox-v1.sql', import.meta.url), 'utf8')
    await db.query(sql)
    console.log('PASS: operator inbox migration applied. Existing inquiries preserved; no historical email alerts queued.')
  }
  await db.query('BEGIN READ ONLY')
  const { rows } = await db.query(`SELECT
    to_regclass('ff_platform_auth.session') IS NOT NULL AS operator_sessions_ready,
    to_regclass('ff_platform.inquiry_work') IS NOT NULL AS inbox_ready,
    to_regclass('ff_platform.inquiry_notifications') IS NOT NULL AS notification_queue_ready`)
  console.log(rows[0])
  if (!Object.values(rows[0]).every(Boolean)) process.exitCode=1
} catch (error) {
  console.error('STOP: Inbox schema check failed; code:', error.code ?? 'unavailable')
  process.exitCode=1
} finally { await db.query('ROLLBACK').catch(()=>{}); await db.end().catch(()=>{}) }
