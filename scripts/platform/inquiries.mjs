#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {Pool} from 'pg';
const [command,mode]=process.argv.slice(2);
if(!['list','migrate','cleanup'].includes(command)){console.error('Usage: node scripts/platform/inquiries.mjs list --local | list --database | migrate --database | cleanup --local | cleanup --database');process.exit(1);}
if(mode==='--local'){
 if(command==='migrate')throw new Error('Local storage needs no migration.');
 const dir=path.resolve(process.env.FF_PLATFORM_INQUIRY_DIR??path.join(os.homedir(),'.local/share/futurefunded/platform-inquiries'));
 let names;try{names=await fs.readdir(dir);}catch(e){if(e.code==='ENOENT'){console.log('No local inquiry records.');process.exit(0);}throw e;}
 const files=names.filter(n=>/^[0-9a-f-]{36}\.json$/.test(n));
 if(command==='cleanup'){let removed=0;for(const name of files){const file=path.join(dir,name);if((await fs.stat(file)).mtimeMs<Date.now()-90*86400000){await fs.unlink(file);removed++;}}console.log(`Removed ${removed} expired local records.`);}
 else{const records=await Promise.all(files.map(async n=>JSON.parse(await fs.readFile(path.join(dir,n),'utf8'))));console.log(JSON.stringify(records.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),null,2));}
}else if(mode==='--database'){
 const raw=process.env.FF_PLATFORM_DATABASE_URL??'';let u;try{u=new URL(raw);}catch{throw new Error('Set FF_PLATFORM_DATABASE_URL without printing or sharing its value.');}
 if(!['postgres:','postgresql:'].includes(u.protocol)||u.searchParams.get('sslmode')!=='verify-full')throw new Error('Use a PostgreSQL URL with sslmode=verify-full.');
 const db=new Pool({connectionString:raw,max:1,connectionTimeoutMillis:5000,statement_timeout:10000});
 try{if(command==='migrate'){const sql=await fs.readFile(new URL('../../db/migrations/platform-inquiries.sql',import.meta.url),'utf8');await db.query(sql);console.log('Platform inquiry schema v1 installed.');}
 else if(command==='cleanup'){const result=await db.query("DELETE FROM ff_platform.inquiries WHERE created_at<now()-interval '90 days'");console.log(`Removed ${result.rowCount} expired records.`);}
 else{const result=await db.query('SELECT id,name,email,organization,organization_type,purpose,message,created_at FROM ff_platform.inquiries ORDER BY created_at DESC LIMIT 100');console.log(JSON.stringify(result.rows,null,2));}}
 finally{await db.end();}
}else{throw new Error('Choose --local or --database explicitly.');}
