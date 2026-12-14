// Local presentation only. Prices are estimates in VND, not supplier invoices.
const req=require('module').createRequire(process.cwd()+'/package.json')
const pool=req('./backend/src/config/db')
async function seed(){
 if(process.env.DATABASE_URL||!['localhost','127.0.0.1'].includes(process.env.PGHOST)||process.env.PGDATABASE==='lenly_preview_151226')throw Error('Local DB only')
 const {diyRecipes}=await import(require('url').pathToFileURL(process.cwd()+'/frontend/js/data/diy-recipes.js'))
 const products=(await pool.query('select id,name from products where deleted_at is null')).rows
 const costs={},lines=[]
 const supplies={3:[25,'g',100],4:[2,'m',600],5:[1,'cây',8500],6:[1,'cây',2000],7:[2,'cái',600],16:[1,'cái',1800],17:[1,'cành',1800],18:[1,'tờ',2500],19:[1,'phần',1000],20:[1,'cái',1200],21:[1,'cái',1800]}
 function add(product_id,material,quantity,unit,price){
    lines.push({product_id,material:'[Ước tính] '+material,quantity,unit,price})
 }
 for(const p of products){
    const n=Number(p.id.slice(3))
    if(p.id.startsWith('VT-')){
        const spec=supplies[n]||([1,2,8,9,10,11,12,13,14,15].includes(n)?[5,'g',200]:null)
        if(spec){costs[p.id]=[p.name,...spec];add(p.id,p.name,...spec)}
    }
    if(p.id.startsWith('GQ-')&&n<=6)add(p.id,p.name,1,'cái',[0,8000,12000,2200,2200,2000,3000][n])
 }
 for(const [id,recipe] of Object.entries(diyRecipes)){
    for(const [part,count,note] of recipe.materials){
        const [name,size,unit,price]=costs[part]
        const used=note?.match(/khoảng ([\d,]+) (g|m)$/)
        add(id,name,used?Number(used[1].replace(',','.')):count*size,unit,price)
    }
 }
 const result=await pool.query(`INSERT INTO studio_materials(product_id,material,quantity,unit,price)
 SELECT l.* FROM jsonb_to_recordset($1) l(product_id text,material text,quantity numeric,unit text,price integer)
 WHERE NOT EXISTS(SELECT 1 FROM studio_materials m WHERE m.product_id=l.product_id)
 ON CONFLICT DO NOTHING`,[JSON.stringify(lines)])
 console.log(result.rowCount,'lines',new Set(lines.map(l=>l.product_id)).size,'products')
}
seed().finally(()=>pool.end())
