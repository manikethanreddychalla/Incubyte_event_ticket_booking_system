import {it} from "node:test"; import assert from "node:assert/strict";
import { loadEnv } from 'vite';
it('defaults release builds to the deployed API and Google client',()=>{
 const env=loadEnv('production',process.cwd());
 assert.equal(env.VITE_API_URL,'https://eventora-api.manikethanreddychalla20.workers.dev');
 assert.match(env.VITE_GOOGLE_CLIENT_ID,/\.apps\.googleusercontent\.com$/);
});
