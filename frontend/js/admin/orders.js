import { icon } from '../pages/studio-icons.js';
import { picker } from '../pages/studio.js?v=20261215-9';
import { action, createForm, field, find, formatMoney, getFields, labelFor, node, notice } from '../api/order-api.js';
import { formatOrderYarn } from '../utils/yarn.js';
import { fetchPurchaseData, purchaseProductImage } from '../services/purchase-catalog.js';

export function createOrdersView({
    adminState, api, panel, layout, labels, ordersPath, readyStatuses,
    orderStatusLabel, tool, popForm, toolbar, listing, photo, badge, newRequest,
    customerCell, allowed, browse
}) {
    function addStatusCheckbox(form,status,when,label,name) {
        const checkbox = field(form,label,name,{type:'checkbox'});
        const sync = () => {
            const active = status.value === when;
            checkbox.parentElement.hidden = !active;
            checkbox.disabled = !active;
            if (!active) checkbox.checked = false;
        };
        status.addEventListener('change',sync);
        sync();
    }

    async function readyDetail(code) {
        const order = await api(ordersPath(code));
        const detail = node('dialog',null,{class:'admin-order-detail',id:'admin-order-detail'});
        const header=node('div',null,{class:'st-head'});
        const close=action('Đóng',()=>detail.close());
        close.className='';close.title='Đóng';close.setAttribute('aria-label','Đóng');close.replaceChildren(icon('x'));
        header.append(node('h2','Đơn hàng '+code),close);
        if(adminState.presentation&&order.recipient.startsWith('[Mẫu] '))header.prepend(badge('Mẫu'));
        const body=node('div',null,{class:'orderBody'});
        const stamp=value=>new Date(value).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',hourCycle:'h23'});
        const meta=node('div',null,{class:'row'});
        meta.append(badge(orderStatusLabel(order.status)),node('small',stamp(order.createdAt)));
        const footer=node('div',null,{class:'row orderFoot receipt-actions'});
        const print=action('In phiếu',()=>window.print());
        print.className='printLink';print.prepend(icon('printer'));
        footer.append(print);
        detail.append(header,body);body.append(meta);
        const recipient=node('section',null,{class:'st-recipient'});
        const address=node('div');
        address.append(node('h3','Người nhận'),customerCell(order.recipient.replace(/^\[Mẫu\] /,''),order.studio_avatar),node('p',order.phone),
            node('p',[order.address,order.ward,order.district,order.province].filter(Boolean).join(', ')));
        recipient.append(address);
        const sample=adminState.presentation&&order.recipient.startsWith('[Mẫu] ');
        if(!sample){
            const locked=!['pending','confirmed','preparing'].includes(order.status);
            const edit=tool('Chỉnh sửa','pencil',()=>{
                const form=createForm(async f=>{
                    const values=getFields(f);
                    await api(ordersPath(code)+(locked?'/note':'/recipient'),values);
                    await browse('orders',code);
                    notice('Đã lưu thay đổi.');
                });
                form.id='editShip';
                const heading=node('div',null,{class:'shipHead'});
                heading.append(icon('truck'),'Thông tin giao hàng',badge(orderStatusLabel(order.status)));
                form.append(heading);
                const attrs=locked?{readonly:''}:{required:''};
                field(form,'Người nhận','recipient',{...attrs,value:order.recipient,maxlength:100});
                field(form,'Điện thoại','phone',{...attrs,value:order.phone,type:'tel'});
                field(form,'Địa chỉ nhận hàng','address',{...attrs,value:order.address,maxlength:250});
                form.append(node('small',[order.ward,order.district,order.province].filter(Boolean).join(', ')));
                field(form,'Ghi chú nội bộ','note',{type:'textarea',rows:3,maxlength:1000,value:order.internalNote});
                const buttons=node('div',null,{class:'row'});
                const modal=popForm('Chỉnh sửa đơn '+code,form);
                buttons.append(tool('Quay lại','arrow-left',()=>modal.close(),'outline'),action('Lưu thay đổi',null,true));
                form.append(buttons);
            },'outline');
            edit.dataset.editRecipient='';footer.append(edit);
        }
        const goods=node('section'),bill=node('div',null,{class:'bill'});
        body.append(recipient,goods);goods.append(node('h3','Sản phẩm'));
        const images=new Map();
        const lines=node('div',null,{class:'orderLines'});
        function addLine(item){
            const line=node('div',null,{class:'st-item'});
            const photo=node('img',null,{alt:'',width:52,height:52,src:'./assets/icons/favicon.svg'});
            images.set(photo,item.variantId);
            const copy=node('span');
            copy.append(node('b',formatOrderYarn(item)||item.productName),
                node('small',item.quantity+' × '+formatMoney(item.unitPrice)));
            line.append(photo,copy,node('b',formatMoney(item.quantity*item.unitPrice)));
            lines.append(line);
        }
        for(const item of order.singleItems??order.items)addLine(item);
        for(const gift of order.giftSets??[]){
            lines.append(node('h4',gift.name+' × '+gift.setQuantity+' bộ'));
            for(const item of gift.items)addLine({...item,quantity:item.quantity*gift.setQuantity});
        }
        fetchPurchaseData('./api/products').then(products=>{
            const urls=new Map(products.flatMap(p=>p.variants.map(v=>[v.id,purchaseProductImage(p)])));
            for(const [photo,id] of images)if(urls.get(id))photo.src='./'+urls.get(id);
        }).catch(()=>{});
        goods.append(lines,bill);
        for(const [label,amount] of [['Tiền hàng',order.subtotal],['Giảm giá',-order.productDiscount],['Voucher',-order.voucherDiscount],['Phí vận chuyển',order.shippingFee],['Phí giao lại',order.redeliveryFee],['Tổng thanh toán',order.total]]){
            if(!amount&&['Giảm giá','Voucher','Phí giao lại'].includes(label))continue;
            const row=node('div');
            row.append(label,node(label==='Tổng thanh toán'?'strong':'b',formatMoney(amount)));
            bill.append(row);
        }
        bill.append(node('small','Phương thức thanh toán: '+(order.paymentMethod==='cod'?'COD':'VNPay')+' — '+labelFor(order.paymentStatus)));
        detail.addEventListener('close',()=>detail.remove());
        detail.addEventListener('click',e=>{if(e.target===detail && e.clientX<detail.getBoundingClientRect().left)detail.close()});

        if (order.status === 'pending') footer.append(action('Xác nhận đơn',async ()=>{
            await api(ordersPath(code) + '/confirm',{});
            await browse('orders',code);
        }));
        const next = adminState.presentation&&order.recipient.startsWith('[Mẫu] ')?null:{
            awaiting_payment:['cancelled'],pending:['cancelled'],confirmed:['preparing','cancelled'],
            preparing:['shipping','cancelled'],shipping:['completed','delivery_failed'],
            delivery_failed:['shipping','cancelled','return_stock'],cancelled:['return_stock'],
        }[order.status];
        if (next?.length) {
            const form = createForm(async instance=>{
                const data = getFields(instance);
                for (const name of ['customerAgreed','checked','customerFault','customerNotified']) {
                    data[name] = instance.elements[name]?.checked ?? false;
                }
                data.customerCancelled = data.action === 'cancelled' && Boolean(instance.elements.customerCancelled?.checked);
                data.collected = data.action === 'completed' && Boolean(instance.elements.collected?.checked);
                if (data.returnCost) data.returnCost = Number(data.returnCost);
                else delete data.returnCost;
                data.redeliveryFee = Number(data.redeliveryFee || 0);
                if (data.agreedAt) data.agreedAt = new Date(data.agreedAt).toISOString();
                await api(ordersPath(code) + '/status',data);
                await browse('orders',code);
            });
            const status = field(form,'Trạng thái','action',{choices:next.map(value=>[value,orderStatusLabel(value)])});
            field(form,'Lý do hoặc ghi chú','reason',{ maxlength:500 });
            if (next.includes('cancelled')) {
                addStatusCheckbox(form,status,'cancelled','Do khách yêu cầu hủy','customerCancelled');
            }
            if (next.includes('completed')) {
                const redeliveryFeeDue = order.paymentMethod === 'sandbox' && order.redeliveryFee > 0
                    && order.paidAmount === order.total - order.redeliveryFee;
                if (order.paymentMethod === 'cod') {
                    addStatusCheckbox(form,status,'completed','Xác nhận đã thu tiền','collected');
                } else if (redeliveryFeeDue) {
                    addStatusCheckbox(form,status,'completed','Xác nhận đã thu phí giao lại','collected');
                }
            }
            if (order.status === 'delivery_failed') {
                field(form,'Khách đồng ý giao lại','customerAgreed',{type:'checkbox'});
                field(form,'Khách đồng ý lúc','agreedAt',{type:'datetime-local'});
                field(form,'Phí giao lại','redeliveryFee',{type:'number',min:0});
                field(form,'Lỗi khách đã xác minh','customerFault',{type:'checkbox'});
                field(form,'Đã thông báo khoản khấu trừ','customerNotified',{type:'checkbox'});
                field(form,'Chi phí giao và hoàn thực tế','returnCost',{type:'number',min:0});
            } else form.append(node('input',null,{name:'customerAgreed',type:'checkbox',hidden:''}));
            if (next.includes('return_stock')) field(form,'Đã kiểm hàng hoàn và có thể bán lại','checked',{type:'checkbox'});
            else form.append(node('input',null,{name:'checked',type:'checkbox',hidden:''}));
            form.append(action('Lưu trạng thái',null,true));
            const title=({confirmed:'Chuẩn bị hàng',preparing:'Bắt đầu giao',shipping:'Xác nhận đã giao',cancelled:'Hoàn kho',delivery_failed:'Xử lý giao lại'})[order.status]||'Hủy đơn';
            const change=action(title,()=>{
                status.value=next[0];
                status.dispatchEvent(new Event('change'));
                form.reset();
                status.dispatchEvent(new Event('change'));
                const info=node('div',null,{class:'shipHead step-preview'});
                info.append(badge(orderStatusLabel(order.status)),icon('arrow-right'),badge(orderStatusLabel(status.value)));
                status.onchange=()=>info.lastChild.replaceWith(badge(orderStatusLabel(status.value)));
                form.querySelector('.shipHead')?.remove();
                form.prepend(info);
                info.before(node('small','Mã đơn '+code));
                popForm(title,form);
            });
            change.dataset.step='true';
            if(order.status==='pending'){
                change.className='outline';footer.insertBefore(change,footer.lastChild);
            }else footer.append(change);
        }
        if(order.internalNote){
            const note=node('section',null,{class:'internal'});
            note.append(node('h3','Ghi chú nội bộ'),node('p',order.internalNote));body.append(note);
        }

        const events=node('ul'),history=node('section');
        const labels={created:'Đặt hàng',placed:'Đặt hàng',confirmed:'Đã xác nhận',recipient_updated:'Cập nhật người nhận',return_stock:'Đã hoàn kho',paid:'Đã thanh toán',payment_received:'Đã nhận thanh toán',redelivery:'Giao lại'};
        for(const event of [...(order.events||[])].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))){
            const title=labels[event.event]||labelFor(event.event);
            const item=node('li');
            item.append(node('b',title===event.event?'Cập nhật đơn hàng':title),node('small',stamp(event.at)));
            if(event.details?.reason)item.append(node('p',event.details.reason));
            events.append(item);
        }
        history.append(node('h3','Lịch sử đơn hàng'),events);
        body.append(history,footer);
        return detail;
    }

    function listOrders() {
        const params = new URLSearchParams(adminState.orderFilters);
        return api('/admin/orders' + (params.size ? '?' + params : ''));
    }

    let orderSelection=null;
    function ordersView(orders,detail,id){
        const view=document.createDocumentFragment();
        const formatDate=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric'});
        const formatHour=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
        function when(row){
            const date=new Date(row.createdAt);
            const stamp=node('span',null,{class:'stamp'});
            stamp.append(node('span',formatHour.format(date)),node('span',formatDate.format(date)));
            return stamp;
        }
        function age(row){
            const n=Math.max(0,Math.floor((Date.now()-Date.parse(row.createdAt))/60000));
            return n>=1440?Math.floor(n/1440)+' ngày trước':n>=60?Math.floor(n/60)+' giờ trước':n?n+' phút trước':'Vừa xong';
        }
        const open=async(row,edit=false)=>{
            const dialog=await readyDetail(row.code);
            panel.append(dialog);
            dialog.showModal();
            if(edit)dialog.querySelector('[data-edit-recipient]')?.click();
        };
        const state=row=>orderStatusLabel(row.status);
        const grid=listing(view,'orders',orders,['Mã đơn','Khách hàng','Thời gian đặt','Đặt cách đây','Tổng tiền','Thanh toán','Trạng thái'],
            row=>[node('b',row.code),customerCell(row.recipient,row.studio_avatar),when(row),age(row),formatMoney(row.total),row.paymentMethod==='cod'?'COD':'VNPay',badge(state(row))],
            {open,status:state,filter:orderSelection?.filter,states:readyStatuses.filter(s=>orders.some(o=>o.status===s)||['pending','preparing','shipping','completed','cancelled'].includes(s)).map(orderStatusLabel),
            more:(row,add)=>{
                add('Chỉnh sửa','pencil',()=>open(row,true));
                add('Thao tác khác','ellipsis',()=>{
                    const box=node('div',null,{class:'order-fields'});
                    const d=popForm(row.code,box);
                    box.append(action('Sao chép mã đơn',()=>navigator.clipboard.writeText(row.code)));
                    if(['pending','confirmed','preparing','awaiting_payment'].includes(row.status))box.append(action('Hủy đơn',async()=>{
                        d.close();await open(row);
                        panel.querySelector('dialog[open] [data-step]')?.click();
                        const select=panel.querySelector('dialog[open] [name=action]');
                        if(select?.querySelector('[value=cancelled]')){select.form.hidden=false;select.value='cancelled';select.dispatchEvent(new Event('change'));select.form.elements.reason?.focus()}
                    }));
                });
            }});
        if(allowed('variants'))toolbar(view,tool('Tạo đơn hàng','plus',()=>newRequest(),'primary'));
        grid.body.closest('table').className='orders-live';
        if(orderSelection){
            grid.search.value=orderSelection.search;
            orderSelection=null;
            grid.render();
        }
        const dated=adminState.orderFilters.from&&adminState.orderFilters.to;
        const range=picker(dated?adminState.orderFilters:adminState.dashboardFilters,values=>{
            orderSelection={filter:grid.filter,search:grid.search.value};
            adminState.orderFilters={...adminState.orderFilters,...values};
            return browse('orders');
        });
        const summary=range.querySelector('summary');
        summary.title='Lọc theo ngày đặt hàng';
        if(!dated)summary.replaceChildren(icon('calendar-days'),'Tất cả ngày');
        grid.tools.append(range);
        if(Object.values(adminState.orderFilters).some(Boolean))grid.tools.append(tool('Xóa bộ lọc','x',()=>openOrders(),'link'));
        grid.search.placeholder='Tìm mã đơn hoặc khách hàng…';
        grid.search.addEventListener('keydown',e=>{
            if(e.key==='Enter'&&/^lenly-/i.test(grid.search.value.trim())){
                adminState.orderFilters.q=grid.search.value.trim();
                browse('orders');
            }
        });
        if(orders.length===100)grid.search.placeholder='Tìm trong 100 đơn gần nhất…';
        let busy=false;
        const clock=setInterval(async()=>{
            if(!grid.card.isConnected)return clearInterval(clock);
            if(busy||document.hidden||panel.querySelector('dialog[open]'))return;
            busy=true;
            try{
                const fresh=await listOrders();
                if(!grid.card.isConnected)return;
                orders.splice(0,orders.length,...fresh);
                grid.render();
            }catch(error){
                if([401,403].includes(error.status))location.reload();
                else notice('Đang chờ kết nối lại.',true);
            }finally{busy=false}
        },12000);
        if(detail)view.append(detail);
        return [view];
    }
    async function openOrders(status = '') {
        adminState.orderFilters = status ? {status,...adminState.dashboardFilters} : {};
        await browse('orders');
        if (!layout.hidden) find('#admin-section-title')?.focus();
    }

    return { readyDetail, listOrders, ordersView, openOrders };
}
