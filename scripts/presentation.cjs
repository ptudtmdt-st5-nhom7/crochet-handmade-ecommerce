// Run from the repository root. Temporary overlays only, never write to the source databases.
process.env.M4_PAYMENT_MODE ??= 'demo'
const req=require('module').createRequire(process.cwd()+'/package.json')
const live=req('./backend/src/config/db')
const {Client}=req('pg')
const {AsyncLocalStorage}=require('async_hooks')
const context=new AsyncLocalStorage()
const port=Number(process.argv[2]||3010)
async function start(){
 if(process.env.DATABASE_URL||!['localhost','127.0.0.1'].includes(process.env.PGHOST)||process.env.PGDATABASE==='lenly_preview_151226')throw Error('Local database required')
 const demo=new Client({database:'lenly_preview_151226'})
 const report=new Client()
 await demo.connect()
 await report.connect()
 const views={}
 for(const name of ['studio_orders','studio_days']){
   views[name]=(await report.query("select pg_get_viewdef($1::regclass,true) def",[name])).rows[0].def.replaceAll('public.','')
 }
 const tables={
 shop_accounts:"select * from shop_accounts where email ~ '^kh[0-9]+@example[.]invalid$'",
 cod_orders:"select * from cod_orders where request_hash='preview' and status in ('completed','cancelled')",
 cod_order_items:"select * from cod_order_items where order_id in (select id from cod_orders)",
 cod_order_events:"select * from cod_order_events where order_id in (select id from cod_orders)",
 product_reviews:"select * from product_reviews where order_id in (select id from cod_orders)",
 studio_expenses:"select * from studio_expenses where spent_on between '2026-11-01' and '2026-12-15'",
 custom_requests:"select * from custom_requests where status='review' and account_id in (select id from shop_accounts)"
 }
 const sampleIds=new Set(),codes=new Set()
 const accounts=new Set()
 for(const [table,sql] of Object.entries(tables)){
   const {rows}=await demo.query(sql.replace("select * from studio_expenses","select *,spent_on::text AS spent_on from studio_expenses").replace("select * from custom_requests","select *,requested_date::text AS requested_date from custom_requests"))
   const records=[]
   for(const row of rows){
     if(table==='shop_accounts'){
       accounts.add(row.id)
       row.password_hash='disabled'
       row.display_name='[Mẫu] '+row.display_name
     }
     if(row.account_id&&!accounts.has(row.account_id))continue
     if(table==='cod_orders'){
       sampleIds.add(row.id)
       row.recipient='[Mẫu] '+row.recipient
       codes.add(row.code)
       row.cost_amount=null // Recalculate sample costs from the same recipes as live orders.
     }
     if(row.order_id&&!sampleIds.has(row.order_id))continue
     if(table==='studio_expenses')row.title='[Mẫu] '+row.title
     if(table==='custom_requests')row.details.subject='[Mẫu] '+row.details.subject
     for(const key of ['id','order_id','account_id'])if(/^\d+$/.test(row[key]))row[key]='-'+row[key]
     records.push(row)
   }
   await report.query('create temp table sample_'+table+' as select * from public.'+table+' with no data')
   await report.query('insert into sample_'+table+' select * from jsonb_populate_recordset(null::public.'+table+',$1)',[JSON.stringify(records)])
   await report.query('create temp view '+table+' as select * from public.'+table+' union all select * from sample_'+table)
 }
 await demo.end()
 for(const [name,def] of Object.entries(views))await report.query('create temp view '+name+' as '+def)
 await report.query('set default_transaction_read_only=on')
 let queue=Promise.resolve()
 const pool={
  connect:live.connect.bind(live),
  query(sql,...args){
   if(!context.getStore()||typeof sql!=='string'||!/^\s*(select|with)\b/i.test(sql))return live.query(sql,...args)
   if(sql.includes('AS "needsReminder"'))sql=sql.replace('LIMIT 100','LIMIT 2000')
   const result=queue.then(async()=>{
     const result=await report.query(sql,...args)
     for(const row of result.rows)if(codes.has(row.code)||codes.has(row.id))row.presentationSample=true
     return result
   })
   queue=result.catch(()=>{})
   return result
  }
 }
 const app=req('./backend/src/app').createApp(pool)
 const server=require('http').createServer((r,res)=>{
    const url=new URL(r.url,'http://localhost')
    if(url.pathname==='/health')res.setHeader('X-Lenly-Preview','available')
    const mixed=r.method==='GET'&&url.searchParams.get('presentation')==='1'&&/^\/api\/order-flow\/admin\/(orders|custom|manage\/(dashboard|salesReport|buyerReport|history|products|costs|cash|expenses|reviews|users))(\/|$)/.test(url.pathname)
    if(mixed){url.searchParams.delete('presentation');r.url=url.pathname+url.search}
    context.run(mixed,()=>app(r,res))
 })
 server.listen(port,'127.0.0.1',()=>console.log('ready',port,sampleIds.size))
}
start().catch(e=>{console.error(e.message);process.exit(1)})
