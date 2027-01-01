import test from "node:test";
import assert from "node:assert/strict";
import { authConfig } from "../functions/api/auth/_auth.js";
test("Jobs switches only complete WasfAI credentials and keeps the session and origin",()=>{
  const request = new Request("https://jobs.wasfai.com/api/auth/google/start");
  const env={GOOGLE_CLIENT_ID:"previous",GOOGLE_CLIENT_SECRET:"old",AUTH_COOKIE_SECRET:"session",ENVIRONMENT:"production"};
  const id="578218447564-ju4tpurqkrmgdoqk1oumjlobkq3j9mef.apps.googleusercontent.com";
  const original=authConfig(env,request);
  for(const missing of [{WASFAI_GOOGLE_CLIENT_ID:id},{WASFAI_GOOGLE_CLIENT_SECRET:"other"},
       {WASFAI_GOOGLE_CLIENT_ID:"unrelated",WASFAI_GOOGLE_CLIENT_SECRET:"other"}]){
    assert.deepEqual(authConfig({...env,...missing},request),original);
  }
  assert.deepEqual(authConfig({...env,WASFAI_GOOGLE_CLIENT_ID:id,WASFAI_GOOGLE_CLIENT_SECRET:"next"},request),
    {...original,clientId:id,clientSecret:"next"});
});
