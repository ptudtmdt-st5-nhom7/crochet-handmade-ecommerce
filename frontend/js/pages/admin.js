import { icon } from './studio-icons.js';
import { ledger, month, comparison, calculate } from './studio.js?v=20261215-9';
import { action, api as request, createForm, field, find, formatMoney, formatTime, getFields, labelFor, node, notice } from '../api/order-api.js';
import { createTablesView } from '../admin/tables.js';
import { createEditorView } from '../admin/editor.js';
import { createProductsView } from '../admin/products.js';
import { createCustomersView } from '../admin/customers.js';
import { createOrdersView } from '../admin/orders.js';
import { createCustomView } from '../admin/custom.js';
import { createFinanceView } from '../admin/finance.js';
import { createDashboardView } from '../admin/dashboard.js';
import { installStaffChatDock, supportView } from '../components/support-chat.js';

const adminState = {
    presentation: false,
    onlineCustomEnabled: false,
    orderFilters: {},
    dashboardFilters: month(),
    productRange: null
};

function api(path,data){
    if(adminState.presentation && data===undefined && /^\/admin\/(orders|custom|manage\/)/.test(path)){
        path+=(path.includes('?')?'&':'?')+'presentation=1';
    }
    return request(path,data);
}
async function configurePresentation(){
    const local=['127.0.0.1','localhost'].includes(location.hostname);
    const res=await fetch('/health',{cache:'no-store'}).catch(()=>null);
    if(res?.headers.get('X-Lenly-Preview')!=='available')return;
    adminState.presentation=(localStorage.getItem('studio.presentation')??(local?'on':'off'))==='on';
    const choice=node('select',null,{'aria-label':'Nguồn dữ liệu',class:'source-choice'});
    choice.append(new Option('Thật + mẫu','on'),new Option('Chỉ dữ liệu thật','off'));
    choice.value=adminState.presentation?'on':'off';
    choice.title='Dữ liệu mẫu chỉ dùng khi trình bày. Đơn mới và các thay đổi được lưu thật.';
    choice.onchange=()=>{localStorage.setItem('studio.presentation',choice.value);location.reload()};
    find('[data-alerts]').before(choice);
}
const login = find('[data-admin-login]');
const menu = find('[data-admin-sections]');
const panel = find('[data-admin-work]');
const layout = find('[data-admin-layout]');
const showStaffChatDock = installStaffChatDock(layout, id => browse('support', id));
const menuToggle = find('[data-admin-menu-toggle]');
const signout = find('[data-admin-signout]');
const extraPages={materials:'Định mức nguyên liệu',profitReport:'Doanh thu & lợi nhuận',salesReport:'Báo cáo bán hàng',stockReport:'Báo cáo tồn kho',buyerReport:'Báo cáo khách hàng',financeReport:'Báo cáo tài chính',settings:'Cài đặt cửa hàng',history:'Nhật ký hoạt động'};
const sections = {...extraPages,
    expenses:'Chi phí',costs:'Giá vốn',cash:'Dòng tiền',dashboard:'Tổng quan kinh doanh', orders:'Đơn hàng', support:'Tin nhắn', custom:'Đặt làm theo yêu cầu', categories:'Danh mục',
    products:'Sản phẩm', variants:'Quản lý kho', gifts:'Bộ quà', vouchers:'Voucher',
    promotions:'Khuyến mãi', shipping:'Phí giao hàng', reviews:'Đánh giá sản phẩm',users:'Khách hàng', staff:'Nhân viên & phân quyền', refunds:'Hoàn tiền',
};
let allowedSections = null;
const menuGroups = [
    ['Bán hàng',['orders','support','custom','refunds']],
    ['Hàng hóa',['products','categories','variants','materials','gifts']],
    ['Khách hàng',['users','reviews']],
    ['Marketing',['vouchers','promotions']],
    ['Tài chính',['costs','expenses','profitReport','cash']],
    ['Báo cáo',['salesReport','stockReport','buyerReport','financeReport']],
    ['Hệ thống',['shipping','settings','history','staff','dashboard']],
];
const labels = {
    id:'Mã', name:'Tên', categoryId:'Mã danh mục', description:'Mô tả', image:'Đường dẫn ảnh',
    material:'Chất liệu', displayOrder:'Thứ tự', customEnabled:'Nhận đặt làm', isActive:'Đang bật',
    productId:'Mã sản phẩm', color:'Màu', size:'Kích thước', price:'Đơn giá (₫)', stock:'Số lượng thực tế',
    code:'Mã voucher', kind:'Loại voucher', amount:'Mức giảm', minimum:'Tiền hàng tối thiểu',
    maxUses:'Số lượt tối đa', maxDiscount:'Số tiền giảm tối đa', startsAt:'Bắt đầu', endsAt:'Hết hạn',
    returnOnCustomerCancel:'Trả lượt khi khách tự hủy', percent:'Phần trăm',
    combinable:'Kết hợp voucher', role:'Quyền người dùng',
};
const numeric = new Set(['displayOrder','price','stock','amount','minimum','maxUses','maxDiscount','percent']);
const checks = new Set(['customEnabled','isActive','returnOnCustomerCancel','combinable']);
const definitions = {
    categories:['id','name'], products:['id','categoryId','name','description','image','material','displayOrder','customEnabled','isActive'],
    variants:['id','productId','name','color','size','price','stock','isActive'], gifts:['id','name','isActive'],
    vouchers:['code','kind','amount','minimum','maxUses','maxDiscount','categoryId','productId','startsAt','endsAt','returnOnCustomerCancel','isActive'],
    promotions:['productId','percent','startsAt','endsAt','combinable','isActive'],
    users:['role','isActive'],
};
const required = new Set(['id','name','description','categoryId','image','displayOrder','productId','price','stock','code','amount','maxUses','percent']);
const removableRecords = {
    categories:['danh mục', row => row.name],
    products:['sản phẩm', row => row.name],
    promotions:['khuyến mãi', row => `${row.product_id} · giảm ${row.percent}%`],
};
const choices = {
    kind:[['fixed','Số tiền cố định'],['percent','Phần trăm']],
    role:[['customer','Khách hàng'],['admin','Quản trị']],
};
const sourceName = key => key.replace(/[A-Z]/g, char=>'_' + char.toLowerCase());
const sectionPath = section => '/admin/manage/' + section;
const ordersPath = code => '/admin/orders/' + encodeURIComponent(code);
const customPath = id => '/admin/custom/' + encodeURIComponent(id);
const readyStatuses = ['awaiting_payment','pending','confirmed','preparing','shipping','delivery_failed','completed','cancelled','expired'];
const customStatuses = ['awaiting_deposit','queued','crafting','packed','shipping','delivery_failed','completed','cancelled'];
const orderStatusLabel = status => labelFor(status);

let showCustomHistory = false;

let browseVersion = 0;

function fill(container, content) {
    container.replaceChildren(...content);
    container.hidden = false;
}

find('[data-store]').onclick=()=>window.open('/','_blank','noopener');
function loginView() {
    showStaffChatDock(false);
    layout.hidden = signout.hidden = true;
    menuToggle.setAttribute('aria-expanded','false');
    const form = createForm(async instance=>{
        await api('/admin/login',getFields(instance));
        allowedSections = null;
        await browse(new URLSearchParams(location.search).get('view') === 'support' ? 'support' : 'dashboard');
    });
    field(form,'Mật khẩu quản trị','password',{ type:'password',required:'',autocomplete:'current-password' });
    form.append(action('Đăng nhập quản trị',null,true));
    fill(login,[find('.brand').cloneNode(true),node('h1','Đăng nhập quản trị'),form,node('a','Đăng nhập bằng tài khoản Lenly',{href:'../account.html'})]);
}

const roles = [
    ['customer','Khách hàng'], ['sales','Bán hàng'], ['stock','Kho hàng'],
    ['manager','Quản lý'], ['admin','Quản trị viên']
];

const previewRoles=new Map(),previewRequests=new Map();
function addExamples(key,rows){
    if(!adminState.presentation)return;
    if(key==='refunds'){
        for(const [code,amount,reason,status,date] of [
            ['HT021',159000,'Khách hủy trước khi giao','refund_pending','16'],
            ['HT020',85000,'Đổi mẫu sản phẩm','refunding','15'],
            ['HT019',45000,'Hoàn tiền món bị thiếu','refunded','13']
        ])rows.push({code:'[Mẫu] '+code,amount,reason,status,due_at:'2026-12-'+date+'T17:00:00+07:00',presentationSample:true});
    }
    if(key==='promotions'){
        for(const [id,percent,start,end,enabled] of [
            ['KC-001',15,'12-01','12-31',true],['HL-001',10,'12-20','12-25',true],
            ['TL-001',20,'12-05','12-28',false],['KC-002',12,'11-01','11-30',true]
        ])if(!rows.some(r=>r.product_id===id))rows.push({product_id:'[Mẫu] '+id,percent,starts_at:'2026-'+start+'T00:00:00+07:00',ends_at:'2026-'+end+'T23:59:59+07:00',enabled,presentationSample:true});
    }
    if(key==='cash'){
        rows.unshift({id:'Thu đơn online',kind:'manual',day:'2026-12-14',category:'VNPay Sandbox',amount:2800000,simulated:true,presentationSample:true});
        rows.sort((a,b)=>b.day.localeCompare(a.day));
    }
}

function otherTable(view,key,rows,catalog){
    const status=r=>{
        if(key==='gifts')return r.is_active?'Đang bán':'Tạm ẩn';
        if(key==='vouchers'&&r.used>=r.max_uses)return 'Đã kết thúc';
        if(!r.enabled)return 'Tạm dừng';
        if(r.ends_at&&new Date(r.ends_at)<new Date())return 'Đã kết thúc';
        if(r.starts_at&&new Date(r.starts_at)>new Date())return 'Sắp diễn ra';
        return 'Đang chạy';
    };
    const day=d=>d?new Date(d).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
    const defs={
        gifts:['Thêm bộ quà',['Tên bộ quà','Thành phần','Giá theo món','Trạng thái'],r=>[photo(r),r.items.filter(x=>x.quantity).map(x=>(catalog.find(v=>v.id===x.variantId)?.product_name||x.variantId)+' × '+x.quantity).join(', ')||'Tùy chọn',r.items.some(x=>x.quantity)?formatMoney(r.items.reduce((n,x)=>n+(catalog.find(v=>v.id===x.variantId)?.price||0)*x.quantity,0)):'Theo lựa chọn',badge(status(r))]],
        categories:['Thêm danh mục',['Danh mục','Đường dẫn','Số sản phẩm'],r=>[photo({...r,id:r.image_product_id}),r.id,r.product_count]],
        vouchers:['Tạo mã giảm giá',['Mã voucher','Giảm giá','Đơn tối thiểu','Đã dùng','Ngày hết hạn','Trạng thái'],r=>[node('b',(r.presentationSample?'[Mẫu] ':'')+r.code),r.kind==='percent'?r.amount+'%':formatMoney(r.amount),formatMoney(r.minimum),r.used+' / '+r.max_uses,day(r.ends_at),badge(status(r))]],
        promotions:['Thêm khuyến mãi',['Mã sản phẩm','Mức giảm','Bắt đầu','Kết thúc','Trạng thái'],r=>[r.product_id,r.percent+'%',day(r.starts_at),day(r.ends_at),badge(status(r))]]
    };
    const [add,headers,values]=defs[key];
    const edit=r=>popForm(r?'Chỉnh sửa '+(r.name||r.code||r.product_id):add,editor(key,r,catalog));
    listing(view,key,rows,headers,values,{edit,eye:key!=='categories',status:key==='categories'?null:status,states:key==='gifts'?['Đang bán','Tạm ẩn']:['Đang chạy','Sắp diễn ra','Tạm dừng','Đã kết thúc'],
        more:(row,button)=>{
            if(key==='gifts'){
                button('Xóa bộ quà','trash-2',row.id==='GIFT-TU-CHON'?null:async()=>{
                    if(!confirm('Xóa bộ quà '+row.name+'? Các đơn đã đặt vẫn giữ nguyên.'))return;
                    await api(sectionPath(key),{id:row.id,remove:true});await browse(key);
                });
            }else if(removableRecords[key]){
                button('Xóa','trash-2',row.product_count?null:async()=>{
                    if(!confirm('Xóa '+removableRecords[key][1](row)+'?'))return;
                    await api(sectionPath(key)+'/remove',{id:row.id});await browse(key);
                });
            }else button('Thao tác khác','ellipsis',status(row)==='Đã kết thúc'?null:()=>{
                const form=editor(key,row,catalog);
                const active=form.elements.isActive;
                active.checked=!active.checked;
                popForm(active.checked?'Bật lại':'Tạm dừng',form);
            });
        }});
    toolbar(view,tool(add,'plus',()=>edit(null),'primary'));
}

async function newRequest(custom=false){
    const [areas,products]=await Promise.all([api('/shipping-areas?level=province'),custom?api('/custom/templates'):api(sectionPath('variants'))]);
    const requestKey=crypto.randomUUID();
    const form=createForm(async f=>{
        const data=getFields(f);
        data.quantity=Number(data.quantity);
        if(custom){
            const result=await api('/admin/custom/new',{...data,kind:'F13'});
            await browse('custom',result.id);
            return;
        }
        data.items=[{variantId:data.variantId,quantity:data.quantity}];
        const quote=await api('/admin/orders/quote',data);
        if(!confirm('Tạo đơn COD cho '+data.recipient+'?\nTiền hàng '+formatMoney(quote.subtotal)+'\nPhí vận chuyển '+formatMoney(quote.shippingFee)+'\nTổng thanh toán '+formatMoney(quote.total)))return;
        const order=await api('/admin/orders/new',{...data,requestKey,quoteVersion:quote.quoteVersion});
        adminState.orderFilters={};savedFilters.delete('orders');await browse('orders',order.code);
    });
    field(form,'Người nhận','recipient',{required:'',maxlength:100});
    field(form,custom?'Email tài khoản khách hàng':'Email khách hàng','email',{type:'email',required:''});
    field(form,'Số điện thoại','phone',{type:'tel',required:''});
    field(form,'Tỉnh / Thành phố','areaId',{required:'',choices:[['','Chọn tỉnh / thành phố'],...areas.map(a=>[a.id,a.province])]});
    field(form,'Địa chỉ nhận hàng','address',{required:'',minlength:5});
    if(custom){
        field(form,'Mẫu tham chiếu tính giá vốn','variantId',{choices:[['','Thiết kế riêng, nhập giá vốn sau'],...products.filter(v=>! /^(VT|GQ)-/.test(v.id)).map(v=>[v.id,v.name+' / '+v.id])]});
        for(const [key,title] of [['subject','Mẫu đặt làm'],['color','Màu sắc'],['size','Kích thước']])field(form,title,key,{required:''});
        field(form,'Ngày khách muốn nhận','requestedDate',{type:'date',required:'',min:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(Date.now()+5*86400000)});
        field(form,'Ghi chú','note',{type:'textarea'});
    }else field(form,'Sản phẩm','variantId',{required:'',choices:products.filter(v=>v.is_active&&v.available>0).map(v=>[v.id,v.product_name+' / '+v.name+' / '+formatMoney(v.price)])});
    field(form,'Số lượng','quantity',{value:1,type:'number',min:1,max:custom?10:99,required:''});
    form.append(action(custom?'Lưu yêu cầu':'Xem tổng thanh toán',null,true));
    popForm(custom?'Thêm yêu cầu':'Tạo đơn hàng',form,true);
}

async function manage(section, view) {
    if(Object.hasOwn(extraPages,section))return studioPage(section,view);
    if (section === 'users' || section === 'staff') return people(view,await api(sectionPath('users')),section==='staff');
    const query = section === 'products' ? new URLSearchParams(adminState.productRange||adminState.dashboardFilters).toString() : section === 'dashboard'
        ? new URLSearchParams(Object.entries(adminState.dashboardFilters).filter(([,value])=>value)).toString()
        : '';
    const rows = await api(sectionPath(section) + (query ? '?' + query : ''));
    addExamples(section,rows);
    if(section==='reviews'){
        const status=r=>r.visible?'Hiển thị':'Tạm ẩn';
        const edit=row=>{
            const form=createForm(async f=>{
                await api(sectionPath(section),{id:row.order_id,productId:row.product_id,grouped:row.grouped,visible:f.elements.visible.checked,reply:f.elements.reply.value});
                await browse(section);
            });
            form.append(node('small',row.code+' / '+formatTime(row.created_at)),node('p',row.comment));
            field(form,'Phản hồi của cửa hàng','reply',{type:'textarea',value:row.reply,maxlength:500});
            field(form,'Hiển thị trên trang sản phẩm','visible',{type:'checkbox',value:row.visible});
            form.append(action('Lưu thay đổi',null,true));
            popForm('Phản hồi đánh giá',form);
        };
        listing(view,section,rows,['Sản phẩm','Khách hàng','Điểm','Nhận xét','Trạng thái'],
            r=>[photo({...r,id:r.product_id}),customerCell(r.recipient,r.studio_avatar),'★'.repeat(r.rating)+'☆'.repeat(5-r.rating),r.comment,badge(status(r))],
            {status,states:['Hiển thị','Tạm ẩn'],edit,editLabel:'Phản hồi',editIcon:'message-circle',more:(r,add)=>add(r.visible?'Ẩn đánh giá':'Hiển thị lại','ellipsis',async()=>{
                if(!confirm(r.visible?'Ẩn đánh giá này?':'Hiển thị lại đánh giá này?'))return;
                await api(sectionPath(section),{id:r.order_id,productId:r.product_id,grouped:r.grouped,reply:r.reply||'',visible:!r.visible});await browse(section);
            })});
        return;
    }
    if (['costs','expenses','cash'].includes(section)) {
        if(section==='costs')view.append(node('p','Giá vốn tự tính theo định mức khi giao thành công. Giá nhập tay được ưu tiên. Lãi gộp chưa trừ chi phí vận hành.',{class:'sub'}));
        const form=r=>ledger(section,r,()=>browse(section));
        const state=r=>section==='costs'?r.cost_amount!=null?'Đã nhập':r.estimate!=null?'Tự tính':'Thiếu định mức':section==='expenses'?r.paid?'Đã chi':'Chờ chi':r.simulated?'Mô phỏng':r.amount>0?'Đã thu':'Đã chi';
        const day=d=>d.split('-').reverse().join('/');
        const formats={
            expenses:[['Khoản chi','Nhóm chi phí','Ngày','Số tiền','Trạng thái'],r=>[r.title,r.category,day(r.spent_on),formatMoney(r.amount),badge(state(r))],['Đã chi','Chờ chi']],
            cash:[['Giao dịch','Ngày','Phương thức','Số tiền','Trạng thái'],r=>[['expense','manual'].includes(r.kind)?r.id:(r.kind==='refund'?'Hoàn tiền':r.kind==='deposit'?'Thu cọc đặt làm':r.kind==='balance'?'Thu phần còn lại':r.method==='cod'?'Thu COD':r.method==='custom'?'Thu đặt làm':'Thu đơn online')+' / '+r.id,day(r.day),cashMethod(r),formatMoney(r.amount),badge(state(r))],['Đã thu','Đã chi','Mô phỏng']],
            costs:[['Mã đơn','Ngày','Đã thu','Giá vốn','Lãi gộp','Trạng thái'],r=>[r.id,day(r.day),formatMoney(r.paid_amount),r.cost_amount==null?(r.estimate==null?'—':'≈ '+formatMoney(r.estimate)):formatMoney(r.cost_amount),(r.cost_amount??r.estimate)==null?'—':formatMoney(r.paid_amount-(r.cost_amount??r.estimate)),badge(state(r))],['Tự tính','Đã nhập','Thiếu định mức']]
        };
        const [headers,cells,states]=formats[section];
        listing(view,section,rows,headers,cells,{status:state,states,eye:section!=='expenses',edit:section==='cash'?null:r=>popForm(r.title||r.id,form(r)),more:(r,add)=>{
            if(section==='cash')add('Chỉnh sửa','pencil',r.kind==='manual'?()=>cashForm(r):null);
            if(section==='expenses'||r.kind==='manual')add('Xóa','trash-2',async()=>{
                if(!confirm('Xóa '+(r.title||r.id)+'?'))return;
                await api(sectionPath(section),section==='expenses'?{id:r.id,voided:true}:{id:r.id.split(' / ')[0],remove:true});
                await browse(section);
            });
        }});
        if(section==='cash')toolbar(view,tool('Thêm giao dịch','plus',()=>cashForm(),'primary'));
        if(section==='expenses')toolbar(view,tool('Ghi nhận chi phí','plus',()=>popForm('Ghi nhận chi phí',form({})),'primary'));
        if(section==='cash')view.append(node('small','Đơn hoàn thành được ghi nhận theo ngày giao thành công. Hoàn tiền và chi phí theo ngày xử lý.'));
        return;
    }
    if (section === 'dashboard') {
        showCustomHistory = rows.has_custom_requests || adminState.onlineCustomEnabled;
        const previous=await api(sectionPath(section)+'?'+new URLSearchParams(comparison(adminState.dashboardFilters)));
        const [recent,stock,refunds]=await Promise.all([
            api('/admin/orders?'+query),api(sectionPath('variants')),allowed('refunds')?api(sectionPath('refunds')):[]
        ]);
        addExamples('refunds',refunds);
        const live=adminState.presentation?await request(sectionPath(section)+'?'+query):rows;
        view.append(...dashboardView(rows,previous,recent,stock,refunds,live));
        const count=live.daily.reduce((n,r)=>n+Number(r.completed),0);
        const revenue=view.querySelectorAll('.focus .stat')[1];
        const line=node('div',count+(adminState.presentation?' đơn thật hoàn thành':' đơn hoàn thành')+(adminState.presentation?' • '+formatMoney(calculate(live.daily).revenue):''),{class:'real-sales'});
        line.title='Theo ngày giao thành công, gồm phí vận chuyển';
        revenue.append(line);

        return;
    }
    if (section === 'shipping') {
        view.append(shippingView(rows));
        if(!allowedSections){
            const areas=await api(sectionPath('areaRates'));
            const feeFor=a=>a.fee??(a.id==='province-79'?rows.hcm:rows.other);
            function change(row){
                const form=createForm(async f=>{
                    await api(sectionPath('areaRates'),{id:f.elements.area.value,fee:Number(f.elements.fee.value)});
                    await browse('shipping');
                });
                field(form,'Tỉnh / Thành phố','area',{choices:areas.filter(a=>row?a.id===row.id:a.fee==null).map(a=>[a.id,a.province]),required:''});
                field(form,'Phí vận chuyển (₫)','fee',{value:row?feeFor(row):undefined,type:'number',min:0,required:''});
                form.append(action('Lưu phí',null,true));popForm('Phí theo khu vực',form);
            }
            if(areas.some(a=>a.fee==null))toolbar(view,tool('Thêm khu vực','plus',()=>change(),'primary'));
            view.append(node('p','Phí riêng theo tỉnh, thành phố được ưu tiên khi thanh toán đơn mua sẵn.',{class:'sub'}));
            listing(view,section,areas,['Khu vực','Phí vận chuyển','Áp dụng'],r=>[r.province,formatMoney(feeFor(r)),badge(r.fee==null?'Phí chung':'Phí riêng')],{eye:false,edit:change,more:(r,add)=>add('Dùng lại phí chung','trash-2',r.fee==null?null:async()=>{
                if(confirm('Dùng lại phí chung cho '+r.province+'?')){await api(sectionPath('areaRates'),{id:r.id,remove:true});await browse('shipping')}
            })});
        }
        return;
    }
    if (section === 'refunds') {
        const status=r=>labelFor(r.status);
        listing(view,section,rows,['Mã đơn','Số tiền','Lý do','Hạn xử lý','Trạng thái'],
            r=>[r.code||r.custom_request_id,formatMoney(r.amount),r.reason,formatTime(r.due_at),badge(status(r))],
            {status,states:[...new Set(rows.map(status))],more:(item,add)=>add('Xử lý hoàn tiền','pencil',item.status==='refunded'?null:()=>{
                const form=createForm(async instance=>{
                    await api(sectionPath(section),{ id:item.id,...getFields(instance) });
                    await browse(section);
                });
                form.append(node('p',item.method));
                const results=item.status==='refunding'?[['refunded','Đã hoàn tiền'],['refund_failed','Hoàn tiền thất bại']]:[['refunding','Đã gửi yêu cầu hoàn cho bên thanh toán']];
                field(form,'Kết quả xử lý','action',{choices:results});
                field(form,'Mã tham chiếu hoặc lý do','reference',{required:'',maxlength:250});
                form.append(action('Lưu kết quả hoàn',null,true));popForm('Hoàn tiền',form);
            })});
        return;
    }
    const catalog=section==='gifts'?await api(sectionPath('variants')):[];

    if(['products','variants'].includes(section))return catalogView(view,section,rows,catalog);
    otherTable(view,section,rows,catalog);
}

const glyphs={materials:'layers',salesReport:'file-chart-column',stockReport:'file-box',financeReport:'file-spreadsheet',buyerReport:'contact-round',profitReport:'chart-no-axes-combined',settings:'settings',history:'history',dashboard:'layout-dashboard',orders:'shopping-bag',support:'message-circle',products:'package',variants:'warehouse',custom:'scissors',users:'users',reviews:'star',vouchers:'ticket-percent',expenses:'receipt-text',cash:'wallet',staff:'user-cog',categories:'shapes',gifts:'gift',shipping:'truck',promotions:'badge-percent',costs:'calculator',refunds:'undo-2'};
const navTitles={dashboard:'Dashboard',custom:'Đặt làm',reviews:'Đánh giá',variants:'Kho hàng',vouchers:'Mã giảm giá',staff:'Nhân viên'};
const primary=['dashboard','orders','support','products','variants'];
const shortcuts=['custom','users','reviews','vouchers','expenses','cash','staff'];
const allowed=k=>!allowedSections||allowedSections.includes(k);
const { tool, popForm, toolbar, savedFilters, listing, stockUnit, photo, badge, cashMethod } = createTablesView({
    adminState, panel, sections, choices
});
const { valueFor, editor, shippingView } = createEditorView({
    adminState, api, labels, numeric, checks, definitions, required, choices,
    sourceName, sectionPath, browse
});
const { catalogView } = createProductsView({
    adminState, api, definitions, sectionPath, valueFor, editor, tool, popForm,
    toolbar, listing, stockUnit, photo, badge, browse
});
const { people, customerCell } = createCustomersView({
    adminState, api, choices, sectionPath, tool, popForm, toolbar, listing,
    badge, roles, previewRoles, go, browse
});
const { readyDetail, listOrders, ordersView, openOrders } = createOrdersView({
    adminState, api, panel, layout, labels, ordersPath, readyStatuses,
    orderStatusLabel, tool, popForm, toolbar, listing, photo, badge, newRequest,
    customerCell, allowed, browse
});
const { requestList, customDetail } = createCustomView({
    adminState, api, customPath, tool, popForm, listing, badge, previewRequests,
    customerCell, browse
});
const { studioPage, cashForm } = createFinanceView({
    adminState, api, sectionPath, tool, popForm, toolbar, listing, photo, badge,
    customerCell, go, browse
});
const { dashboardView } = createDashboardView({
    adminState, readyStatuses, customStatuses, orderStatusLabel, fill, tool,
    popForm, openOrders, allowed, go, browse
});

let expanded=true;
function go(k){
    if(matchMedia('(max-width: 900px)').matches) document.body.classList.remove('fold');
    if(k==='orders')return openOrders();
    return browse(k);
}
function menuButton(k,active){
    const b=action(navTitles[k]||sections[k],()=>go(k));
    b.className='nav'+(k===active?' on':'');
    b.dataset.section=k;
    if(k===active)b.setAttribute('aria-current','location');
    b.prepend(icon(glyphs[k]));
    return b;
}
function directory(search=false){
    const dialog=node('dialog',null,{class:'directoryLive'});
    const top=node('div',null,{class:'row'});
    const close=action('',()=>dialog.close());
    close.className='';close.append(icon('x'));close.title='Đóng';
    top.append(node('h2',search?'Tìm kiếm nhanh':'Tất cả công cụ'),close);
    const input=node('input',null,{type:'search',placeholder:'Tìm việc cần làm, mã đơn, sản phẩm…'});
    const results=node('div',null,{class:'directoryGrid'});
    function refresh(){
        results.replaceChildren();
        const q=input.value.trim().toLowerCase();
        for(const [label,keys] of menuGroups){
            const group=node('div');
            group.append(node('div',label,{class:'cap'}));
            for(const k of keys){
                if(!allowed(k)||![sections[k],navTitles[k]].join(' ').toLowerCase().includes(q))continue;
                const b=menuButton(k);
                const hint={orders:'Xác nhận và giao hàng',custom:'Báo giá và theo dõi tiến độ',refunds:'Xử lý yêu cầu hoàn tiền',products:'Giá bán và trạng thái',variants:'Tồn kho và nhập hàng',staff:'Cấp và thu hồi quyền',cash:'Theo dõi thu chi',users:'Tài khoản và lịch sử mua'}[k];
                if(hint)b.title=hint;
                b.addEventListener('click',()=>dialog.close());
                group.append(b);
            }
            if(group.childElementCount>1)results.append(group);
        }
        if(q)for(const k of ['orders','products','users'].filter(allowed)){
            const btn=action('Tìm trong '+sections[k].toLowerCase(),async()=>{
                dialog.close();
                if(k==='orders'&&/^lenly-/i.test(q)){adminState.orderFilters={q};return browse(k)}
                if(k==='orders')adminState.orderFilters={};
                await browse(k);
                const field=panel.querySelector('input[type=search]');
                if(field){field.value=q;field.dispatchEvent(new Event('input',{bubbles:true}))}
            });
            btn.className='outline';results.append(btn);
        }
    }
    input.oninput=refresh;refresh();
    dialog.append(top,input,results);
    document.body.append(dialog);
    dialog.onclose=()=>dialog.remove();
    dialog.showModal();input.focus();
}
find('[data-search]').onclick=()=>directory(true);
document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!layout.hidden&&!document.querySelector('dialog[open]')){
        e.preventDefault();directory(true);
    }
});
find('#veil').onclick=()=>document.body.classList.remove('fold');
find('[data-alerts]').onclick=()=>allowed('orders')?openOrders('pending'):go('variants');
find('[data-profile]').onclick=()=>allowed('staff')?go('staff'):location.assign('/account.html');
function renderMenu(active){
    const y=menu.scrollTop;
    const first=node('div',null,{class:'priorityNav'});
    first.append(node('div','Thường dùng',{class:'cap'}));
    for(const k of primary.filter(allowed))first.append(menuButton(k,active));
    const second=node('details',null,{class:'shortcuts'});
    second.open=expanded;
    second.ontoggle=()=>{expanded=second.open};
    const summary=node('summary','Quản lý');
    summary.append(icon('chevron-down'));second.append(summary);
    for(const k of shortcuts.filter(allowed))second.append(menuButton(k,active));
    const more=action('Xem thêm',()=>directory());
    more.className='nav all'+([...primary,...shortcuts].includes(active)?'':' on');
    more.prepend(icon('grid-2x2'));more.append(icon('chevron-right'));
    menu.replaceChildren(first,second,more);menu.scrollTop=y;
    find('[data-level]').textContent=allowedSections?'Nhân viên':'Chủ cửa hàng';
    for(const el of document.querySelectorAll('[data-initial]'))el.textContent=allowedSections?'N':'C';
    find('[data-name]').textContent=allowedSections?'Nhân viên':'Quản trị viên';
    const alert=find('[data-alerts]');
    alert.hidden=true;
    if(allowed('orders'))api('/admin/orders?status=pending').then(rows=>{
        if(!first.isConnected||!rows.length)return;
        first.querySelector('[data-section=orders]').append(node('em',rows.length===100?'100+':rows.length));
        alert.title=rows.length+' đơn chờ xác nhận';alert.hidden=false;
    }).catch(()=>{});
    if(allowed('variants'))api(sectionPath('variants')).then(rows=>{
        const n=rows.filter(r=>r.is_active&&r.available<=5).length;
        if(n&&first.isConnected)first.querySelector('[data-section=variants]').append(node('em',n,{title:'Còn tối đa 5 đơn vị'}));
    }).catch(()=>{});
}

let activeSection,revision,checking=false;
async function syncAdmin(){
    const idle=()=>!document.hidden&&!layout.hidden&&activeSection&&!document.querySelector('dialog[open]:not(.staff-support-dock)')&&
        !panel.querySelector('details[open]:not(.live-report),form :focus,input:focus,select:focus,textarea:focus')&&!panel.hasAttribute('aria-busy');
    if(checking||!idle())return;
    checking=true;
    try{
        const version=browseVersion;
        const {revision:next,sections}=await request('/admin/revision?access=1');
        if(!idle()||version!==browseVersion)return;
        if(JSON.stringify(sections)!==JSON.stringify(allowedSections)){
            allowedSections=sections;
            showStaffChatDock(allowed('support') && activeSection !== 'support');
            await browse(allowed(activeSection)?activeSection:sections[0]);
            if(version+1===browseVersion)revision=next;
            return;
        }
        if(next===revision || activeSection==='support')return;
        const reportOpen=panel.querySelector('.live-report')?.open;
        const metric=panel.querySelector('[aria-label="Chỉ tiêu"]')?.value;
        const search=panel.querySelector('.live-list input[type=search]')?.value;
        const tab=panel.querySelector('.live-list .tabs button.active')?.firstChild?.textContent;
        const y=window.scrollY;
        const shipping=panel.querySelector('.admin-shipping form');
        if(shipping&&shipping.dataset.dirty)return;
        await browse(activeSection);
        if(version+1!==browseVersion)return;
        revision=next;
        const report=panel.querySelector('.live-report');
        if(report&&reportOpen)report.open=true;
        const select=panel.querySelector('[aria-label="Chỉ tiêu"]');
        if(select&&metric){select.value=metric;select.onchange()}
        const field=panel.querySelector('.live-list input[type=search]');
        if(field&&search){field.value=search;field.oninput()}
        if(tab)Array.from(panel.querySelectorAll('.live-list .tabs button')).find(b=>b.firstChild?.textContent===tab)?.click();
        window.scrollTo(0,y);
    }catch(error){
        if(error.status===401)loginView();
        else console.warn('Chưa đồng bộ được dữ liệu',error.message);
    }finally{checking=false}
}
panel.addEventListener('input',e=>{const f=e.target.closest('.admin-shipping form');if(f)f.dataset.dirty='1'});
document.addEventListener('visibilitychange',syncAdmin);
window.addEventListener('focus',syncAdmin);
setInterval(syncAdmin,2500);

async function browse(section,id) {
    const version = ++browseVersion;
    const view = document.createDocumentFragment();
    view.append(node('h1',sections[section],{id:'admin-section-title',class:'admin-section-title',tabindex:'-1'}));
    panel.setAttribute('aria-busy','true');
    try {
        if (section === 'orders') {
            const [rows,detail] = await Promise.all([listOrders(), id ? readyDetail(id) : null]);
            if (version !== browseVersion) return;
            view.append(...ordersView(rows,detail,id));
        } else if (section === 'custom') {
            const rows = await api('/admin/custom');
            toolbar(view,tool('Thêm yêu cầu','plus',()=>newRequest(true),'primary'));
            requestList(view,rows);
            if(id){
                const dialog=node('dialog',null,{class:'drawer'});
                const close=tool('Đóng','x',()=>dialog.close(),'outline');
                dialog.append(close,await customDetail(id));view.append(dialog);
            }
        } else if (section === 'support') {
            view.append(supportView({ staff: true, threadId: id }));
        } else await manage(section,view);
        if (version !== browseVersion) return;
        const heading=view.querySelector('h1');
        const title=node('div',null,{class:'row title'});
        const copy=node('div');
        const tools=node('div',null,{class:'tools'});
        copy.append(heading);
        if(section==='dashboard'){
            const head=view.querySelector('.st-head');
            tools.append(head.lastChild);head.remove();
        }else{
            const group=menuGroups.find(([,keys])=>keys.includes(section))?.[0];
            const category=({orders:'Bán hàng',custom:'Bán hàng',users:'Khách hàng',staff:'Hệ thống',reviews:'Khách hàng',vouchers:'Marketing',promotions:'Marketing',variants:'Hàng hóa',products:'Hàng hóa'})[section]||group;
            copy.append(node('p',section==='gifts'?'Các món shop ghép sẵn để khách mua chung thành một bộ.':'Quản trị cửa hàng　/　'+category,{class:'sub'}));
        }
        tools.append(...view.querySelectorAll('[data-toolbar]'));
        title.append(copy,tools);view.prepend(title);
        panel.replaceChildren(view);
        activeSection=section;
        panel.querySelector('dialog')?.showModal();
        renderMenu(section);
        login.hidden = true;
        layout.hidden = signout.hidden = false;
        showStaffChatDock(section !== 'support' && allowed('support'));
    } catch (error) {
        if (version !== browseVersion) return;
        if (error.status === 401) loginView();
        else if (error.status === 403) location.reload();
        else throw error;
    } finally {
        if (version === browseVersion) panel.removeAttribute('aria-busy');
    }
}

menuToggle.addEventListener('click',()=>{
    document.body.classList.toggle('fold');
    menuToggle.setAttribute('aria-expanded',String(menuToggle.getAttribute('aria-expanded') !== 'true'));
});
signout.addEventListener('click',async ()=>{
    signout.disabled = true;
    try {
        const result = await api('/admin/logout',{});
        if (result.clearAccount) {
            const { switchShopper } = await import('../utils/shopper.js');
            switchShopper(null);
        }
        ++browseVersion;
        showStaffChatDock(false);
        layout.hidden = signout.hidden = true;
        panel.replaceChildren();
        location.reload();
    } catch (error) {
        signout.disabled = false;
        notice(error.message,true);
    }
});
configurePresentation().then(()=>api('/custom/config')).then(({ acceptsNewRequests })=>{
    adminState.onlineCustomEnabled = acceptsNewRequests;
    if (acceptsNewRequests) sections.custom = 'Yêu cầu đặt làm';
    return api('/admin/access').then(({sections:access})=>{
        allowedSections = access;
        showCustomHistory = true;
        const requested = new URLSearchParams(location.search).get('view');
        return browse(requested === 'support' && allowed('support') ? 'support' : access?.[0] || 'dashboard');
    }).catch(error=>{
        if (error.status === 401) loginView();
        else throw error;
    });
}).catch(error=>notice(error.message,true));
