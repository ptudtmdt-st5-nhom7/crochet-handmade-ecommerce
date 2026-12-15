import { icon } from './studio-icons.js';
import {overview,ledger,month,comparison,picker,compareState,calculate} from './studio.js';
import { action, api as request, createForm, field, find, formatMoney, formatTime, getFields, labelFor, node, notice } from '../api/order-api.js';
import { formatOrderYarn } from '../utils/yarn.js';
import { fetchPurchaseData, purchaseProductImage } from '../services/purchase-catalog.js';

let presentation=false;
function api(path,data){
    if(presentation && data===undefined && /^\/admin\/(orders|custom|manage\/)/.test(path)){
        path+=(path.includes('?')?'&':'?')+'presentation=1';
    }
    return request(path,data);
}
async function configurePresentation(){
    const local=['127.0.0.1','localhost'].includes(location.hostname);
    const res=await fetch('/health',{cache:'no-store'}).catch(()=>null);
    if(res?.headers.get('X-Lenly-Preview')!=='available')return;
    presentation=(localStorage.getItem('studio.presentation')??(local?'on':'off'))==='on';
    const choice=node('select',null,{'aria-label':'Nguồn dữ liệu',class:'source-choice'});
    choice.append(new Option('Thật + mẫu','on'),new Option('Chỉ dữ liệu thật','off'));
    choice.value=presentation?'on':'off';
    choice.title='Dữ liệu mẫu chỉ dùng khi trình bày. Đơn mới và các thay đổi được lưu thật.';
    choice.onchange=()=>{localStorage.setItem('studio.presentation',choice.value);location.reload()};
    find('[data-alerts]').before(choice);
}
const login = find('[data-admin-login]');
const menu = find('[data-admin-sections]');
const panel = find('[data-admin-work]');
const layout = find('[data-admin-layout]');
const menuToggle = find('[data-admin-menu-toggle]');
const signout = find('[data-admin-signout]');
const extraPages={materials:'Định mức nguyên liệu',profitReport:'Doanh thu & lợi nhuận',salesReport:'Báo cáo bán hàng',stockReport:'Báo cáo tồn kho',buyerReport:'Báo cáo khách hàng',financeReport:'Báo cáo tài chính',settings:'Cài đặt cửa hàng',history:'Nhật ký hoạt động'};
const sections = {...extraPages,
    expenses:'Chi phí',costs:'Giá vốn',cash:'Dòng tiền',dashboard:'Tổng quan kinh doanh', orders:'Đơn hàng', custom:'Đặt làm theo yêu cầu', categories:'Danh mục',
    products:'Sản phẩm', variants:'Quản lý kho', gifts:'Bộ quà', vouchers:'Voucher',
    promotions:'Khuyến mãi', shipping:'Phí giao hàng', reviews:'Đánh giá sản phẩm',users:'Khách hàng', staff:'Nhân viên & phân quyền', refunds:'Hoàn tiền',
};
let allowedSections = null;
const menuGroups = [
    ['Bán hàng',['orders','custom','refunds']],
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
let onlineCustomEnabled = false;
let showCustomHistory = false;
let orderFilters = {};
let dashboardFilters = month();
let productRange=null;
let browseVersion = 0;

function statusBreakdown(counts, states, title, clickable=false) {
    const section=node('section',null,{class:'order-breakdown'});
    const active=states.filter(s=>Number(counts[s])>0);
    const total=active.reduce((n,s)=>n+Number(counts[s]),0);
    const heading=node('h3',title);
    heading.append(node('span',total+' đơn'));
    section.append(heading);
    for(const state of active){
        const line=clickable?action('',()=>openOrders(state)):node('div');
        line.className='breakdown-row';
        const bar=node('span',null,{class:'breakdown-track'});
        const fill=node('span',null,{class:'breakdown-fill'});
        fill.style.width=Number(counts[state])/total*100+'%';
        fill.style.background=state==='completed'?'#40947d':state==='cancelled'?'#b19fa8':'#bc536e';
        bar.append(fill);
        line.append(node('span',orderStatusLabel(state)),bar,node('b',String(counts[state])));
        section.append(line);
    }
    return section;
}

function dashboardView(rows,previous,recent,stock,refunds,live) {
    const content = overview(rows,previous,dashboardFilters,async range=>{
        dashboardFilters = range;
        await browse('dashboard');
    });
    const tasks=node('div',null,{class:'todo'});
    const label=node('b','Cần xử lý hôm nay');
    label.prepend(icon('list-checks'));tasks.append(label);
    function task(iconName,text,run){
        const b=action(text,run);b.className='';b.prepend(icon(iconName));tasks.append(b);
    }
    task('shopping-bag',(rows.ready_status_counts.pending||0)+' đơn chờ xác nhận',()=>openOrders('pending'));
    task('triangle-alert',stock.filter(x=>x.is_active&&x.available<=5).length+' mặt hàng sắp hết',()=>go('variants'));
    if(allowed('refunds'))task('undo-2',refunds.filter(x=>x.status!=='refunded').length+' yêu cầu hoàn tiền',()=>go('refunds'));
    const pending=live.daily.flatMap(d=>d.pending||[]).filter(item=>item.estimate==null);
    if(pending.length&&allowed('costs'))task('receipt-text','Thiếu định mức ('+pending.length+')',()=>{
        const box=node('div',null,{class:'order-fields'});
        const choose=item=>{
            const form=ledger('costs',{id:item.id,cost_amount:null},()=>browse('dashboard'));
            box.replaceChildren(node('b',item.id),node('p','Đã thu '+formatMoney(item.amount)),node('small',item.estimate==null?'Chưa có định mức':'Ước tính '+formatMoney(item.estimate)+' theo định mức nguyên liệu'),form);
        };
        if(pending.length===1)choose(pending[0]);
        else for(const item of pending)box.append(tool(item.id+' — '+formatMoney(item.amount),'pencil',()=>choose(item),'outline'));
        popForm('Nhập giá vốn đơn hoàn thành',box);
    });
    content.splice(2,0,tasks);
    const metrics = node('div', null, { class:'business-grid' });
    const metricItems = [
        ['Đơn hoàn thành trong kỳ',rows.daily.reduce((n,d)=>n+Number(d.completed),0)],
        ['Doanh thu đã giao',formatMoney(calculate(rows.daily).revenue)],
        ['Giá trị đơn còn hiệu lực và đã giao',formatMoney(rows.order_value)],
        ['Đã thu từ đơn đặt trong kỳ',formatMoney(rows.revenue)],
        ['Đơn đặt trong kỳ',rows.orders],
        ['Đơn đã hủy',rows.cancelled_orders],
        ['Tài khoản khách mới trong kỳ',rows.customers],
        ['Khách đã mua trong kỳ',rows.buyers],
        ['Sản phẩm đã xác nhận, chờ gửi',Number(rows.waiting_ready ?? 0) + Number(rows.waiting_custom ?? 0)],
    ];
    for(const [title,glyph,indices] of [
        ['Đơn hàng','package',[4,0,5]],
        ['Giá trị & thu tiền','wallet',[2,3,1]],
        ['Khách hàng & giao hàng','users',[6,7,8]]
    ]){
        const group=node('section');
        const heading=node('h3',title);
        heading.prepend(icon(glyph));
        const list=node('dl');
        for(const index of indices){
            const [label,value]=metricItems[index];
            const row=node('div');
            row.append(node('dt',label),node('dd',String(value)));
            list.append(row);
        }
        group.append(heading,list);
        metrics.append(group);
    }
    const report=node('details',null,{class:'card live-report'});
    const summary=node('summary','Chi tiết kinh doanh');
    summary.append(node('span',presentation?'Thật + mẫu':'Chỉ dữ liệu thật',{class:'business-source'}));
    report.append(summary,metrics);
    const outstanding=Number(rows.order_value)-Number(rows.revenue);
    if(outstanding>0)report.append(node('p','Còn phải thu từ đơn đặt trong kỳ: '+formatMoney(outstanding),{class:'sub'}));

    const grid = node('div', null, { class:'admin-dashboard-grid' });
    const statuses=node('div',null,{class:'business-status'});
    const ready=rows.ready_status_counts ?? {};
    const custom=rows.custom_status_counts ?? {};
    if(readyStatuses.some(s=>+ready[s]>0))
        statuses.append(statusBreakdown(ready,readyStatuses,'Đơn mua sẵn theo ngày đặt',true));
    if(customStatuses.some(s=>+custom[s]>0))
        statuses.append(statusBreakdown(custom,customStatuses,'Đơn đặt làm'));
    if(!statuses.childElementCount) statuses.append(node('p','Chưa có đơn hàng trong kỳ này.'));
    const bestSellers = node('section', null, { class:'admin-card' });
    bestSellers.append(node('h2','Sản phẩm bán chạy'));
    if (rows.best_sellers.length) {
        const products = node('ol', null, { class:'admin-best-sellers' });
        const maxQuantity = Math.max(...rows.best_sellers.map(item=>Number(item.quantity) || 0),1);
        for (const item of rows.best_sellers) {
            const line = node('li',null,{class:'admin-best-seller-item'});
            line.append(node('div',null,{class:'admin-best-seller-copy'}));
            const label=node('span',null,{class:'st-product'});
            label.append(node('img',null,{src:'./'+purchaseProductImage(item),alt:'',loading:'lazy'}),node('span',item.product_name));
            line.firstElementChild.append(label,node('strong',item.quantity + ' món'));
            const track = node('span',null,{class:'admin-best-seller-track'});
            const bar = node('span',null,{class:'admin-best-seller-bar'});
            bar.style.width = Math.max(4,Number(item.quantity) / maxQuantity * 100) + '%';
            track.append(bar);
            line.append(track);
            products.append(line);
        }
        bestSellers.append(products);
    } else {
        bestSellers.append(node('p','Chưa có đơn hàng đã giao trong khoảng thời gian này.',{ class:'admin-empty' }));
    }
    const latest=node('div',null,{class:'card'});
    const row=node('div',null,{class:'row'});
    const all=action('Xem tất cả',()=>openOrders());
    all.className='link';all.prepend(icon('arrow-up-right'));
    row.append(node('h2','Đơn hàng gần đây'),all);latest.append(row);
    const table=node('table'),head=node('tr'),body=node('tbody');
    for(const t of ['Mã đơn','Khách hàng','Tổng tiền','Trạng thái'])head.append(node('th',t));
    table.append(head,body);
    for(const o of recent.slice(0,5)){
        const tr=node('tr',null,{tabindex:'0'});
        const state=node('td');state.append(node('span',orderStatusLabel(o.status),{class:'pill '+o.status}));
        tr.append(node('td',o.code),node('td',o.recipient),node('td',formatMoney(o.total)),state);
        tr.onclick=()=>{orderFilters={};browse('orders',o.code)};
        tr.onkeydown=e=>{if(e.key==='Enter')tr.click()};
        body.append(tr);
    }
    const wrap=node('div',null,{class:'tablebox'});wrap.append(table);latest.append(wrap);
    if(!recent.length)latest.append(node('p','Chưa có đơn hàng trong kỳ.',{class:'admin-empty'}));
    grid.className='grid duo';
    const top=node('div',null,{class:'row'});
    const products=action('Chi tiết',()=>{productRange=dashboardFilters;return go('products')});
    products.className='link';products.prepend(icon('arrow-up-right'));
    top.append(bestSellers.firstChild,products);bestSellers.prepend(top);
    bestSellers.className='card';
    grid.append(latest,bestSellers);
    report.append(statuses);
    content[3].querySelector('.breakdown .link').addEventListener('click',()=>{report.open=true});
    content.push(grid);

    const note = node('p','Lợi nhuận tính trên đơn đã hoàn thành theo ngày giao thành công, gồm phí vận chuyển, trừ giá vốn và các khoản đã chi trong kỳ. Đơn đặt trong kỳ tính theo ngày tạo, có thể được giao ở kỳ khác. Giá trị đơn hàng loại trừ đơn hủy và hết hạn. Tiền thực thu chỉ cộng khoản đã thanh toán của đơn mua sẵn và tiền cọc/đã thanh toán của đơn đặt làm. Đơn hủy được thống kê riêng và không cộng vào doanh thu.',{class:'admin-dashboard-note'});
    const guide=node('details',null,{class:'business-guide'});
    guide.append(node('summary','Cách tính số liệu'),note);
    report.append(guide);content.push(report);
    return content;
}

function fill(container, content) {
    container.replaceChildren(...content);
    container.hidden = false;
}

find('[data-store]').onclick=()=>window.open('/','_blank','noopener');
function loginView() {
    layout.hidden = signout.hidden = true;
    menuToggle.setAttribute('aria-expanded','false');
    const form = createForm(async instance=>{
        await api('/admin/login',getFields(instance));
        allowedSections = null;
        await browse('dashboard');
    });
    field(form,'Mật khẩu quản trị','password',{ type:'password',required:'',autocomplete:'current-password' });
    form.append(action('Đăng nhập quản trị',null,true));
    fill(login,[find('.brand').cloneNode(true),node('h1','Đăng nhập quản trị'),form,node('a','Đăng nhập bằng tài khoản Lenly',{href:'../account.html'})]);
}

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
        if (section === 'products' && !onlineCustomEnabled) data.customEnabled = Boolean(row?.custom_enabled);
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
        if (key === 'customEnabled' && !onlineCustomEnabled) continue;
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

function tool(title,glyph,handler,cls=''){
    const b=action(title,handler);b.className=cls;
    b.prepend(icon(glyph));return b;
}
function popForm(title,form,drawer=false){
    const dialog=node('dialog',null,{class:drawer?'drawer':''});
    const head=node('div',null,{class:'row'});
    const close=tool('','x',()=>dialog.close());close.title='Đóng';
    head.append(node('h2',title),close);
    dialog.append(head,form);
    panel.append(dialog);
    dialog.onclose=()=>dialog.remove();
    dialog.showModal();
    return dialog;
}
function toolbar(container,button){
    button.dataset.toolbar='';
    container.append(button);
}
function downloadTable(table,title){
    const lines=[...table.rows].map(tr=>[...tr.cells].slice(0,-1).map(td=>{
        const t=td.innerText.trim().replace(/^[=+@-]/,"'$&");
        return '"'+t.replaceAll('"','""')+'"';
    }).join(','));
    const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=node('a',null,{href:url,download:title+'.csv'});
    a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const savedFilters=new Map();
function tableFilters(key,rows,refresh){
    const group=node('div',null,{class:'list-refine'});
    const controls=[];
    const saved=savedFilters.get(key)||{};
    function select(title,read,choices){
        const values=choices||[...new Set(rows.map(read).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
        if(!values.length)return;
        const input=node('select',null,{'aria-label':title,title});
        input.append(new Option(title,''));
        for(const value of values)input.append(new Option(value,value));
        if(values.includes(saved[title]))input.value=saved[title];
        controls.push({input,read,title});
        input.onchange=update;
        group.append(input);
    }
    if(['products','variants'].includes(key))select('Danh mục',r=>r.category_name);
    if(key==='products'){
        const bands=['Dưới 50.000 ₫','50.000 – dưới 100.000 ₫','100.000 – dưới 200.000 ₫','Từ 200.000 ₫'];
        select('Giá bán từ',r=>r.min_price==null?'':bands[[50000,100000,200000].filter(n=>r.min_price>=n).length],bands);
    }
    if(key==='variants')select('Đơn vị tính',stockUnit);
    if(key==='reviews')select('Số sao',r=>r.rating+' sao',[5,4,3,2,1].map(n=>n+' sao'));
    if(key==='cash'){
        select('Phương thức',cashMethod);
        select('Loại giao dịch',r=>r.kind==='refund'?'Hoàn tiền':r.amount>0?'Khoản thu':'Khoản chi');
        if(presentation)select('Nguồn dữ liệu',r=>r.presentationSample||/^\[Mẫu\]/.test(r.id)?'Dữ liệu mẫu':'Thực tế');
    }
    if(key==='expenses')select('Nhóm chi phí',r=>r.category);
    if(['cash','expenses','costs'].includes(key)){
        const period=r=>(r.day||r.spent_on||'').slice(0,7);
        const month=r=>period(r).split('-').reverse().join('/');
        select('Tháng',month,[...new Set(rows.map(period).filter(Boolean))].sort().reverse().map(v=>v.split('-').reverse().join('/')));
    }
    if(key==='orders'&&presentation)select('Nguồn đơn',r=>r.presentationSample?'Đơn mẫu':'Đơn thật',['Đơn thật','Đơn mẫu']);
    const clear=tool('','x',()=>{for(const c of controls)c.input.value='';update()},'link');
    clear.title='Xóa bộ lọc bổ sung';clear.setAttribute('aria-label',clear.title);
    function update(){
        const next={};
        for(const {input,title} of controls){
            input.classList.toggle('chosen',!!input.value);
            if(input.value)next[title]=input.value;
        }
        clear.hidden=!Object.keys(next).length;
        savedFilters.set(key,next);
        refresh();
    }
    clear.hidden=!controls.some(c=>c.input.value);
    for(const c of controls)c.input.classList.toggle('chosen',!!c.input.value);
    if(controls.length)group.append(clear);
    return {group,matches:r=>controls.every(c=>!c.input.value||c.read(r)===c.input.value)};
}
function listing(view,key,rows,headers,values,options={}){
    const card=node('div',null,{class:'card live-list'});
    const top=node('div',null,{class:'row wrap'});
    const search=node('input',null,{type:'search',placeholder:'Tìm trong '+sections[key].toLowerCase()+'…','aria-label':'Tìm kiếm'});
    const tools=node('div',null,{class:'salesTools'});
    const count=node('small');tools.append(count);
    if(options.picker)tools.append(options.picker);
    const refine=tableFilters(key,rows,render);
    top.append(search);
    if(refine.group.childElementCount)top.append(refine.group);
    top.append(tools);
    const tabs=node('div',null,{class:'tabs'});
    const wrap=node('div',null,{class:'tablebox '+(options.tab||'')});
    const table=node('table'),head=node('tr'),body=node('tbody');
    for(const caption of [...headers,'Thao tác'])head.append(node('th',caption));
    const thead=node('thead');thead.append(head);table.append(thead,body);wrap.append(table);
    const empty=node('p','Chưa có kết quả phù hợp.',{class:'admin-empty'});
    card.append(top,tabs,wrap,empty);view.append(card);
    toolbar(view,tool('Xuất CSV','download',()=>downloadTable(table,sections[key]+(presentation?' - Kèm dữ liệu mẫu':'')),'outline'));
    let filter=options.filter||'',desc=false;
    function render(){
        const q=search.value.trim().toLocaleLowerCase('vi');
        const found=rows.filter(row=>refine.matches(row)&&(!q||Object.values(row).join(' ').toLocaleLowerCase('vi').includes(q)));
        const matches=(r,k)=>!k||(options.matches?options.matches(r,k):options.status(r)===k);
        const visible=found.filter(r=>matches(r,filter));
        if(desc)visible.sort((a,b)=>b.sold-a.sold);
        count.textContent=visible.length+' kết quả';empty.hidden=visible.length>0;
        tabs.replaceChildren();body.replaceChildren();
        if(options.status)for(const k of ['',...options.states]){
            const btn=action(k||'Tất cả',()=>{filter=k;render()});
            btn.className=filter===k?'active':'';
            btn.append(node('span',found.filter(r=>matches(r,k)).length,{class:'tabCount'}));
            tabs.append(btn);
        }
        for(const row of visible){
            const tr=node('tr');
            const cells=values(row);
            const sample=presentation&&(
                (['users','expenses'].includes(key)&&Number(row.id)<0)||
                (key==='reviews'&&Number(row.order_id)<0)||
                row.presentationSample===true||
                (key==='custom'&&row.subject?.startsWith('[Mẫu] '))||
                (['cash','costs'].includes(key)&&/^\[Mẫu\]/.test(row.id))
            );
            if(presentation&&key==='orders'&&!sample)cells[0].append(node('span','Thật',{class:'live-source'}));
            if(sample){
                tr.classList.add('sample-row');
                if(['cash','costs'].includes(key)&&!String(cells[0]).includes('[Mẫu]'))cells[0]='[Mẫu] '+cells[0];
            }
            for(const cell of cells){
                const td=node('td');
                td.append(cell??'—');tr.append(td);
            }
            const actions=node('div',null,{class:'row-actions'});
            const td=node('td');td.append(actions);tr.append(td);
            function add(title,glyph,fn){
                const b=tool('',glyph,fn);b.title=title;b.setAttribute('aria-label',title);b.disabled=!fn;
                actions.append(b);
            }
            function inspect(){
                const detail=node('div',null,{class:'live-facts'});
                cells.forEach((cell,i)=>{
                    const line=node('div',null,{class:'row'});
                    line.append(node('small',headers[i]),cell instanceof Node?cell.cloneNode(true):node('strong',cell));
                    detail.append(line);
                });
                const dialog=popForm(sections[key],detail,true);
                if(options.edit&&!sample)detail.append(tool('Chỉnh sửa','pencil',()=>{dialog.close();options.edit(row)},'outline'));
            }
            const open=options.open&&(!sample||options.demoActions||key==='orders')?()=>options.open(row):inspect;
            tr.onclick=e=>{if(!e.target.closest('button'))open()};
            if(sample||options.eye!==false)add('Xem chi tiết','eye',open);
            if((!sample||options.demoActions)&&options.edit)add(options.editLabel||'Chỉnh sửa',options.editIcon||'pencil',()=>options.edit(row));
            if((!sample||options.demoActions)&&options.more)options.more(row,add);
            body.append(tr);
        }
    }
    if(key==='products'&&headers.includes('Đã bán')){
        const th=head.children[headers.indexOf('Đã bán')];
        const sort=action('Đã bán  ⇅',()=>{desc=!desc;render()});sort.className='link';th.replaceChildren(sort);
    }
    search.oninput=render;render();
    return {card,render,search,tools,body,get filter(){return filter}};
}
function stockUnit(row){
    if(!row.name||row.name==='Mặc định')return /^Bó /i.test(row.product_name)?'Bó':'Cái';
    return row.name==='1 cây'?'Cây':row.name;
}
function photo(row,name=row.name){
    const span=node('span',null,{class:'name'});
    if(row.image)span.append(node('img',null,{alt:'',loading:'lazy',src:'./'+purchaseProductImage(row)}));
    span.append(node('b',name));return span;
}
function badge(label){
    return node('span',label,{class:'pill '+(/ẩn|Hết|Đã khóa|Đã hủy/.test(label)?'cancelled':/Sắp|Chờ/.test(label)?'pending':/Đang giao|Mô phỏng/.test(label)?'shipping':'')});
}
function catalogView(view,key,rows,catalog){
    const stock=key==='variants';
    const status=r=>stock?(r.available===0?'Hết hàng':r.available<=5?'Sắp hết':'Còn hàng'):r.is_active?'Đang bán':'Tạm ẩn';
    const edit=r=>popForm(r?'Chỉnh sửa '+r.name:'Thêm '+(stock?'biến thể':'sản phẩm'),editor(key,r,catalog));
    const range=stock?null:picker(productRange||dashboardFilters,values=>{productRange=values;return browse(key)});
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

const roles = [
    ['customer','Khách hàng'], ['sales','Bán hàng'], ['stock','Kho hàng'],
    ['manager','Quản lý'], ['admin','Quản trị viên']
];

const previewRoles=new Map(),previewRequests=new Map();
function addExamples(key,rows){
    if(!presentation)return;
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
function cashMethod(r){
    return r.category||({sandbox:'VNPay Sandbox',cod:'COD',custom:'Đặt làm'})[r.method]||r.method||'Khác';
}
function requestList(view,rows){
    const states=['Chờ báo giá','Đã báo giá','Đã duyệt','Đang làm','Hoàn thành','Đã hủy'];
    const steps=['Gửi báo giá','Ghi nhận khách duyệt','Bắt đầu làm','Hoàn thành'];
    const stage={review:0,needs_info:0,quoted:1,accepted:2,awaiting_deposit:2,queued:2,crafting:3,packed:3,shipping:3,delivery_failed:3,completed:4};
    for(const r of rows){
        r.code='YC-'+r.id.slice(0,8).toUpperCase();
        r.step=stage[r.order_status||r.status]??5;
        if(presentation&&r.presentationSample){
            const [code,step,price]=r.subject.includes('Thỏ')?['YC012',0,null]:r.subject.includes('Bó hoa')?['YC011',3,420000]:['YC010',1,160000];
            if(!previewRequests.has(r.id))previewRequests.set(r.id,{code,step,price});
            Object.assign(r,previewRequests.get(r.id));
        }
    }
    const status=r=>states[r.step];
    const headers=['Mã yêu cầu','Khách hàng','Mẫu đặt làm','Hạn giao','Báo giá','Trạng thái'];
    const cells=r=>[node('b',r.code,{title:r.id}),customerCell(r.recipient||'Khách hàng'),r.subject,r.requested_date.split('-').reverse().join('/'),r.price==null?'—':formatMoney(r.price),badge(status(r))];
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


function people(view,rows,staff){
    if(staff&&presentation)for(const row of rows)if(Number(row.id)<0){
        row.presentationSample=true;
        Object.assign(row,previewRoles.get(row.id));
    }
    const name=r=>roles.find(([k])=>k===(r.staff_role||r.role))?.[1];
    const accounts=rows.filter(r=>staff?r.staff_role||r.role==='admin':r.role==='customer');
    function edit(row){
        const form=createForm(async f=>{
            const next=f.elements.access.value;
            const active=f.elements.enabled.checked;
            if(row.presentationSample){
                if(!confirm('Xác nhận thay đổi quyền cho tài khoản mẫu?'))return;
                previewRoles.set(row.id,{staff_role:next==='customer'?null:next,active});
                await browse('staff');notice('Đã cập nhật quyền mẫu trong phiên này.');return;
            }
            if(!confirm('Lưu quyền '+roles.find(([key])=>key===next)[1]+' cho '+row.email+(active?'?':' và khóa tài khoản?')))return;
            await api(sectionPath('users'),{id:row.id,role:next==='admin'?'admin':'customer',
                staffRole:['customer','admin'].includes(next)?null:next,isActive:active});
            await browse(staff?'staff':'users');notice('Đã cập nhật quyền tài khoản.');
        });
        form.append(customerCell(row.display_name),node('small',row.email));
        const desc={sales:'Xử lý đơn hàng và yêu cầu đặt làm',stock:'Quản lý sản phẩm và tồn kho',manager:'Quản lý bán hàng, kho, ưu đãi và báo cáo',admin:'Toàn quyền quản trị và phân quyền nhân viên',customer:'Thu hồi quyền truy cập quản trị'};
        for(const [key,label] of roles){
            if(key==='customer'&&!row.staff_role&&row.role==='customer')continue;
            const option=node('label',null,{class:'role-option'});
            const radio=node('input',null,{type:'radio',name:'access',value:key,required:''});
            radio.checked=(row.staff_role||row.role)===key;
            const copy=node('span');copy.append(node('b',label),node('small',desc[key]));
            option.append(radio,copy);form.append(option);
        }
        field(form,'Tài khoản hoạt động','enabled',{type:'checkbox',value:row.active});
        form.append(action('Tiếp tục',null,true));
        const dlg=popForm(row.staff_role||row.role==='admin'?'Quản lý quyền nhân viên':'Cấp quyền nhân viên',form);
        if(row.presentationSample)form.prepend(node('small','Tài khoản mẫu chỉ dùng để thử phân quyền trong phiên này.'));
        if(staff)form.lastChild.before(tool('Quay lại','arrow-left',()=>{dlg.close();if(!row.staff_role&&row.role==='customer')addStaff()},'outline'));
    }
    const status=r=>!r.active?'Đã khóa':staff?name(r):r.purchases?'Đã mua hàng':'Chưa mua hàng';
    const list=listing(view,staff?'staff':'users',accounts,
        staff?['Nhân viên','Email','Điện thoại','Vai trò','Trạng thái']:['Khách hàng','Email','Điện thoại','Đơn hoàn thành','Tổng chi','Trạng thái'],
        r=>[customerCell(r.display_name,r.studio_avatar),r.email,r.phone||'—',...(staff?[name(r)]:[r.purchases,formatMoney(r.spent)]),badge(!r.active?'Đã khóa':r.signed_in?'Có phiên đăng nhập':'Hoạt động')],
        {status,demoActions:staff,states:staff?[...roles.slice(1).map(v=>v[1]),'Đã khóa']:['Chưa mua hàng','Đã mua hàng','Có phiên đăng nhập','Đã khóa'],
        matches:(r,k)=>k==='Có phiên đăng nhập'?r.signed_in:k==='Đã mua hàng'?r.purchases>0:k==='Chưa mua hàng'?!r.purchases:status(r)===k,edit:staff?edit:r=>r.staff_role||r.role==='admin'?edit(r):customerProfile(r),more:staff?null:(r,add)=>add('Quản lý quyền nhân viên','user-cog',()=>edit(r))});
    list.search.placeholder='Tên, email, SĐT hoặc mã tài khoản';
    if(!staff){
        toolbar(view,tool('Thêm khách hàng','plus',()=>customerProfile(),'primary'));
        toolbar(view,tool('Nhân viên & phân quyền','user-cog',()=>go('staff'),'outline'));
        return;
    }
    function addStaff(){
        const box=node('div',null,{class:'order-fields'});
        const input=field(box,'Tìm tài khoản đã đăng ký','lookup',{type:'search',placeholder:'Tên, email, số điện thoại hoặc mã'});
        const results=node('div');
        box.append(results);
        const dialog=popForm('Thêm nhân viên',box);
        dialog.classList.add('staff-picker');
        results.className='staff-results';
        input.focus();
        function refresh(){
            results.replaceChildren();
            const q=input.value.trim().toLowerCase();
            for(const r of rows.filter(r=>(Number(r.id)>0||r.presentationSample)&&r.active&&!r.staff_role&&r.role==='customer'&&[r.id,r.email,r.display_name,r.phone].join(' ').toLowerCase().includes(q)).slice(0,30)){
                const b=action('',()=>{dialog.close();edit(r)});
                b.className='item';
                b.append(customerCell(r.display_name,r.studio_avatar),node('small',r.email),node('span','Chọn',{class:'outline'}));results.append(b);
            }
            if(!results.childElementCount)results.append(node('p','Không tìm thấy tài khoản phù hợp.'));
        }
        input.oninput=refresh;refresh();
    }
    toolbar(view,tool('Thêm nhân viên','plus',addStaff,'primary'));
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
        categories:['Thêm danh mục',['Danh mục','Đường dẫn','Số sản phẩm'],r=>[photo(r),r.id,r.product_count]],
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
    const [areas,products]=await Promise.all([api('/shipping-areas?level=province'),custom?[]:api(sectionPath('variants'))]);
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
        orderFilters={};savedFilters.delete('orders');await browse('orders',order.code);
    });
    field(form,'Người nhận','recipient',{required:'',maxlength:100});
    field(form,custom?'Email tài khoản khách hàng':'Email khách hàng','email',{type:'email',required:''});
    field(form,'Số điện thoại','phone',{type:'tel',required:''});
    field(form,'Tỉnh / Thành phố','areaId',{required:'',choices:[['','Chọn tỉnh / thành phố'],...areas.map(a=>[a.id,a.province])]});
    field(form,'Địa chỉ nhận hàng','address',{required:'',minlength:5});
    if(custom){
        for(const [key,title] of [['subject','Mẫu đặt làm'],['color','Màu sắc'],['size','Kích thước']])field(form,title,key,{required:''});
        field(form,'Ngày khách muốn nhận','requestedDate',{type:'date',required:'',min:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(Date.now()+5*86400000)});
        field(form,'Ghi chú','note',{type:'textarea'});
    }else field(form,'Sản phẩm','variantId',{required:'',choices:products.filter(v=>v.is_active&&v.available>0).map(v=>[v.id,v.product_name+' / '+v.name+' / '+formatMoney(v.price)])});
    field(form,'Số lượng','quantity',{value:1,type:'number',min:1,max:custom?10:99,required:''});
    form.append(action(custom?'Lưu yêu cầu':'Xem tổng thanh toán',null,true));
    popForm(custom?'Thêm yêu cầu':'Tạo đơn hàng',form,true);
}
function customerProfile(row){
    const form=createForm(async f=>{
        const data=getFields(f);
        await api(sectionPath('profiles'),{...data,id:row?.id,avatar:Number(data.avatar)});
        await browse('users');
    });
    field(form,'Tên khách hàng','name',{required:'',value:row?.display_name});
    field(form,'Email','email',{required:'',type:'email',value:row?.email,...(row?{readonly:''}:{})});
    field(form,'Điện thoại','phone',{type:'tel',value:row?.phone??''});
    const choices=node('div',null,{class:'petPicker'}),grid=node('div');
    choices.append(node('b','Ảnh đại diện'),grid);
    pets.forEach((title,i)=>{
        const label=node('label',null,{title});
        label.innerHTML=pet(i);
        const input=node('input',null,{type:'radio',name:'avatar',value:i});
        input.checked=i===Number(row?.studio_avatar??0);
        label.prepend(input);grid.append(label);
    });
    form.append(choices);
    if(!row)form.append(node('small','Tài khoản mới dùng chức năng Quên mật khẩu để tự thiết lập mật khẩu qua email.'));
    form.append(action('Lưu thông tin',null,true));
    popForm(row?'Chỉnh sửa khách hàng':'Thêm khách hàng',form);
}


function compareControl(section){
    const prior=comparison(dashboardFilters);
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
    const update=r=>{dashboardFilters=r;return browse(section)};
    const bar=node('div',null,{class:'buckets'});
    const type=node('select',null,{'aria-label':'Kỳ báo cáo'});
    const [y,m]=dashboardFilters.from.split('-').map(Number);
    const iso=d=>d.toISOString().slice(0,10);
    const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
    function period(size,offset=0){
        const start=Math.floor((m-1)/size)*size+offset*size;
        return {from:iso(new Date(Date.UTC(y,start,1))),to:iso(new Date(Date.UTC(y,start+size,0)))};
    }
    type.append(new Option('Tùy chỉnh',''),new Option('Theo tháng','1'),new Option('Theo quý','3'));
    type.firstChild.disabled=true;
    for(const size of [1,3])if(period(size).from===dashboardFilters.from&&period(size).to===dashboardFilters.to)type.value=size;
    type.onchange=()=>update(period(+type.value));
    const size=Number(type.value)||1;
    const step=n=>tool('',n===1?'chevron-right':'chevron-left',()=>update(period(size,n)),'mini');
    const prev=step(-1),next=step(1);
    next.disabled=period(size,1).from>now;
    prev.title='Kỳ trước';next.title='Kỳ sau';
    bar.append(type,prev,node('b',(size===3?'Quý '+Math.ceil(m/3):'Tháng '+m)+' / '+y),next);
    view.append(bar);toolbar(view,picker(dashboardFilters,update));
}
async function studioPage(section,view){
    const query=r=>'?'+new URLSearchParams(r);
    const financial=['profitReport','financeReport'].includes(section);
    if(financial||['salesReport','buyerReport'].includes(section))periodBar(view,section);
    if(financial){
        const prior=comparison(dashboardFilters);
        const compare=compareState.mode!=='off';
        const load=range=>api(sectionPath('dashboard')+query(range)).then(x=>calculate(x.daily,true));
        const [a,b]=await Promise.all([load(dashboardFilters),compare?load(prior):null]);
        const label=r=>[r.from,r.to].map(d=>d.split('-').reverse().join('/')).join(' – ');
        const money=n=>n==null?'Chưa đủ dữ liệu':formatMoney(n);
        const box=node('div',null,{class:'card profitIntro'});
        const partial=a.missing||b?.missing;
        box.append(node('div',a.missing?'Lợi nhuận tạm tính':'Lợi nhuận trước thuế'),node('strong',money(a.profit)),node('small',a.missing?a.pending?'Doanh thu chưa tính lãi '+money(a.pending):a.estimated+' đơn dùng giá vốn ước tính'+' theo định mức':'Doanh thu đơn hoàn thành trừ giá vốn và chi phí vận hành.'),compareControl(section),tool('Về Dashboard','arrow-left',()=>go('dashboard'),'outline'));
        view.append(box);
        const rows=[['Doanh thu đơn hoàn thành',v=>v.revenue],...(a.pending||b?.pending?[['Doanh thu chờ giá vốn',v=>v.pending||0]]:[]),[partial?'Giá vốn tạm tính':'Giá vốn hàng bán',v=>v.cost],[partial?'Lãi gộp tạm tính':'Lợi nhuận gộp',v=>v.profit==null?null:v.profit+v.expense],['Chi phí vận hành',v=>v.expense],[partial?'Lợi nhuận tạm tính':'Lợi nhuận trước thuế',v=>v.profit]];
        if(section==='financeReport')rows.push(['Biên lợi nhuận trước thuế',v=>!v.missing&&v.revenue&&v.profit!=null?v.profit*100/v.revenue:null,true]);
        listing(view,section,rows,['Chỉ tiêu',label(dashboardFilters),...(compare?[label(prior),'Chênh lệch']:[])],([name,read,pct])=>{
            const fmt=v=>pct?v==null?'—':v.toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':money(v);
            const n=read(a),p=b&&read(b);
            return [name,fmt(n),...(compare?[fmt(p),n==null||p==null?'—':pct?(n-p).toLocaleString('vi-VN',{maximumFractionDigits:1})+' điểm %':money(n-p)]:[])];
        });
        return;
    }
    const rows=await api(sectionPath(section)+(['salesReport','buyerReport'].includes(section)?query(dashboardFilters):''));
    const report={
        salesReport:[['Sản phẩm','Đã bán','Tiền hàng','Lãi gộp'],r=>[photo(r),r.sold,formatMoney(r.revenue),r.profit==null?'—':formatMoney(r.profit)],'Lãi gộp phân bổ giá vốn và giảm giá theo tỷ trọng tiền hàng của từng món, chưa gồm phí vận chuyển.'],
        buyerReport:[['Khách hàng','Số đơn','Chi tiêu','Trung bình mỗi đơn'],r=>[customerCell(r.display_name),r.purchases,formatMoney(r.spent),formatMoney(Math.round(r.spent/r.purchases))],'Chỉ tính đơn đã hoàn thành của khách có tài khoản.'],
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
async function manage(section, view) {
    if(Object.hasOwn(extraPages,section))return studioPage(section,view);
    if (section === 'users' || section === 'staff') return people(view,await api(sectionPath('users')),section==='staff');
    const query = section === 'products' ? new URLSearchParams(productRange||dashboardFilters).toString() : section === 'dashboard'
        ? new URLSearchParams(Object.entries(dashboardFilters).filter(([,value])=>value)).toString()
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
            r=>[photo({...r,id:r.product_id}),customerCell(r.recipient),'★'.repeat(r.rating)+'☆'.repeat(5-r.rating),r.comment,badge(status(r))],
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
            cash:[['Giao dịch','Ngày','Phương thức','Số tiền','Trạng thái'],r=>[['expense','manual'].includes(r.kind)?r.id:(r.kind==='refund'?'Hoàn tiền':r.method==='cod'?'Thu COD':r.method==='custom'?'Thu đặt làm':'Thu đơn online')+' / '+r.id,day(r.day),cashMethod(r),formatMoney(r.amount),badge(state(r))],['Đã thu','Đã chi','Mô phỏng']],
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
        showCustomHistory = rows.has_custom_requests || onlineCustomEnabled;
        const previous=await api(sectionPath(section)+'?'+new URLSearchParams(comparison(dashboardFilters)));
        const [recent,stock,refunds]=await Promise.all([
            api('/admin/orders?'+query),api(sectionPath('variants')),allowed('refunds')?api(sectionPath('refunds')):[]
        ]);
        addExamples('refunds',refunds);
        const live=presentation?await request(sectionPath(section)+'?'+query):rows;
        view.append(...dashboardView(rows,previous,recent,stock,refunds,live));
        const count=live.daily.reduce((n,r)=>n+Number(r.completed),0);
        const revenue=view.querySelectorAll('.focus .stat')[1];
        const line=node('div',count+(presentation?' đơn thật hoàn thành':' đơn hoàn thành')+(presentation?' • '+formatMoney(calculate(live.daily).revenue):''),{class:'real-sales'});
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
    if(presentation&&order.recipient.startsWith('[Mẫu] '))header.prepend(badge('Mẫu'));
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
    address.append(node('h3','Người nhận'),customerCell(order.recipient.replace(/^\[Mẫu\] /,'')),node('p',order.phone),
        node('p',[order.address,order.ward,order.district,order.province].filter(Boolean).join(', ')));
    recipient.append(address);
    const sample=presentation&&order.recipient.startsWith('[Mẫu] ');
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
    const next = presentation&&order.recipient.startsWith('[Mẫu] ')?null:{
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

function listOrders() {
    const params = new URLSearchParams(orderFilters);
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
        row=>[node('b',row.code),customerCell(row.recipient),when(row),age(row),formatMoney(row.total),row.paymentMethod==='cod'?'COD':'VNPay',badge(state(row))],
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
    const dated=orderFilters.from&&orderFilters.to;
    const range=picker(dated?orderFilters:dashboardFilters,values=>{
        orderSelection={filter:grid.filter,search:grid.search.value};
        orderFilters={...orderFilters,...values};
        return browse('orders');
    });
    const summary=range.querySelector('summary');
    summary.title='Lọc theo ngày đặt hàng';
    if(!dated)summary.replaceChildren(icon('calendar-days'),'Tất cả ngày');
    grid.tools.append(range);
    if(Object.values(orderFilters).some(Boolean))grid.tools.append(tool('Xóa bộ lọc','x',()=>openOrders(),'link'));
    grid.search.placeholder='Tìm mã đơn hoặc khách hàng…';
    grid.search.addEventListener('keydown',e=>{
        if(e.key==='Enter'&&/^lenly-/i.test(grid.search.value.trim())){
            orderFilters.q=grid.search.value.trim();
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
const pets=['Gấu nâu','Thỏ hồng','Gấu trúc','Mèo cam','Ếch xanh','Koala','Cún con','Heo hồng']
function pet(n){
 let [bg,c,accent]=[['f9e5d5','c58a60','91543e'],['f6dbe4','fff9ed','ef9aae'],['d8ede7','fffdf6','443941'],['fae7cb','f3ae61','bd663c'],['e2f0cc','99ca77','659151'],['dce7fa','adbaca','fff3e6'],['f6e3bd','fff3d8','b67344'],['ede2f8','ffb3bc','ea8196']][n].map(x=>'#'+x)
 let oval=(x,y,a,b,f,angle=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'" transform="rotate('+angle+' '+x+' '+y+')"/>',ink='#432d32',art=oval(32,32,32,32,bg)
 for(let d of [-1,1]){
 let x=32+16*d
 art+=n===1?oval(32+10*d,18,7,16,c,d*12)+oval(32+10*d,17,3,10,accent,d*12):n===3?'<path fill="'+c+'" d="M'+(32+d*21)+' 34l0 -22 -'+(d===1?'14':'0')+' 10Z"/>'.replace(' -0 10',' 14 10'):n===6?oval(x,34,10,17,accent,-d*20):oval(x,22,n===5?12:9,n===5?12:9,n===2?accent:c)+(n===2||n===4?'':oval(x,22,n===5?8:5,n===5?8:5,accent))
 }
 art+=oval(32,37,n===6?19:22,19,c)
 if(n===3)art+='<path stroke="'+accent+'" stroke-width="3" stroke-linecap="round" d="M26 21l1 4M32 20v6M38 21l-1 4"/>'
 for(let d of [-1,1]){
 let x=32+10*d,y=n===4?25:35
 if(n===2)art+=oval(x,y,6,7,accent,-d*30)
 if(n===4)art+=oval(x,y,8,8,c)+oval(x,y,6,6,'white')
 art+=oval(x,y,2.7,3.4,n===2?'#201823':ink)+oval(x-.7,y-1,1,1,'white')+oval(32+14*d,41,4,2.4,'#f58e92')
 }
 if(n===7)art+=oval(32,42,10,7,accent)+oval(28,42,1.5,2.3,ink)+oval(36,42,1.5,2.3,ink)
 else if(n===4)art+='<path d="M24 38q8 9 16 0" stroke="'+ink+'" stroke-width="2" fill="none" stroke-linecap="round"/>'
 else art+=oval(32,43,9,7,'#fff4e2')+oval(32,39,n===5?4:3,n===5?5:2,n===1?accent:ink)+'<path d="M32 41v2q-2 4-5 1m5-1q2 4 5 1" stroke="'+ink+'" stroke-width="1.6" stroke-linecap="round" fill="none"/>'
 return '<svg class="petIcon" viewBox="0 0 64 64" aria-label="'+pets[n]+'">'+art+'<circle cx="32" cy="32" r="29.7" fill="none" stroke="white" stroke-dasharray="2 3" stroke-width="1.4"/></svg>'
}

function customerCell(name,avatar){
    const el=node('span',null,{class:'customerName'});
    const index=[...String(name).replace(/^\[Mẫu\] /,'')].reduce((n,c)=>n+c.codePointAt(0),0)%pets.length;
    el.innerHTML=pet(avatar??index);
    el.append(name);
    return el;
}


async function openOrders(status = '') {
    orderFilters = status ? {status,...dashboardFilters} : {};
    await browse('orders');
    if (!layout.hidden) find('#admin-section-title')?.focus();
}

const glyphs={materials:'layers',salesReport:'file-chart-column',stockReport:'file-box',financeReport:'file-spreadsheet',buyerReport:'contact-round',profitReport:'chart-no-axes-combined',settings:'settings',history:'history',dashboard:'layout-dashboard',orders:'shopping-bag',products:'package',variants:'warehouse',custom:'scissors',users:'users',reviews:'star',vouchers:'ticket-percent',expenses:'receipt-text',cash:'wallet',staff:'user-cog',categories:'shapes',gifts:'gift',shipping:'truck',promotions:'badge-percent',costs:'calculator',refunds:'undo-2'};
const navTitles={dashboard:'Dashboard',custom:'Đặt làm',reviews:'Đánh giá',variants:'Kho hàng',vouchers:'Mã giảm giá',staff:'Nhân viên'};
const primary=['dashboard','orders','products','variants'];
const shortcuts=['custom','users','reviews','vouchers','expenses','cash','staff'];
const allowed=k=>!allowedSections||allowedSections.includes(k);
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
                if(k==='orders'&&/^lenly-/i.test(q)){orderFilters={q};return browse(k)}
                if(k==='orders')orderFilters={};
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
    const idle=()=>!document.hidden&&!layout.hidden&&activeSection&&!document.querySelector('dialog[open]')&&
        !panel.querySelector('details[open]:not(.live-report),form :focus,input:focus,select:focus,textarea:focus')&&!panel.hasAttribute('aria-busy');
    if(checking||!idle())return;
    checking=true;
    try{
        const version=browseVersion;
        const next=await request('/admin/revision');
        if(!idle()||version!==browseVersion||next===revision)return;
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
        layout.hidden = signout.hidden = true;
        panel.replaceChildren();
        location.reload();
    } catch (error) {
        signout.disabled = false;
        notice(error.message,true);
    }
});
configurePresentation().then(()=>api('/custom/config')).then(({ acceptsNewRequests })=>{
    onlineCustomEnabled = acceptsNewRequests;
    if (acceptsNewRequests) sections.custom = 'Yêu cầu đặt làm';
    return api('/admin/access').then(({sections:access})=>{
        allowedSections = access;
        showCustomHistory = true;
        return browse(access?.[0] || 'dashboard');
    }).catch(error=>{
        if (error.status === 401) loginView();
        else throw error;
    });
}).catch(error=>notice(error.message,true));
