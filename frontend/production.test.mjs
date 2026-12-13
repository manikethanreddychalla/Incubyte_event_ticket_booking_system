import {it} from "node:test"; import assert from "node:assert/strict";
import { loadEnv } from 'vite';
it('defaults release builds to the deployed API and Google client',()=>{
 const env=loadEnv('production',process.cwd());
 assert.equal(env.VITE_API_URL,'https://eventora-api.manikethanreddychalla20.workers.dev');
 assert.match(env.VITE_GOOGLE_CLIENT_ID,/\.apps\.googleusercontent\.com$/);
});

import {readFileSync} from 'node:fs';
it('uses matching Worker production settings without passing secrets to Vite',()=>{
 const env=loadEnv('production',process.cwd());
 const {vars}=JSON.parse(readFileSync('../backend/wrangler.json','utf8'));
 assert.equal(vars?.CORS_ORIGIN,'https://incubyte-event-ticket-booking-system.manikethanreddychalla20.workers.dev');
 assert.equal(vars?.GOOGLE_CLIENT_ID,env.VITE_GOOGLE_CLIENT_ID);
 assert.equal(vars?.JWT_SECRET,undefined);
});
