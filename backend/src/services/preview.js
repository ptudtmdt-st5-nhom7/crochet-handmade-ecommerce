// Read-only admin examples. Never insert sample orders into the shop database.
const { AsyncLocalStorage } = require('node:async_hooks');
const { orders, expenses } = require('./preview-data.json');
const context = new AsyncLocalStorage();
const accounts = ['Minh Anh','Bảo Trân','Gia Hân','Thu Thảo','Hồng Ngọc','Anh Thư','Ngọc Hà','Thanh Mai','Khánh Vy','Quốc Anh'].map((name,i)=>({
  id:-1-i, display_name:'[Mẫu] '+name, email:'kh'+i+'@example.invalid', active:true,
  role:'customer', created_at:'2026-11-01T00:00:00+07:00'
}));
const samples = {
  shop_accounts:accounts,cod_orders:[],cod_order_events:[],cod_order_items:[],product_reviews:[],
  studio_expenses:expenses.map((e,i)=>({...e,id:-1-i,title:'[Mẫu] '+e.title,paid:true,voided:false})),
  custom_requests:['Thỏ len màu kem','Bó hoa tốt nghiệp','Gấu len mini'].map((subject,i)=>({
    id:'00000000-0000-4000-8000-00000000000'+i,account_id:accounts[i].id,kind:'F12',status:'review',
    details:{subject:'[Mẫu] '+subject},quantity:1,created_at:'2026-12-13T05:00:00Z',requested_date:'2026-12-25'
  }))
};
const codes = new Set();
orders.forEach(([created_at,status,paid_amount,shipping_fee,product_discount,voucher_discount,items],i)=>{
  const id=-1-i, code='LENLY-DEAD'+String(i+1).padStart(12,'0'), a=accounts[i%accounts.length];
  codes.add(code);
  const subtotal=items.reduce((sum,item)=>sum+item[3]*item[4],0);
  samples.cod_orders.push({id,code,recipient:a.display_name,account_id:a.id,email:a.email,phone:'090000000'+i%10,
    address:'Địa chỉ mẫu',province:'TP. Hồ Chí Minh',ward:'Phường Chợ Quán',district:'',
    status,created_at,paid_amount,shipping_fee,product_discount,voucher_discount,subtotal,
    gift_sets:[],payment_method:'cod',payment_status:paid_amount?'paid':'unpaid',redelivery_fee:0,delivery_failures:0});
  items.forEach(([variant_id,product_name,variant_name,quantity,unit_price])=>
    samples.cod_order_items.push({order_id:id,variant_id,product_name,variant_name,quantity,unit_price}));
  const steps=status==='completed'?['created','confirmed','preparing','shipping','completed']:['created','cancelled'];
  steps.forEach((event,j)=>samples.cod_order_events.push({order_id:id,id:id*10+j,event,actor:j?'admin':'customer',
    occurred_at:new Date(Date.parse(created_at)+j*60000),details:{}}));
  if(i<8 && status==='completed')samples.product_reviews.push({order_id:id,product_id:items[0][0].split('-DEFAULT')[0],
    rating:i%2+4,comment:'[Mẫu] '+(i%2?'Đóng gói cẩn thận.':'Màu len đẹp.'),visible:true,created_at});
});
const tables=Object.entries(samples).map(([name,rows])=>[name,JSON.stringify(rows),new RegExp('\\b'+name+'\\b','i')]);
function previewRequest(req,res,next){
  if(req.path==='/health')res.setHeader('X-Lenly-Preview','available');
  if(req.method!=='GET'||req.query.presentation!=='1'||!/^\/api\/order-flow\/admin\/(orders|custom|manage\/(dashboard|salesReport|buyerReport|history|products|costs|cash|expenses|reviews|users))(\/|$)/.test(req.path))return next();
  const url=new URL(req.url,'http://localhost');
  url.searchParams.delete('presentation');
  req.url=url.pathname+url.search;
  res.set('Cache-Control','private, no-store');
  context.run(true,next);
}
function previewPool(pool){
  return {
    connect:pool.connect.bind(pool),
    query(sql,params,...rest){
      if(!context.getStore()||typeof sql!=='string'||!/^\s*(select|with)\b/i.test(sql))return pool.query(sql,params,...rest);
      const values=[...(params||[])], sources=[];
      for(const [name,json,pattern] of tables){
        if(!pattern.test(sql))continue;
        const arg=values.push(json);
        sources.push(name+' AS (SELECT * FROM public.'+name+' UNION ALL SELECT * FROM jsonb_populate_recordset(null::public.'+name+',$'+arg+'::jsonb))');
      }
      if(!sources.length)return pool.query(sql,params,...rest);
      if(sql.includes('AS "needsReminder"'))sql=sql.replace('LIMIT 100','LIMIT 2000');
      const query='WITH '+sources.join(',')+(/^\s*with\s/i.test(sql)?', '+sql.replace(/^\s*with\s/i,''):' '+sql);
      return pool.query(query,values).then(result=>{
        for(const row of result.rows)if(codes.has(row.code)||codes.has(row.id))row.presentationSample=true;
        return result;
      });
    }
  };
}
module.exports={previewPool,previewRequest};
