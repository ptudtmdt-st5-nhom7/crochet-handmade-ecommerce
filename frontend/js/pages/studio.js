import {icon} from './studio-icons.js';
import {action,api,createForm,field,formatMoney as money,node} from '../api/order-api.js';

const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
const date = (d,offset=0) => new Date(Date.parse(d)+offset*86400000).toISOString().slice(0,10);
const short = d=>d.split('-').reverse().slice(0,2).join('/');
const full = d=>d.split('-').reverse().join('/');
const days = (a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)+1;
const first = d=>d.slice(0,8)+'01';
export function month(){
    const from=first(today());
    return {from,to:date(first(date(from,32)),-1)};
}
export const compareState={mode:'auto'};
export function comparison({from,to}){
    if(compareState.mode==='custom')return compareState.range;
    if(compareState.mode==='year'){
        const shift=d=>{
            const start=String(Number(d.slice(0,4))-1)+d.slice(4,8)+'01';
            const day=date(start,Number(d.slice(8))-1);
            return first(day)===start?day:date(day,-1);
        };
        return {from:shift(from),to:shift(to>today()?today():to)};
    }
    const end=to>today()?today():to;
    if(from===first(from) && first(from)===first(end)){
        const prev=date(from,-1);
        return {from:first(prev),to:date(end,1)===first(date(end,1))?prev:date(first(prev),Math.min(days(from,end),days(first(prev),prev))-1)};
    }
    return {from:date(from,-days(from,end)),to:date(from,-1)};
}

export function picker(range,apply){
    const box=node('details',null,{class:'st-picker'});
    box.append(node('summary',full(range.from)+' – '+full(range.to)));
    box.querySelector('summary').prepend(icon('calendar-days'));
    const pop=node('div',null,{class:'st-pop'});
    const tabs=node('div',null,{class:'studio-tabs'});
    const body=node('div');
    const now=today();
    const quick=()=>{
        body.replaceChildren();
        const lastYear=new Date(now);
        lastYear.setUTCFullYear(lastYear.getUTCFullYear()-1);
        for(const [label,from] of [['Hôm nay',now],['Hôm qua',date(now,-1)],['7 ngày qua',date(now,-6)],['30 ngày qua',date(now,-29)],['12 tháng qua',date(lastYear.toISOString().slice(0,10),1)]]){
            const to=label==='Hôm qua'?from:now;
            const btn=action(label,()=>apply({from,to}));
            btn.className='st-option';
            btn.append(node('small',from===to?full(to):short(from)+' – '+short(to)));
            body.append(btn);
        }
    };
    const custom=()=>{
        let {from,to}=range, cursor=first(from), selectingEnd=false;
        const limit=month().to;
        function button(label,handler,attrs={}){
            const b=node('button',label,{type:'button',...attrs});
            b.onclick=handler;
            return b;
        }
        function draw(){
            const dates=node('div',null,{class:'st-dates'});
            for(const end of [false,true]){
                const b=button(end?'Đến ngày':'Từ ngày',()=>{selectingEnd=end;cursor=first(end&&to?to:from);draw()},{'aria-pressed':String(end===selectingEnd)});
                b.append(node('strong',end?(to?full(to):'Chọn ngày'):full(from)));
                dates.append(b);
            }
            const nav=node('div',null,{class:'st-head'});
            const year=node('select',null,{'aria-label':'Năm'});
            for(let i=Number(now.slice(0,4));i>=2000;i--) year.append(node('option',i,{value:i}));
            year.value=cursor.slice(0,4);
            year.onchange=()=>{cursor=year.value+cursor.slice(4);if(cursor>limit)cursor=first(limit);draw()};
            const prev=button('‹',()=>{cursor=first(date(cursor,-1));draw()},{'aria-label':'Tháng trước'});
            const next=button('›',()=>{cursor=first(date(cursor,32));draw()},{'aria-label':'Tháng sau'});
            prev.disabled=cursor==='2000-01-01';
            next.disabled=cursor===first(limit);
            nav.append(prev,node('strong','Tháng '+Number(cursor.slice(5,7))),year,next);
            const grid=node('div',null,{class:'st-calendar'});
            for(const label of ['T2','T3','T4','T5','T6','T7','CN'])grid.append(node('small',label));
            for(let i=0;i<(new Date(cursor).getUTCDay()+6)%7;i++)grid.append(node('span'));
            const last=date(first(date(cursor,32)),-1);
            for(let i=0;i<days(cursor,last);i++){
                const d=date(cursor,i);
                const b=button(i+1,()=>{
                    if(!selectingEnd||d<from){from=d;to=null;selectingEnd=true}
                    else{to=d;selectingEnd=false}
                    draw();
                },{'aria-label':full(d),'aria-pressed':String(d===from||d===to)});
                if(d>from&&d<to)b.className='within';
                b.disabled=d>now;
                grid.append(b);
            }
            const foot=node('div',null,{class:'st-head'});
            const submit=action('Áp dụng',()=>apply({from,to}));
            submit.disabled=!to;
            foot.append(button('Cả tháng',()=>{from=cursor;to=last;selectingEnd=false;draw()}),submit);
            body.replaceChildren(dates,nav,grid,foot);
        }
        draw();
    };
    for(const [label,render] of [['Chọn nhanh',quick],['Lịch',custom]]){
        const btn=node('button',label,{type:'button'});
        btn.onclick=()=>{
            for(const b of tabs.children)b.setAttribute('aria-pressed',String(b===btn));
            render();
        };
        tabs.append(btn);
    }
    tabs.firstChild.click();
    pop.append(tabs,body);
    box.append(pop);
    box.addEventListener('keydown',e=>{if(e.key==='Escape')box.open=false});
    box.addEventListener('focusout',e=>{if(e.relatedTarget&&!box.contains(e.relatedTarget))box.open=false});
    return box;
}

const metrics={profit:'Lợi nhuận trước thuế',revenue:'Doanh thu đơn hoàn thành',cost:'Giá vốn',expense:'Chi phí vận hành'};
export function calculate(data,partial=false){
    const sum={revenue:0,cost:0,expense:0,missing:0};
    for(const d of data) for(const k of Object.keys(sum))sum[k]+=Number(d[k]);
    sum.profit=sum.revenue-sum.cost-sum.expense;
    if(sum.missing){
        const pending=data.flatMap(d=>d.pending||[]);
        if(partial&&pending.length===sum.missing){
            const priced=pending.filter(x=>x.estimate!=null);
            sum.estimated=priced.length;

            sum.cost+=priced.reduce((n,x)=>n+Number(x.estimate),0);
            sum.pending=pending.filter(x=>x.estimate==null).reduce((n,x)=>n+Number(x.amount),0);
            sum.profit=sum.revenue-sum.pending-sum.cost-sum.expense;
        }else sum.profit=sum.cost=null;
    }
    return sum;
}
const value=n=>n===null?'Chưa đủ dữ liệu':money(n);
const delta=(n,p)=>n===null||p===null?'':p===0?(n===0?'Không đổi':'Kỳ trước bằng 0'):new Intl.NumberFormat('vi-VN',{style:'percent',maximumFractionDigits:1,signDisplay:'exceptZero'}).format((n-p)/Math.abs(p));

export function overview(rows,previous,range,apply){
    const prior=comparison(range);
    const total=calculate(rows.daily,true),old=calculate(previous.daily,true);
    const head=node('div',null,{class:'st-head'});
    head.append(node('span','So với '+full(prior.from)+' – '+full(prior.to)),picker(range,apply));
    const cards=node('div',null,{class:'grid focus'});
    for(const [key,label] of Object.entries(metrics)){
        const item=node('button',null,{type:'button',class:'stat card'+(key==='profit'?' win':'')});
        const incomplete=key==='profit'||key==='cost';
        const name=node('div',total.missing&&incomplete?(key==='profit'?'Lợi nhuận tạm tính':'Giá vốn tạm tính'):label,{class:'flex'});
        name.prepend(icon(({profit:'trending-up',revenue:'wallet',expense:'receipt-text',cost:'package'})[key]));
        const info=node('div');
        const change=delta(total[key],old[key]);
        const badge=node('span',change||'—',{class:'trend'});
        if(total[key]!==null && old[key]!==null && total[key]!==old[key])badge.prepend(icon(total[key]>old[key]?'arrow-up-right':'arrow-down-right'));
        if(incomplete&&total.missing)info.append(node('small',total.estimated===total.missing?total.missing+' đơn ước tính '+'theo định mức':(total.missing-total.estimated)+' đơn chưa tính lãi'));
        else if(compareState.mode!=='off'&&!(incomplete&&old.missing))info.append(badge,node('small','so với kỳ so sánh'));
        item.append(name,node('strong',value(total[key])),info);
        item.onclick=()=>{select.value=key;select.onchange()};
        cards.append(item);
    }
    const charts=node('div',null,{class:'grid duo'});
    const trend=node('div',null,{class:'card'});
    const toggle=node('div',null,{class:'st-head'});
    const select=node('select',null,{'aria-label':'Chỉ tiêu'});
    for(const [k,label] of Object.entries(metrics))select.append(node('option',({profit:'Lợi nhuận',revenue:'Doanh thu',cost:'Giá vốn',expense:'Chi phí'})[k],{value:k}));
    if(total.missing){
        select.value=total.pending?'revenue':'profit';
        select.options[0].text='Lãi tạm tính';
        select.options[2].text='Giá vốn tạm tính';
    }
    const choice=node('div',null,{class:'select flex'});
    choice.append(icon('chart-line'),select,icon('chevron-down'));
    toggle.append(node('h2','Xu hướng kinh doanh'),choice);
    const graph=node('div');
    trend.append(toggle,graph);
    select.onchange=()=>plot(graph,select.value,rows.daily,previous.daily,range,prior);
    select.onchange();
    const split=node('div',null,{class:'card breakdown'});
    const splitTitle=node('div',null,{class:'row'});
    const report=action('Xem lãi lỗ',()=>document.dispatchEvent(new Event('studio-profit')));
    report.className='link';report.prepend(icon('arrow-up-right'));
    splitTitle.append(node('h2','Cơ cấu doanh thu'),report);
    split.append(splitTitle);
    const ring=node('div',null,{class:'donut'});
    if(total.pending&&total.revenue>0&&total.profit!==null){
        const pct=n=>100*n/total.revenue+'%';
        const known=total.revenue-total.pending;
        ring.style.background=total.profit<0?'#efe6e9':'conic-gradient(#752442 '+pct(total.cost)+', #eb999d 0 '+pct(total.cost+total.expense)+', #eac392 0 '+pct(known)+', #8194b1 0)';
        ring.append(node('span','Đã có giá vốn'),node('strong',(100*known/total.revenue).toFixed(1).replace('.',',')+'%'));
    }else if(total.profit!==null && total.revenue>0 && total.profit>=0){
        const a=100*total.cost/total.revenue,b=100*total.expense/total.revenue;
        ring.style.background='conic-gradient(#752442 '+a+'%, #eb999d 0 '+(a+b)+'%, #eac392 0)';
        ring.append(node('span',total.estimated?'Biên lãi tạm tính':'Biên lợi nhuận'),node('strong',((100-a-b).toFixed(1)).replace('.',',')+'%'));
    }else ring.append(node('span',total.missing?'Thiếu giá vốn':total.profit<0?'Đang lỗ':'Chưa có doanh thu'));
    const hole=node('div',null,{class:'hole'});
    hole.append(node('small',ring.firstChild.textContent));
    if(ring.children.length>1)hole.append(node('b',ring.lastChild.textContent));
    else ring.style.background='#efe6e9';
    ring.replaceChildren(hole);split.append(ring);
    for(const [k,name] of [['cost','Giá vốn'],['expense','Chi phí'],['profit',total.missing?'Lãi tạm tính':'Lợi nhuận'],...(total.pending?[['pending','Chờ giá vốn']]:[])]){
        const line=node('div',null,{class:'row legendrow'});
        const group=node('div',name,{class:'flex'});
        const marker=node('i');
        marker.style.background=({cost:'#722643',expense:'#e49a9d',profit:'#e9c699',pending:'#8194b1'})[k];
        group.prepend(marker);
        line.append(group,node('b',value(total[k])),node('small',total.revenue&&total[k]!==null?(100*total[k]/total.revenue).toFixed(1).replace('.',',')+'%':'—'));
        split.append(line);
    }
    charts.append(trend,split);
    return [head,cards,charts];
}

function plot(root,key,current,previous,range,prior){
    const end=range.to>today()?today():range.to;
    const count=days(range.from,end);
    const step=Math.ceil(count/62);
    const series=(items,start,last)=>Array.from({length:Math.ceil(count/step)},(_,i)=>{
        const d=date(start,i*step),limit=date(d,step);
        return {d,n:d>last?null:calculate(items.filter(x=>x.day>=d&&x.day<limit),true)[key]};
    });
    const a=series(current,range.from,end),b=series(previous,prior.from,prior.to);
    const show=compareState.mode!=='off';if(!show)b.forEach(p=>p.n=null);
    const vals=[...a,...b].map(x=>x.n).filter(n=>n!==null);
    const max=Math.max(0,...vals), min=Math.min(0,...vals);
    const raw=(max-min||1000)/4;
    const power=10**Math.floor(Math.log10(raw));
    const interval=[1,2,5,10].find(n=>n*power>=raw)*power;
    const low=Math.floor(min/interval)*interval;
    const high=Math.ceil(max/interval)*interval||(min<0?0:interval*4);
    const scale=interval>=1000000?1000000:interval>=1000?1000:1;
    const legend=node('div',null,{class:'st-legend'});
    legend.append(node('span',(scale===1?'Đồng':scale===1000?'Nghìn đồng':'Triệu đồng')+(step>1?' / '+step+' ngày':'')),node('span',short(range.from)+' – '+short(end)),node('span',short(prior.from)+' – '+short(prior.to)));
    if(!show)legend.lastChild.remove();
    const frame=node('div',null,{class:'st-frame'});
    const canvas=node('canvas',null,{'aria-label':metrics[key]});
    const tip=node('div',null,{class:'st-tip',hidden:''});
    frame.append(canvas,tip);
    root.replaceChildren(legend,frame);
    let index=-1, left=0, span=1;
    function draw(){
        const w=frame.clientWidth,h=frame.clientHeight;
        const ratio=window.devicePixelRatio||1;
        canvas.width=w*ratio;canvas.height=h*ratio;
        const c=canvas.getContext('2d');
        c.scale(ratio,ratio);
        const y=n=>14+(high-n)/(high-low)*(h-48);
        c.font='14px Be,sans-serif';
        const labels=Array.from({length:Math.round((high-low)/interval)+1},(_,i)=>{
            const n=low+interval*i;
            return {n,text:(n/scale).toLocaleString('vi-VN',{maximumFractionDigits:2})};
        });
        // Keep the full label inside the canvas, including after the web font loads.
        left=Math.max(54,16+Math.ceil(Math.max(...labels.map(t=>c.measureText(t.text).width))));
        const right=Math.max(24,6+Math.ceil(c.measureText(short(end)).width/2));
        span=Math.max(1,w-left-right);
        const x=i=>left+(a.length===1?span/2:span*i/(a.length-1));
        c.fillStyle='#675761';
        c.textAlign='right';
        for(const {n,text} of labels){
            c.fillText(text,left-8,y(n)+4);

            c.strokeStyle='#efe6e9';c.beginPath();c.moveTo(left,y(n));c.lineTo(left+span,y(n));c.stroke();
        }
        c.textAlign='center';
        const ticks=Math.max(1,Math.min(a.length,Math.floor(span/66)+1));
        for(let j=0;j<ticks;j++){
            const i=Math.round(j*(a.length-1)/Math.max(1,ticks-1));
            c.fillText(short(a[i].d),x(i),h-8);
        }
        if(index>=0){c.strokeStyle='#c499ab';c.beginPath();c.moveTo(x(index),12);c.lineTo(x(index),h-32);c.stroke()}
        for(const [points,color,width] of [[b,'#8396b2',2],[a,'#ac2253',3]]){
            c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';
            points.forEach(({n},i)=>{
                if(n===null)return;
                if(!i||points[i-1].n===null)c.moveTo(x(i),y(n));
                else{
                    const mid=(x(i-1)+x(i))/2;
                    c.bezierCurveTo(mid,y(points[i-1].n),mid,y(n),x(i),y(n));
                }
            });
            c.stroke();
            if(points===a&&points.every(v=>v.n!==null)){
                c.lineTo(x(points.length-1),y(0));c.lineTo(x(0),y(0));c.closePath();
                const fill=c.createLinearGradient(0,14,0,h-34);
                fill.addColorStop(0,'#ac22534a');fill.addColorStop(1,'#ac225305');
                c.fillStyle=fill;c.fill();
            }
            points.forEach(({n},i)=>{
                if(n===null|| (index!==i && points[i-1]?.n!=null))return;
                c.beginPath();c.arc(x(i),y(n),index===i?5:3,0,Math.PI*2);c.fillStyle=color;c.fill();
            });
        }
        if(index>=0){
            const p=a[index],q=b[index];
            tip.replaceChildren();
            for(const v of (show?[p,q]:[p])){
                const line=node('div',short(v.d));
                line.append(node('strong',value(v.n)));tip.append(line);
            }
            if(show)tip.append(node('small',delta(p.n,q.n)));
            tip.hidden=false;
            tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(index)+(x(index)+tip.offsetWidth+12>w?-tip.offsetWidth-12:12)))+'px';
            tip.style.top=Math.max(0,Math.min(h-tip.offsetHeight,y(p.n??0)-44))+'px';
        }
    }
    canvas.onpointermove=e=>{
        index=Math.max(0,Math.min(a.length-1,Math.round((e.offsetX-left)/span*(a.length-1))));
        draw();
    };
    frame.onpointerleave=()=>{index=-1;tip.hidden=true;draw()};
    const observer=new ResizeObserver(draw);
    observer.observe(frame);
    document.fonts.ready.then(()=>{if(frame.isConnected)draw()});
    const cleanup=new MutationObserver(()=>{if(!frame.isConnected){observer.disconnect();cleanup.disconnect()}});
    cleanup.observe(document.body,{subtree:true,childList:true});
}

export function ledger(section,row,reload){
    const card=node('section',null,{class:'admin-card studio-ledger'});
    const save=async data=>{
        await api('/admin/manage/'+section,data);
        await reload();
    };
    const expense=(row={})=>{
        const form=createForm(f=>{
            const data=Object.fromEntries(new FormData(f));
            return save({...data,id:row.id,paid:f.elements.paid.checked,amount:Number(data.amount)});
        });
        field(form,'Khoản chi','title',{required:'',value:row.title,maxlength:120});
        field(form,'Nhóm chi phí','category',{required:'',value:row.category,maxlength:60});
        field(form,'Ngày','day',{type:'date',required:'',value:row.spent_on||today()});
        field(form,'Số tiền (₫)','amount',{type:'number',required:'',min:1,max:100000000,value:row.amount});
        field(form,'Đã chi','paid',{type:'checkbox',value:row.paid??true});
        form.append(action('Lưu khoản chi',null,true));
        if(row.id)form.append(action('Xóa',()=>confirm('Xóa khoản chi này?')&&save({id:row.id,voided:true})));
        return form;
    };
    if(section==='expenses')return expense(row);
    const form=createForm(f=>save({id:row.id,amount:Number(f.elements.amount.value)}));
    if(row.estimate!=null)form.append(node('p','Giá vốn tự tính theo định mức là '+money(row.estimate)+'. Lưu để dùng giá nhập tay cho riêng đơn này.',{class:'sub'}));
    field(form,'Giá vốn (₫)','amount',{type:'number',required:'',min:0,max:100000000,value:row.cost_amount??row.estimate??''});
    form.append(action('Lưu giá vốn',null,true));
    return form;
}
