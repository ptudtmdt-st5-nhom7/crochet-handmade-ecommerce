import { icon } from '../pages/studio-icons.js';
import { overview, ledger, calculate } from '../pages/studio.js?v=20261215-9';
import { action, formatMoney, node } from '../api/order-api.js';
import { purchaseProductImage } from '../services/purchase-catalog.js';

export function createDashboardView({
    adminState, readyStatuses, customStatuses, orderStatusLabel, fill, tool,
    popForm, openOrders, allowed, go, browse
}) {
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
        const content = overview(rows,previous,adminState.dashboardFilters,async range=>{
            adminState.dashboardFilters = range;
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
        summary.append(node('span',adminState.presentation?'Thật + mẫu':'Chỉ dữ liệu thật',{class:'business-source'}));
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
            tr.onclick=()=>{adminState.orderFilters={};browse('orders',o.code)};
            tr.onkeydown=e=>{if(e.key==='Enter')tr.click()};
            body.append(tr);
        }
        const wrap=node('div',null,{class:'tablebox'});wrap.append(table);latest.append(wrap);
        if(!recent.length)latest.append(node('p','Chưa có đơn hàng trong kỳ.',{class:'admin-empty'}));
        grid.className='grid duo';
        const top=node('div',null,{class:'row'});
        const products=action('Chi tiết',()=>{adminState.productRange=adminState.dashboardFilters;return go('products')});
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

    return { dashboardView };
}
