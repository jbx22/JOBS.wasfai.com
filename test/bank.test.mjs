import test from "node:test";
import assert from "node:assert/strict";
import {gatewayFixture,testEnv} from "./helpers/gateway.mjs";
import {bankCheckout,openBank} from "../functions/api/_bank.js";
import {ensureSubscriptionSchema,planById} from "../functions/api/_subscriptions.js";
import {getJobDb} from "../functions/api/_db.js";

for(const [id,price] of [["gold_monthly",5000],["gold_annual",49900]]){
  test("Posted credits only, replay-safe "+id,async t=>{
    let mode="pending";
    const f=gatewayFixture(t,{otherFetch:(url,init)=>{
      assert.equal(url,"https://wg3.wasfai.com/api/allocation-check");
      const b=JSON.parse(init.body);
      return Response.json(mode==="pending"?{pending:true}:{proof:mode==="wrong"?"invalid":b.proof,posted:new Date().toISOString()});
    }});
    f.addUser();
    const db=getJobDb(testEnv);
    await ensureSubscriptionSchema(db);
    const origin="https://jobs.wasfai.com";
    const ctx={request:new Request(origin+"/api/subscriptions",{headers:{Origin:origin,"Content-Type":"application/json"}}),env:testEnv};
    const call=async (bank,ref,more={})=>bankCheckout(ctx,db,f.identity,planById(id),{bank,ref,plan:id,...more},await openBank(db,f.identity.sub),null);
    assert.equal((await call("open")).status,409);
    const base="80"+"0".repeat(18);
    const iban="SA"+String(98n-BigInt(base+"281000")%97n).padStart(2,"0")+base;
    f.db.exec("CREATE TABLE jobs_bank_settings(site TEXT,enabled INTEGER,iban TEXT,beneficiary TEXT)");
    f.db.prepare("INSERT INTO jobs_bank_settings VALUES ('jobs.wasfai.com',1,?,'Fixture')").run(iban);
    assert.equal((await call("open",null,{amount:1})).status,400);
    const order=await (await call("open")).json();
    assert.equal(order.amount,price);
    assert.equal((await (await call("open")).json()).ref,order.ref);
    assert.equal((await call("report","wrong")).status,409);
    assert.equal((await call("report",order.ref)).status,200);
    assert.equal((await call("cancel",order.ref)).status,409);
    assert.equal((await (await call("check",order.ref)).json()).reported,true);
    mode="wrong";
    assert.equal((await call("check",order.ref)).status,409);
    assert.equal(f.db.prepare("SELECT count(*) n FROM subscriptions").get().n,0);
    mode="paid";
    assert.equal((await (await call("check",order.ref)).json()).paid,true);
    assert.equal((await call("check",order.ref)).status,409);
    assert.equal(f.db.prepare("SELECT count(*) n FROM payment_activations").get().n,1);
    assert.equal(f.db.prepare("SELECT plan FROM subscriptions").get().plan,id);
  });
}
