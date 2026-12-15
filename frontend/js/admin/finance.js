import { comparison, picker, compareState, calculate } from '../pages/studio.js?v=20261215-9';
import { action, createForm, field, formatMoney, formatTime, getFields, labelFor, node } from '../api/order-api.js';

export function createFinanceView({
    adminState, api, sectionPath, tool, popForm, toolbar, listing, photo, badge,
    customerCell, go, browse
}) {
    function compareControl(section){
        const prior=comparison(adminState.dashboardFilters);
        const trigger=action(compareState.mode==='off'?'Thêm so sánh ▾':'So với '+[prior.from,prior.to].map(d=>d.split('-').reverse().join('/')).join(' – ')+' ▾',()=>{
            const box=node('div',null,{class:'order-fields'});
            const dialog=popForm('Kỳ so sánh',box);
            function set(mode,range){
                compareState.mode=mode;compareState.range=range;
                dialog.close();return browse(section);
            }
            for(const [mode,title] of [['auto','Kỳ liền trước'],['year','Cùng kỳ năm trước'],['off','Không so sánh']]){
                box.append(tool(title,compareState.mode===mode?'check':'chevron-right',()=>set(mode),'outline'));
            }
            box.append(node('b','Kỳ tự chọn'),picker(prior,r=>set('custom',r)));
        });
        trigger.className='cmpLink';
        return trigger;
    }
    function periodBar(view,section){
        const update=r=>{adminState.dashboardFilters=r;return browse(section)};
        const bar=node('div',null,{class:'buckets'});
        const type=node('select',null,{'aria-label':'Kỳ báo cáo'});
        const [y,m]=adminState.dashboardFilters.from.split('-').map(Number);
        const iso=d=>d.toISOString().slice(0,10);
        const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
        function period(size,offset=0){
            const start=Math.floor((m-1)/size)*size+offset*size;
            return {from:iso(new Date(Date.UTC(y,start,1))),to:iso(new Date(Date.UTC(y,start+size,0)))};
        }
        type.append(new Option('Tùy chỉnh',''),new Option('Theo tháng','1'),new Option('Theo quý','3'));
        type.firstChild.disabled=true;
        for(const size of [1,3])if(period(size).from===adminState.dashboardFilters.from&&period(size).to===adminState.dashboardFilters.to)type.value=size;
        type.onchange=()=>update(period(+type.value));
        const size=Number(type.value)||1;
        const step=n=>tool('',n===1?'chevron-right':'chevron-left',()=>update(period(size,n)),'mini');
        const prev=step(-1),next=step(1);
        next.disabled=period(size,1).from>now;
        prev.title='Kỳ trước';next.title='Kỳ sau';
        bar.append(type,prev,node('b',(size===3?'Quý '+Math.ceil(m/3):'Tháng '+m)+' / '+y),next);
        view.append(bar);toolbar(view,picker(adminState.dashboardFilters,update));
    }
    async function studioPage(section,view){
        const query=r=>'?'+new URLSearchParams(r);
        const financial=['profitReport','financeReport'].includes(section);
        if(financial||['salesReport','buyerReport'].includes(section))periodBar(view,section);
        if(financial){
            const prior=comparison(adminState.dashboardFilters);
            const compare=compareState.mode!=='off';
            const load=range=>api(sectionPath('dashboard')+query(range)).then(x=>calculate(x.daily,true));
            const [a,b]=await Promise.all([load(adminState.dashboardFilters),compare?load(prior):null]);
            const label=r=>[r.from,r.to].map(d=>d.split('-').reverse().join('/')).join(' – ');
            const money=n=>n==null?'Chưa đủ dữ liệu':formatMoney(n);
            const box=node('div',null,{class:'card profitIntro'});
            const partial=a.missing||b?.missing;
            box.append(node('div',a.missing?'Lợi nhuận tạm tính':'Lợi nhuận trước thuế'),node('strong',money(a.profit)),node('small',a.missing?a.pending?'Doanh thu chưa tính lãi '+money(a.pending):a.estimated+' đơn dùng giá vốn ước tính'+' theo định mức':'Doanh thu đơn hoàn thành trừ giá vốn và chi phí vận hành.'),compareControl(section),tool('Về Dashboard','arrow-left',()=>go('dashboard'),'outline'));
            view.append(box);
            const rows=[['Doanh thu đơn hoàn thành',v=>v.revenue],...(a.pending||b?.pending?[['Doanh thu chờ giá vốn',v=>v.pending||0]]:[]),[partial?'Giá vốn tạm tính':'Giá vốn hàng bán',v=>v.cost],[partial?'Lãi gộp tạm tính':'Lợi nhuận gộp',v=>v.profit==null?null:v.profit+v.expense],['Chi phí vận hành',v=>v.expense],[partial?'Lợi nhuận tạm tính':'Lợi nhuận trước thuế',v=>v.profit]];
            if(section==='financeReport')rows.push(['Biên lợi nhuận trước thuế',v=>!v.missing&&v.revenue&&v.profit!=null?v.profit*100/v.revenue:null,true]);
            listing(view,section,rows,['Chỉ tiêu',label(adminState.dashboardFilters),...(compare?[label(prior),'Chênh lệch']:[])],([name,read,pct])=>{
                const fmt=v=>pct?v==null?'—':v.toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':money(v);
                const n=read(a),p=b&&read(b);
                return [name,fmt(n),...(compare?[fmt(p),n==null||p==null?'—':pct?(n-p).toLocaleString('vi-VN',{maximumFractionDigits:1})+' điểm %':money(n-p)]:[])];
            });
            return;
        }
        const rows=await api(sectionPath(section)+(['salesReport','buyerReport'].includes(section)?query(adminState.dashboardFilters):''));
        const report={
            salesReport:[['Sản phẩm','Đã bán','Tiền hàng','Lãi gộp'],r=>[photo(r),r.sold,formatMoney(r.revenue),r.profit==null?'—':formatMoney(r.profit)],'Lãi gộp phân bổ giá vốn và giảm giá theo tỷ trọng tiền hàng của từng món, chưa gồm phí vận chuyển.'],
            buyerReport:[['Khách hàng','Số đơn','Chi tiêu','Trung bình mỗi đơn'],r=>[customerCell(r.display_name,r.studio_avatar),r.purchases,formatMoney(r.spent),formatMoney(Math.round(r.spent/r.purchases))],'Chỉ tính đơn đã hoàn thành của khách có tài khoản.'],
            stockReport:[['Sản phẩm','Tồn khả dụng','Giá trị tồn ước tính','Trạng thái'],r=>[photo(r),r.available,r.cost==null?'Chưa có định mức':formatMoney(r.inventory_value),badge(+r.available===0?'Hết hàng':+r.available<=5?'Sắp hết':'Còn hàng')],'Giá trị ước tính theo định mức nguyên liệu hiện tại, chưa tính công làm.'],
            history:[['Thời gian','Người thực hiện','Thao tác','Đối tượng'],r=>[formatTime(r.occurred_at),({customer:'Khách hàng',admin:'Quản trị viên'})[r.actor]||r.actor,({saved:'Lưu thay đổi',created:'Đặt hàng',placed:'Đặt hàng',recipient_updated:'Sửa người nhận'})[r.event]||labelFor(r.event),r.subject]]
        }[section];
        if(report){
            if(report[2])view.append(node('p',report[2],{class:'sub'}));
            listing(view,section,rows,report[0],report[1]);return;
        }
        if(section==='settings'){
            const titles={name:'Tên cửa hàng',email:'Email liên hệ',address:'Địa chỉ',zone:'Múi giờ',currency:'Đơn vị tiền'};
            listing(view,section,rows,['Thiết lập','Giá trị'],r=>[titles[r.id],r.value||'Chưa nhập'],{eye:false,more:(r,add)=>add('Chỉnh sửa','pencil',['zone','currency'].includes(r.id)?null:()=>{
                const form=createForm(async f=>{await api(sectionPath(section),{id:r.id,...getFields(f)});await browse(section)});
                field(form,titles[r.id],'value',{value:r.value,type:r.id==='email'?'email':'text',required:'',maxlength:180});
                form.append(action('Lưu thay đổi',null,true));popForm('Cài đặt cửa hàng',form);
            })});return;
        }
        const products=await api(sectionPath('products'));
        view.append(node('p','Giá vốn mỗi sản phẩm bằng tổng lượng dùng nhân đơn giá từng nguyên liệu. Các dòng [Ước tính] dùng giá tham khảo, chưa gồm công làm. Đơn đã chốt giá vốn giữ nguyên.',{class:'sub'}));
        function edit(r={}){
            const form=createForm(async f=>{
                const d=getFields(f);
                await api(sectionPath(section),{...d,id:r.id,quantity:Number(d.quantity),price:Number(d.price)});await browse(section);
            });
            field(form,'Thành phẩm','productId',{choices:products.map(p=>[p.id,p.name]),value:r.product_id,required:''});
            field(form,'Nguyên liệu','material',{value:r.material,required:''});
            field(form,'Định mức','quantity',{type:'number',step:0.01,min:0.01,value:r.quantity,required:''});
            field(form,'Đơn vị tính','unit',{value:r.unit,placeholder:'g, cái, mét…',required:''});
            field(form,'Đơn giá (₫)','price',{type:'number',min:0,value:r.price,required:''});
            form.append(action('Lưu thay đổi',null,true));popForm('Định mức nguyên liệu',form);
        }
        toolbar(view,tool('Thêm định mức','plus',()=>edit(),'primary'));
        const totals=new Map();
        for(const row of rows){
            const cents=Math.round(Number(row.quantity)*100)*Number(row.price);
            totals.set(row.product_id,(totals.get(row.product_id)||0)+cents);
        }
        listing(view,section,rows,['Sản phẩm','Nguyên liệu','Định mức','Đơn giá','Thành tiền','Giá vốn / SP'],r=>[photo({...r,id:r.product_id}),r.material,Number(r.quantity)+' '+r.unit,formatMoney(r.price),formatMoney(Math.round(r.price*r.quantity)),node('b',formatMoney(Math.round(totals.get(r.product_id)/100)))],{edit,eye:false,more:(r,add)=>add('Xóa','trash-2',async()=>{if(confirm('Xóa định mức '+r.material+'?')){await api(sectionPath(section),{id:r.id,remove:true});await browse(section)}})});
    }
    function cashForm(row){
        const id=row?.id.split(' / ')[0];
        const form=createForm(async f=>{
            const data=getFields(f);
            await api(sectionPath('cash'),{...data,id,amount:Number(data.amount)*Number(data.direction)});await browse('cash');
        });
        field(form,'Giao dịch','title',{required:'',value:row?.id.split(' / ').slice(1).join(' / ')});
        field(form,'Loại','direction',{choices:[['1','Thu'],['-1','Chi']],value:row?.amount<0?'-1':'1'});
        field(form,'Ngày','day',{type:'date',required:'',value:row?.day});
        field(form,'Phương thức','method',{required:'',value:row?.method});
        field(form,'Số tiền (₫)','amount',{type:'number',min:1,required:'',value:row?Math.abs(row.amount):''});
        form.append(node('small','Giao dịch thủ công chỉ ghi vào dòng tiền. Không nhập lại khoản thu đơn hoặc chi phí đã ghi nhận.'),action('Lưu giao dịch',null,true));
        if(row)form.append(tool('Xóa','trash-2',async()=>{if(confirm('Xóa giao dịch này?')){await api(sectionPath('cash'),{id,remove:true});await browse('cash')}},'outline'));
        popForm('Giao dịch thu chi',form);
    }


    document.addEventListener('studio-profit',()=>go('profitReport'));

    return { studioPage, cashForm };
}
