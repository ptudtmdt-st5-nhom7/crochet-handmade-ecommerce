import { action, api as request, createForm, field, formatMoney, formatTime, getFields, labelFor, node } from '../api/order-api.js';

export function createCustomView({
    adminState, api, customPath, tool, popForm, listing, badge, previewRequests,
    customerCell, browse
}) {
    function requestList(view,rows){
        const states=['Chờ báo giá','Đã báo giá','Đã duyệt','Đang làm','Hoàn thành','Đã hủy'];
        const steps=['Gửi báo giá','Ghi nhận khách duyệt','Bắt đầu làm','Hoàn thành'];
        const stage={review:0,needs_info:0,quoted:1,accepted:2,awaiting_deposit:2,queued:2,crafting:3,packed:3,shipping:3,delivery_failed:3,completed:4};
        for(const r of rows){
            r.code='YC-'+r.id.slice(0,8).toUpperCase();
            r.step=stage[r.order_status||r.status]??5;
            if(adminState.presentation&&r.presentationSample){
                const [code,step,price]=r.subject.includes('Thỏ')?['YC012',0,null]:r.subject.includes('Bó hoa')?['YC011',3,420000]:['YC010',1,160000];
                if(!previewRequests.has(r.id))previewRequests.set(r.id,{code,step,price});
                Object.assign(r,previewRequests.get(r.id));
            }
        }
        const status=r=>states[r.step];
        const headers=['Mã yêu cầu','Khách hàng','Mẫu đặt làm','Hạn giao','Báo giá','Trạng thái'];
        const cells=r=>[node('b',r.code,{title:r.id}),customerCell(r.recipient||'Khách hàng',r.studio_avatar),r.subject,r.requested_date.split('-').reverse().join('/'),r.price==null?'—':formatMoney(r.price),badge(status(r))];
        function change(r,mode){
            const next=mode==='next',cancel=mode==='cancel';
            const form=createForm(async f=>{
                const values=getFields(f);
                const patch=previewRequests.get(r.id);
                if(values.price)patch.price=Number(values.price);
                if(values.subject)patch.subject='[Mẫu] '+values.subject.trim();
                if(values.date)patch.requested_date=values.date;
                if(next)patch.step++;
                if(cancel)patch.step=5;
                await browse('custom');
            });
            form.append(node('b',r.code+' — '+r.subject));
            if(!next&&!cancel){
                field(form,'Mẫu đặt làm','subject',{value:r.subject.replace(/^\[Mẫu\] /,''),required:''});
                field(form,'Hạn giao','date',{type:'date',value:r.requested_date,required:''});
            }
            if(!cancel&&(next?r.step===0:r.step>0))field(form,'Báo giá (₫)','price',{type:'number',min:1000,value:r.price,required:''});
            if(next&&r.step===1)field(form,'Khách đã đồng ý với báo giá','agree',{type:'checkbox',required:''});
            form.append(node('small','Chỉ áp dụng cho yêu cầu mẫu trong phiên này.'),action(cancel?'Xác nhận hủy':next?'Xác nhận':'Lưu thay đổi',null,true));
            const dialog=popForm(cancel?'Hủy yêu cầu':next?steps[r.step]:'Chỉnh sửa yêu cầu',form);
            form.lastChild.before(tool('Quay lại','arrow-left',()=>{dialog.close();open(r)},'outline'));
        }
        async function open(r){
            const box=node('div',null,{class:'request-info'});
            cells(r).forEach((cell,i)=>{
                const line=node('div');line.append(node('span',headers[i]),cell);box.append(line);
            });
            if(!r.presentationSample)box.append(await customDetail(r.id));
            else if(r.step<4){
                const footer=node('footer');
                footer.append(tool('Chỉnh sửa','pencil',()=>{dialog.close();change(r,'edit')},'outline'),tool(steps[r.step],'arrow-right',()=>{dialog.close();change(r,'next')},'primary'));
                box.append(footer);
            }
            const dialog=popForm('Đặt làm theo yêu cầu',box,true);
        }
        listing(view,'custom',rows,headers,cells,{status,states,open,demoActions:true,
            more:(r,add)=>{
                add('Chỉnh sửa','pencil',r.step>=4?null:()=>r.presentationSample?change(r,'edit'):open(r));
                if(r.presentationSample)add('Hủy yêu cầu','trash-2',r.step>=4?null:()=>change(r,'cancel'));
            }});
    }


    async function customDetail(id) {
        const data = await api(customPath(id));
        const { request,quotes,order,attachments,events } = data;
        const block = node('div',null,{ class:'admin-order-detail' });
        block.append(node('h3',request.details.subject),badge(labelFor(request.status)),
            node('p',[request.details.color,request.details.size,'Số lượng ' + request.quantity,labelFor(request.status)].filter(Boolean).join(' · ')),
            node('p','Ngày khách muốn nhận: ' + request.requested_date.slice(0,10)),node('p',request.details.note));
        for (const image of attachments) block.append(node('a','Ảnh tham khảo',{ href:'./api/order-flow' + customPath(id) + '/images/' + image.id,
            rel:'noopener',target:'_blank' }));
        if (['review','needs_info','quoted'].includes(request.status)) {
            const form = createForm(async instance=>{
                const payload = getFields(instance);
                payload.unitPrice = Number(payload.unitPrice);
                await api(customPath(id) + '/review',payload);
                await browse('custom',id);
            });
            field(form,'Phản hồi','action',{choices:[['quote',request.kind === 'F12' ? 'Xác nhận nhận làm' : 'Gửi báo giá'],
                ['needs_info','Cần bổ sung'],['rejected','Từ chối']]});
            field(form,'Ngày shop dự kiến','promisedDate',{type:'date'});
            if(request.kind==='F13')field(form,'Đơn giá (₫)','unitPrice',{type:'number',min:1000});
            field(form,'Ghi chú hoặc lý do','note',{type:'textarea',maxlength:1000});
            form.append(action('Gửi phản hồi',null,true));
            block.append(form);
        }
        if (order) {
            block.append(node('p',[labelFor(order.status),labelFor(order.payment_status),'Đã thu ' + formatMoney(order.paid_amount),
                'Còn ' + formatMoney(order.remaining),'Dự kiến ' + order.promised_date].join(' · ')));
            const next = {awaiting_deposit:['cancelled'],queued:['crafting','reschedule','cancelled'],
                crafting:['packed','reschedule','cancelled'],packed:['shipping','reschedule','cancelled'],
                shipping:['completed','delivery_failed'],delivery_failed:['shipping','cancelled']}[order.status];
            if (next) {
                const form = createForm(async instance=>{
                    const data = getFields(instance);
                    for (const key of ['collected','customerAgreed']) data[key] = instance.elements[key].checked;
                    await api(customPath(id) + '/progress',data);
                    await browse('custom',id);
                });
                field(form,'Tiến độ','action',{choices:next.map(value=>[value,labelFor(value)])});
                field(form,'Ngày dự kiến mới','promisedDate',{type:'date'});
                field(form,'Ghi chú hoặc lý do','note',{maxlength:1000});
                field(form,'Đã nhận đủ tiền còn lại','collected',{type:'checkbox'});
                field(form,'Nguyên nhân hủy đã xác minh','cause',{choices:[
                    ['','Chọn nếu hủy đơn đã thu tiền'],['shop','Lỗi shop'],['customer','Khách đổi ý hoặc từ chối nhận'],
                    ['carrier','Lỗi đơn vị vận chuyển'],
                ]});
                field(form,'Khách đồng ý giao lại','customerAgreed',{type:'checkbox'});
                form.append(action('Cập nhật tiến độ',null,true));
                block.append(form);
            }
        }
        const history = node('ul');
        for (const quote of quotes) history.append(node('li',
            ['Báo giá v' + quote.version,labelFor(quote.status),formatMoney(quote.subtotal + quote.shipping_fee),formatTime(quote.expires_at)].join(' · ')));
        for(const event of [...events].sort((a,b)=>Date.parse(b.occurred_at)-Date.parse(a.occurred_at))){
            const line=node('li');
            line.append(node('b',labelFor(event.event)),node('small',formatTime(event.occurred_at,'Asia/Ho_Chi_Minh')));
            if(event.details?.note)line.append(node('p',event.details.note));
            history.append(line);
        }
        const trail=node('div',null,{class:'orderBody'});
        trail.append(node('h3','Lịch sử'),history);block.append(trail);
        return block;
    }

    return { requestList, customDetail };
}
