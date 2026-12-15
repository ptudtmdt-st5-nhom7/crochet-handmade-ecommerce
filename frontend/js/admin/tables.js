import { icon } from '../pages/studio-icons.js';
import { month } from '../pages/studio.js?v=20261215-9';
import { action, node } from '../api/order-api.js';
import { purchaseProductImage } from '../services/purchase-catalog.js';

export function createTablesView({
    adminState, panel, sections, choices
}) {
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
            if(adminState.presentation)select('Nguồn dữ liệu',r=>r.presentationSample||/^\[Mẫu\]/.test(r.id)?'Dữ liệu mẫu':'Thực tế');
        }
        if(key==='expenses')select('Nhóm chi phí',r=>r.category);
        if(['cash','expenses','costs'].includes(key)){
            const period=r=>(r.day||r.spent_on||'').slice(0,7);
            const month=r=>period(r).split('-').reverse().join('/');
            select('Tháng',month,[...new Set(rows.map(period).filter(Boolean))].sort().reverse().map(v=>v.split('-').reverse().join('/')));
        }
        if(key==='orders'&&adminState.presentation)select('Nguồn đơn',r=>r.presentationSample?'Đơn mẫu':'Đơn thật',['Đơn thật','Đơn mẫu']);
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
        toolbar(view,tool('Xuất CSV','download',()=>downloadTable(table,sections[key]+(adminState.presentation?' - Kèm dữ liệu mẫu':'')),'outline'));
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
                const sample=adminState.presentation&&(
                    (['users','expenses'].includes(key)&&Number(row.id)<0)||
                    (key==='reviews'&&Number(row.order_id)<0)||
                    row.presentationSample===true||
                    (key==='custom'&&row.subject?.startsWith('[Mẫu] '))||
                    (['cash','costs'].includes(key)&&/^\[Mẫu\]/.test(row.id))
                );
                if(adminState.presentation&&key==='orders'&&!sample)cells[0].append(node('span','Thật',{class:'live-source'}));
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
    function cashMethod(r){
        return r.category||({vnpay:'VNPay Sandbox',demo:'Thanh toán thử nghiệm',sandbox:'VNPay Sandbox',cod:'COD',custom:'Đặt làm'})[r.method]||r.method||'Khác';
    }

    return { tool, popForm, toolbar, savedFilters, listing, stockUnit, photo, badge, cashMethod };
}
