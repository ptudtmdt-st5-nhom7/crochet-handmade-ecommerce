const pool=require('../../backend/src/config/db');
const {saveReviewGroups,recipes}=require('../../backend/src/services/review-groups');
async function backfill(){
 if(process.env.DATABASE_URL||!['localhost','127.0.0.1'].includes(process.env.PGHOST))throw Error('Local only');
 const all=await recipes();
 const db=await pool.connect();
 try{
 await db.query('BEGIN');
 const {rows}=await db.query(`SELECT o.id,o.gift_sets,json_agg(json_build_object('variantId',i.variant_id,'quantity',i.quantity)) items
 FROM cod_orders o JOIN cod_order_items i ON i.order_id=o.id
 WHERE NOT EXISTS(SELECT 1 FROM order_review_groups g WHERE g.order_id=o.id)
 GROUP BY o.id`);
 for(const o of rows){
  if(o.gift_sets?.length){await saveReviewGroups(db,o.id,[],o.gift_sets);continue}
  const match=Object.entries(all).filter(([,r])=>{
    const expected=new Map(r.materials.map(([p,n])=>[p+'-DEFAULT',/^VT-(00[12]|00[89]|01[0-5])$/.test(p)?Math.max(n,2):n]));
    for(const t of ['VT-005','VT-006',...(r.marker?['VT-007']:[])])expected.set(t+'-DEFAULT',1);
    return expected.size===o.items.length&&o.items.every(i=>expected.get(i.variantId)===i.quantity);
  });
  if(match.length===1){
    await saveReviewGroups(db,o.id,o.items.map(i=>({...i,diyId:match[0][0]})));
    console.log('Kit',match[0][0]);
  }
 }
 await db.query('COMMIT');
 }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
backfill().finally(()=>pool.end());
