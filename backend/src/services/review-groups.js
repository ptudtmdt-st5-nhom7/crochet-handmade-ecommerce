const {OrderError}=require('../validators/order');
const {pathToFileURL}=require('node:url');
const recipes=()=>import(pathToFileURL(require.resolve('../../../frontend/js/data/diy-recipes.js')).href).then(m=>m.diyRecipes);

async function saveReviewGroups(db,id,items,gifts=[]){
  const groups=new Map();
  for(const line of items){
    if(!line.diyId)continue;
    const recipe=(await recipes())[line.diyId];
    const part=line.variantId.replace(/-DEFAULT$/,'');
    if(!recipe?.materials?.some(([p])=>p===part)&&!(recipe?.materials&&['VT-005','VT-006','VT-007',...(recipe.colors||[])].includes(part)))
      throw new OrderError(400,'INVALID_KIT','Nguyên liệu không thuộc bộ đã chọn.');
    const key='kit-'+line.diyId;
    if(!groups.has(key))groups.set(key,{product:line.diyId,parts:{}});
    const parts=groups.get(key).parts;
    parts[line.variantId]=(parts[line.variantId]||0)+line.quantity;
  }
  gifts.forEach((gift,index)=>{
    const parts={};
    for(const i of gift.items)parts[i.variantId]=(parts[i.variantId]||0)+i.quantity*gift.setQuantity;
    groups.set('gift-'+index,{name:'Bộ quà · '+gift.name,parts});
  });
  for(const [key,g] of groups){
    const {rows:[product]}=await db.query(g.product?
      'SELECT name,image FROM products WHERE id=$1':
      'SELECT p.name,p.image FROM products p JOIN product_variants v ON v.product_id=p.id WHERE v.id=ANY($1::text[]) ORDER BY p.id LIKE \'GQ-%\',p.id LIMIT 1',
      [g.product||Object.keys(g.parts)]);
    if(!product)throw new OrderError(400,'UNKNOWN_KIT','Không tìm thấy mẫu sản phẩm.');
    await db.query('INSERT INTO order_review_groups(order_id,group_key,name,image,quantities) VALUES($1,$2,$3,$4,$5)',
      [id,key,g.name||'Bộ nguyên liệu DIY · '+product.name,product.image,g.parts]);
  }
}
module.exports={saveReviewGroups,recipes};
