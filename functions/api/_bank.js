import {guardedUserBatch} from './_db.js';
import {planAmountHalalas,paymentDescription,readSubscriptionRecord,subscriptionSnapshot,nextPeriodEnd} from './_subscriptions.js';
import {json} from './_state.js';

const bad=(status=409)=>json({code:'BANK_REVIEW_REQUIRED'},status);
const origin='https://jobs.wasfai.com';
export async function settings(context,db){
  if(new URL(context.request.url).origin!==origin||context.env.ENVIRONMENT!=='production')return null;
  try {
    const b=await db.prepare("SELECT iban,beneficiary FROM jobs_bank_settings WHERE site='jobs.wasfai.com' AND enabled=1").first();
    if(!b||!/^SA\d{2}80\d{18}$/.test(b.iban)||BigInt(b.iban.slice(4)+'2810'+b.iban.slice(2,4))%97n!==1n||
       !b.beneficiary?.trim()||b.beneficiary.length>120)return null;
    return {iban:b.iban,beneficiary:b.beneficiary};
  }catch{return null}
}
export async function digest(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export function openBank(db,user){
  return db.prepare("SELECT * FROM subscription_payments WHERE user_id=? AND provider='alrajhi' AND status IN ('pending','reported') ORDER BY id DESC LIMIT 1").bind(user).first();
}
export async function bankCheckout(context,db,session,plan,body,order,card){
  if(context.request.headers.get('origin')!==origin||context.request.headers.get('content-type')?.split(';')[0]!=='application/json')return bad(403);
  if(!session.email||Object.keys(body).some(k=>!['bank','ref','plan'].includes(k))||!['open','report','check','cancel'].includes(body.bank))return bad(400);
  const user=session.sub,amount=planAmountHalalas(plan);
  const bank=await settings(context,db);
  if(!bank||card||!amount||order&&order.plan!==plan.id)return bad();
  const quote=await digest(JSON.stringify([bank,plan,user,'SAR','terms-v1']));
  if(!order){
    if(body.bank!=='open')return bad();
    const ref='JB'+crypto.randomUUID().replaceAll('-','').slice(0,24).toUpperCase();
    const created=Date.now(),expires=created+86400000;
    const meta=JSON.stringify({quote,created,expires,billing:plan.billing,budget:plan.ai_monthly_limit_usd});
    await guardedUserBatch(db,user,"NOT EXISTS (SELECT 1 FROM subscription_payments WHERE user_id=? AND ((provider='alrajhi' AND status IN ('pending','reported')) OR (provider='moyasar' AND status IN ('creating','initiated','on_hold'))))",[user],[
      db.prepare("INSERT INTO subscription_payments(user_id,plan,provider,provider_invoice_id,amount_halalas,amount_sar,currency,description,status,raw_payload) VALUES (?,?,'alrajhi',?,?,?,'SAR',?,'pending',?)")
        .bind(user,plan.id,ref,amount,amount/100,paymentDescription(plan),meta)
    ]);
    return json({ref,bank,amount,expires,plan:plan.id});
  }
  const ref=order.provider_invoice_id, meta=JSON.parse(order.raw_payload);
  const valid=quote===meta.quote&&amount===Number(order.amount_halalas)&&order.currency==='SAR';
  if(body.bank==='open')return json({ref,amount:Number(order.amount_halalas),plan:plan.id,reported:order.status==='reported',
    expires:meta.expires,bank:valid&&Date.now()<meta.expires&&order.status==='pending'?bank:null});
  if(body.ref!==ref||!/^JB[A-F0-9]{24}$/.test(ref))return bad();
  if(['cancel','report'].includes(body.bank)){
    if(order.status!=='pending')return bad();
    const status=body.bank==='report'?'reported':'canceled';
    const changed=await db.prepare("UPDATE subscription_payments SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=? AND provider='alrajhi' AND status='pending' RETURNING id").bind(status,order.id,user).first();
    return changed?json({ref,amount:Number(order.amount_halalas),plan:plan.id,reported:status==='reported',closed:status==='canceled'}):bad();
  }
  if(!valid||order.status!=='reported')return bad();
  const proof=await digest([ref,amount,bank.iban,'SAR'].join('|'));
  const payer=await digest(ref+'|'+session.email.trim().toLowerCase());
  const response=await fetch('https://wg3.wasfai.com/api/allocation-check',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},body:JSON.stringify({ref,proof,payer}),signal:AbortSignal.timeout(5000)});
  if(!response.ok)return bad(503);
  const result=await response.json();
  if(result.pending===true)return json({ref,amount,plan:plan.id,reported:true});
  const posted=Date.parse(result.posted);
  if(proof!==result.proof||!Number.isFinite(posted)||posted<Math.floor(meta.created/1000)*1000||posted>=meta.expires||posted>Date.now())return bad();
  const current=await readSubscriptionRecord(db,user),snapshot=subscriptionSnapshot(current,user);
  const end=nextPeriodEnd(plan.billing,current);
  await guardedUserBatch(db,user,snapshot.sql+" AND EXISTS (SELECT 1 FROM subscription_payments WHERE id=? AND user_id=? AND provider_invoice_id=? AND amount_halalas=? AND status='reported' AND provider='alrajhi') AND NOT EXISTS (SELECT 1 FROM payment_refunds WHERE provider_invoice_id=?)",
    [...snapshot.params,order.id,user,ref,amount,ref],[
    db.prepare("INSERT INTO payment_activations(invoice_id,user_id,plan,activation_id) VALUES(?,?,?,?)").bind(ref,user,plan.id,crypto.randomUUID()),
    db.prepare("INSERT INTO subscriptions(user_id,plan,status,ai_monthly_limit_usd,current_period_end) VALUES(?,?,'active',?,?) ON CONFLICT(user_id) DO UPDATE SET plan=excluded.plan,status='active',ai_monthly_limit_usd=excluded.ai_monthly_limit_usd,current_period_end=excluded.current_period_end,updated_at=CURRENT_TIMESTAMP").bind(user,plan.id,plan.ai_monthly_limit_usd,end),
    db.prepare("UPDATE subscription_payments SET status='paid',raw_payload=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND provider='alrajhi' AND user_id=?").bind(JSON.stringify({...meta,posted:result.posted,termEnd:end}),order.id,user),
    db.prepare("INSERT INTO payment_events(provider,event_type,provider_object_id,status) VALUES('alrajhi','verified_credit',?,'paid')").bind(ref)
  ]);
  return json({paid:true});
}
