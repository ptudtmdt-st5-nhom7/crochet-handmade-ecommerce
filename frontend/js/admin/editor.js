import { action, createForm, field, getFields, node, notice } from '../api/order-api.js';

export function createEditorView({
    adminState, api, labels, numeric, checks, definitions, required, choices,
    sourceName, sectionPath, browse
}) {
    function valueFor(row,key) {
        if (key === 'stock') return row?.stock_quantity;
        if (key === 'isActive') return row?.is_active ?? row?.active ?? row?.enabled ?? true;
        if (key === 'combinable') return row?.combinable ?? true;
        const value = row?.[sourceName(key)];
        if (key.endsWith('At') && value) {
            const date = new Date(value);
            return new Date(+date - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
        }
        return value;
    }

    function editor(section,row,catalog) {
        const form = createForm(async instance=>{
            const data = getFields(instance);
            if(section==='products'){
                if(!row){data.initialPrice=Number(data.initialPrice);data.initialStock=Number(data.initialStock)}
                if(form.dataset.imageData)data.imageData=form.dataset.imageData;
            }
            for (const key of definitions[section]) {
                if (numeric.has(key)) data[key] = data[key] === '' ? null : Number(data[key]);
                if (checks.has(key) && instance.elements[key]) data[key] = instance.elements[key].checked;
                if (key.endsWith('At') && data[key]) data[key] = new Date(data[key]).toISOString();
            }
            if (section === 'products' && !adminState.onlineCustomEnabled) data.customEnabled = Boolean(row?.custom_enabled);
            if(section==='variants'&&row)data.expectedStock=row.stock_quantity;
            if (row?.id && !data.id) data.id = row.id;
            if (section === 'gifts') data.items = [...instance.querySelectorAll('[data-gift-variant]')]
                .filter(input=>input.value !== '')
                .map(input=>({ variantId:input.dataset.giftVariant, quantity:Number(input.value) }));
            await api(sectionPath(section),data);
            await browse(section);
            notice('Đã lưu thay đổi.');
        });
        for (const key of definitions[section]) {
            if (key === 'customEnabled' && !adminState.onlineCustomEnabled) continue;
            const type = checks.has(key) ? 'checkbox' : numeric.has(key) ? 'number'
                : key.endsWith('At') ? 'datetime-local' : key === 'description' ? 'textarea' : 'text';
            const optionalScope = section === 'vouchers' && ['categoryId','productId'].includes(key);
            field(form,section==='variants'&&key==='name'?'Đơn vị tính / Tên biến thể':section==='products'&&key==='name'?'Tên sản phẩm':labels[key],key,{ type,value:valueFor(row,key),choices:choices[key],
                ...(required.has(key) && !optionalScope ? {required:''} : {}),
                ...(numeric.has(key) ? {min:0,step:1} : {}),
                ...(section === 'vouchers' && key === 'endsAt' ? {required:''} : {}),
                ...(row && ['id','code'].includes(key) ? {readonly:''} : {}),
            });
        }
        if(section==='products'){
            form.elements.image.closest('label').hidden=true;form.elements.image.required=false;
            const image=field(form,'Ảnh sản phẩm','upload',{type:'file',accept:'image/jpeg,image/png,image/webp'});
            image.removeAttribute('name');image.required=!row;
            const preview=node('img',null,{alt:'',width:78,height:78});
            preview.hidden=!row;if(row)preview.src='./'+row.image;form.append(preview);
            image.onchange=async()=>{
                if(!image.files[0])return;
                const button=form.querySelector('[type=submit]');button.disabled=true;
                try{
                    const bitmap=await createImageBitmap(image.files[0]);
                    const canvas=document.createElement('canvas');
                    let scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height));
                    for(let attempt=0;attempt<9;attempt++){
                        canvas.width=Math.max(1,bitmap.width*scale);canvas.height=Math.max(1,bitmap.height*scale);
                        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
                        const url=canvas.toDataURL('image/webp',0.86);
                        if(url.length<86000){
                            preview.src=url;preview.hidden=false;form.dataset.imageData=url.split(',')[1];
                            form.elements.image.value='images/upload.webp';break;
                        }
                        scale*=0.8;
                    }
                    bitmap.close();
                }catch{image.value='';alert('Không đọc được ảnh. Vui lòng chọn ảnh khác.')}
                finally{button.disabled=false}
            };
            if(!row){
                field(form,'Giá bán (₫)','initialPrice',{type:'number',min:0,required:''});
                field(form,'Tồn ban đầu','initialStock',{type:'number',min:0,required:'',value:0});
            }
        }
        if (section === 'gifts') {

            form.append(node('p','Để trống nếu biến thể không thuộc mẫu. Nhập 0 để cho phép thay thế. Nhập từ 1 để thêm sẵn vào bộ.'));
            const quantities = new Map((row?.items ?? []).map(item=>[item.variantId,item.quantity]));
            for (const variant of catalog) {
                const input = field(form,variant.product_id + ' · ' + variant.name,variant.id,
                    {type:'number',min:0,max:99,value:quantities.get(variant.id)});
                input.dataset.giftVariant = variant.id;
            }
        }
        form.append(action('Lưu',null,true));
        return form;
    }

    function shippingView(rates) {
        const card = node('div',null,{class:'admin-card admin-shipping'});
        const form = createForm(async instance=>{
            const {hcm,other} = getFields(instance);
            await api(sectionPath('shipping'),{hcm:Number(hcm),other:Number(other)});
            await browse('shipping');notice('Đã lưu phí giao.');
        });
        const inputs = node('div',null,{class:'admin-shipping-fields'});
        const fee = {type:'number',min:0,max:100000000,step:1,required:''};
        field(inputs,'TP. Hồ Chí Minh (đ)','hcm',{...fee,value:rates.hcm});
        field(inputs,'Các tỉnh/thành khác (đ)','other',{...fee,value:rates.other});
        form.append(inputs, node('p','Miễn phí giao từ 300.000 đ tiền hàng sau giảm.',{class:'admin-shipping-note'}),
            action('Lưu phí giao',null,true));
        card.append(form);
        return card;
    }

    return { valueFor, editor, shippingView };
}
