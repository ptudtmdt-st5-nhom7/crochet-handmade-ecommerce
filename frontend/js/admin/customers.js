import { pets, pet } from '../components/pets.js';
import { action, createForm, field, formatMoney, getFields, node, notice } from '../api/order-api.js';

export function createCustomersView({
    adminState, api, choices, sectionPath, tool, popForm, toolbar, listing,
    badge, roles, previewRoles, go, browse
}) {
    function people(view,rows,staff){
        if(staff&&adminState.presentation)for(const row of rows)if(Number(row.id)<0){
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


    function customerCell(name,avatar){
        const el=node('span',null,{class:'customerName'});
        const index=[...String(name).replace(/^\[Mẫu\] /,'')].reduce((n,c)=>n+c.codePointAt(0),0)%pets.length;
        el.innerHTML=pet(avatar??index);
        el.append(name);
        return el;
    }

    return { people, customerCell };
}
