import { picker } from '../pages/studio.js?v=20261215-9';
import { action, createForm, field, formatMoney, node, notice } from '../api/order-api.js';

export function createProductsView({
    adminState, api, definitions, sectionPath, valueFor, editor, tool, popForm,
    toolbar, listing, stockUnit, photo, badge, browse
}) {
    function catalogView(view,key,rows,catalog){
        const stock=key==='variants';
        const status=r=>stock?(r.available===0?'Hết hàng':r.available<=5?'Sắp hết':'Còn hàng'):r.is_active?'Đang bán':'Tạm ẩn';
        const edit=r=>popForm(r?'Chỉnh sửa '+r.name:'Thêm '+(stock?'biến thể':'sản phẩm'),editor(key,r,catalog));
        const range=stock?null:picker(adminState.productRange||adminState.dashboardFilters,values=>{adminState.productRange=values;return browse(key)});
        if(range)range.querySelector('summary').title='Kỳ tính số lượng đã bán';
        function adjust(r,sign=1){
            const caption=sign>0?'Nhập kho':'Xuất kho khác';
            const form=createForm(async f=>{
                const quantity=Number(f.elements.quantity.value);
                await api(sectionPath(key),{id:r.id,productId:r.product_id,name:r.name,color:r.color,size:r.size,price:r.price,
                    stock:r.stock_quantity+sign*quantity,expectedStock:r.stock_quantity,isActive:r.is_active});
                await browse(key);notice('Đã cập nhật kho.');
            });
            form.append(photo(r,r.product_name),node('small',r.name+' / Tồn thực tế '+r.stock_quantity+' / Đang giữ '+r.reserved));
            field(form,sign>0?'Số lượng nhập':'Số lượng xuất','quantity',{type:'number',min:1,step:1,required:''});
            form.append(action(caption,null,true));popForm(caption,form);
        }
        const grid=listing(view,key,rows,stock?['Sản phẩm','Màu sắc','Đơn vị tính','Tồn kho','Đang giữ','Trạng thái']:['Sản phẩm','Mã SKU','Danh mục','Giá bán','Tồn kho','Đã bán','Trạng thái'],
            r=>stock?[photo({...r,id:r.product_id},r.product_name),node('span',r.color||'—',{class:'variant'}),node('span',stockUnit(r),{title:r.size||r.name}),r.available,r.reserved,badge(status(r))]
            :[photo(r),r.id,r.category_name,r.min_price==null?'—':(r.min_price===r.max_price?'':'Từ ')+formatMoney(r.min_price),r.available,node('b',r.sold),badge(status(r))],
            {tab:stock?'tab6':'tab4',states:stock?['Còn hàng','Sắp hết','Hết hàng']:['Đang bán','Tạm ẩn'],status,picker:range,eye:!stock,
            edit:stock?adjust:edit,editLabel:stock?'Nhập kho':'Chỉnh sửa',editIcon:stock?'package-plus':'pencil',
            more:(r,add)=>add('Thao tác khác','ellipsis',()=>{
                const box=node('div',null,{class:'order-fields'});
                const dialog=popForm(r.product_name||r.name,box);
                box.append(action(stock?'Điều chỉnh tồn kho và giá':'Chỉnh sửa sản phẩm',()=>{dialog.close();edit(r)}));
                if(stock)box.append(action('Xuất kho khác',()=>{dialog.close();adjust(r,-1)}));
                else box.append(action('Nhân bản',()=>{
                    dialog.close();const form=editor('products',null,catalog);
                    for(const k of definitions.products){
                        const el=form.elements[k];if(!el||k==='id')continue;
                        if(el.type==='checkbox')el.checked=false;else el.value=valueFor(r,k)??'';
                    }
                    form.querySelector('[type=file]').required=false;form.querySelector('img').src='./'+r.image;form.querySelector('img').hidden=false;
                    form.elements.name.value+=' (bản sao)';form.elements.initialPrice.value=r.min_price??0;
                    popForm('Nhân bản sản phẩm',form);
                }),action(r.is_active?'Ngừng bán':'Mở bán lại',async()=>{
                    if(!confirm('Đổi trạng thái bán của '+r.name+'?'))return;
                    const data=Object.fromEntries(definitions.products.map(k=>[k,valueFor(r,k)]));
                    await api(sectionPath(key),{...data,isActive:!r.is_active});await browse(key);
                }));
                if(!stock)box.append(action('Xóa sản phẩm',async()=>{
                    if(!confirm('Xóa sản phẩm '+r.name+'?'))return;
                    await api(sectionPath(key)+'/remove',{id:r.id});await browse(key);
                }));
            })});
        if(stock){
            grid.body.closest('table').querySelectorAll('th')[3].title='Số lượng có thể bán sau khi trừ hàng đang giữ';
            toolbar(view,tool('Nhập kho','plus',()=>{
                const box=node('div',null,{class:'order-fields'});
                const sel=field(box,'Sản phẩm','id',{choices:rows.map(r=>[r.id,r.product_name+' / '+r.name])});
                const dialog=popForm('Nhập kho',box);
                if(rows.length)box.append(action('Tiếp tục',()=>{dialog.close();adjust(rows.find(r=>r.id===sel.value))}));
                box.append(action('Thêm biến thể',()=>{dialog.close();edit(null)}));
            },'primary'));
        }else toolbar(view,tool('Thêm sản phẩm','plus',()=>edit(null),'primary'));
    }

    return { catalogView };
}
