import { pet, pets } from '../components/pets.js';
import { action, api, createForm, field, find, formatMoney, formatTime, getFields, goToPayment, labelFor, node, notice } from '../api/order-api.js';
import { switchShopper } from '../utils/shopper.js';
import { readViewedProductIds, renderRecentlyViewed } from '../components/product-shelf.js';
import { fetchPurchaseData, purchaseProductImage } from '../services/purchase-catalog.js';
function orderReviewButton(order,products){
    const trigger=action('Đánh giá đơn hàng',()=>{
        const dialog=node('dialog',null,{class:'order-feedback','aria-labelledby':'feedback-title'});
        const top=node('header');
        const close=action('×',()=>dialog.close());
        close.setAttribute('aria-label','Đóng');
        top.append(node('h2','Đánh giá đơn hàng',{id:'feedback-title'}),close);
        dialog.append(top,node('small',order.code));
        let collapse;
        const progress=node('small',null,{class:'review-progress'});
        const updateCount=()=>progress.textContent='Đã đánh giá '+products.filter(p=>p.reviewed).length+'/'+products.length;
        if(products.length>1){updateCount();dialog.append(progress)}
        for(const product of products){
            const card=node('section');
            const label=node('div');
            const image=purchaseProductImage(product);
            if(image)label.append(node('img',null,{src:'./'+image,alt:''}));
            label.append(node('strong',product.name));
            card.append(label);
            function showSaved(){
                const stars=node('p','★'.repeat(product.rating)+'☆'.repeat(5-product.rating),{class:'stars'});
                card.replaceChildren(label,stars);
                if(product.comment)card.append(node('p',product.comment));
                if(product.reply)card.append(node('p','Lenly phản hồi: '+product.reply));
            }
            if(product.reviewed)showSaved();
            else{
                const error=node('small',null,{role:'alert'});
                const form=createForm(async f=>{
                    const {rating,comment}=getFields(f);
                    const path=product.grouped?'/account/orders/'+order.code+'/review-groups/'+encodeURIComponent(product.id)
                        :'/products/'+encodeURIComponent(product.id)+'/reviews';
                    try{
                        await api(path,{orderCode:order.code,rating:Number(rating),comment:comment.trim()});
                        Object.assign(product,{reviewed:true,rating:Number(rating),comment:comment.trim()});
                        toggle?.remove();
                        updateCount();
                        showSaved();
                        card.append(node('small','Đã gửi đánh giá',{role:'status'}));
                    }catch(e){error.textContent=e.message}
                });
                const stars=node('div',null,{class:'stars',role:'radiogroup','aria-label':'Chọn số sao'});
                for(let i=1;i<=5;i++){
                    const star=node('label');
                    const radio=node('input',null,{type:'radio',name:'rating',value:i,required:'','aria-label':i+' sao'});
                    radio.onchange=()=>Array.from(stars.children).forEach((s,n)=>s.classList.toggle('lit',n<i));
                    star.append(radio,node('span','★'));stars.append(star);
                }
                form.append(stars,node('textarea',null,{name:'comment',maxlength:500,rows:3,'aria-label':'Nhận xét',
                    placeholder:product.grouped?'Bạn thấy cả bộ thế nào?':'Chia sẻ cảm nhận của bạn…'}),error,action('Gửi đánh giá',null,true));
                let toggle;
                if(products.length>1){
                    function expand(open){
                        form.hidden=!open;
                        toggle.textContent=open?'Thu gọn':'Đánh giá';
                        toggle.setAttribute('aria-expanded',String(open));
                        toggle.setAttribute('aria-label',toggle.textContent+' '+product.name);
                    }
                    toggle=action('Đánh giá',()=>{
                        const open=form.hidden;
                        collapse?.();
                        expand(open);
                        collapse=open?()=>expand(false):null;
                    });
                    expand(false);
                    label.append(toggle);
                }
                card.append(form);
            }
            dialog.append(card);
        }
        document.body.append(dialog);
        dialog.onclose=()=>{dialog.remove();trigger.focus()};
        dialog.showModal();
    });
    trigger.classList.add('order-feedback-open');
    return trigger;
}


import { updateAccountShortcut } from '../components/account-shortcut.js';
import { customerYarnQuantity } from '../utils/yarn.js';
import { orderAddress, provinceLabel, provinceChoices, streetAddress } from '../utils/delivery-address.js';
import { renderAuthCard } from './account-auth.js?v=20261215-2';

const guestPanel = find('[data-account-guest]');
const dashboard = find('[data-account-dashboard]');
const profile = find('[data-account-profile]');
const addressPanel = find('[data-addresses]');
const history = find('[data-history]');
const returnTo = new URLSearchParams(location.search).get('returnTo');
const orderColumns = [
    ['code', 'Đơn hàng'], ['date', 'Ngày'], ['address', 'Địa chỉ'], ['total', 'Tổng tiền'],
    ['status', 'Trạng thái'], ['payment', 'Thanh toán'], ['review', 'Đánh giá'],
];
let loadVersion = 0;
let historyOwner;
let lastOrders;
let refreshTimer;

function scheduleOrderRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(async () => {
        if (document.hidden || dashboard.hidden || !historyOwner || find('#lich-su-don').hidden) return;
        const version = loadVersion;
        const owner = historyOwner;
        const request = refreshTimer;
        const stale = () => version !== loadVersion || request !== refreshTimer;
        try {
            const current = await api('/account');
            if (stale()) return;
            if (current.id !== owner) return await reload();
            const orders = await api('/account/orders');
            if (stale() || JSON.stringify(orders) === lastOrders) return;
            const expanded = [...history.querySelectorAll('[aria-expanded="true"]')].map(button => {
                const id = button.getAttribute('aria-controls');
                return [id, document.getElementById(id)?.querySelector('[name="reason"]')?.value];
            });
            renderOrderHistory(orders);
            for (const [id, reason] of expanded) {
                const detail = document.getElementById(id);
                if (!detail) continue;
                detail.hidden = false;
                detail.closest('tbody').querySelector('[aria-controls]').setAttribute('aria-expanded', 'true');
                const field = detail.querySelector('[name="reason"]');
                if (field && reason) field.value = reason;
            }
        } catch (error) {
            if (stale()) return;
            if (error.status === 401) return reload().catch(err => notice(err.message,true));
            notice(error.message,true);
        }
    }, 150);
}
window.addEventListener('focus', scheduleOrderRefresh);
document.addEventListener('visibilitychange', scheduleOrderRefresh);
window.addEventListener('hashchange', scheduleOrderRefresh);
window.addEventListener('pageshow', event => { if (event.persisted) scheduleOrderRefresh(); });

function showAccountPanel() {
    if (dashboard.hidden) return;
    const panels = [...dashboard.querySelectorAll('[data-account-panel]')];
    const targetId = location.hash.slice(1);
    const orderTarget = /^don-LENLY-[A-F0-9]{16}$/.test(targetId);
    const order = orderTarget ? document.getElementById(targetId) : null;
    const active = orderTarget ? panels.find(panel => panel.id === 'lich-su-don')
        : panels.find(panel => panel.id === targetId) ?? panels[0];
    for (const panel of panels) panel.hidden = panel !== active;
    for (const link of dashboard.querySelectorAll('[data-account-navigation] a')) {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }
    if (order) {
        const button = order.querySelector('[aria-controls]');
        const details = document.getElementById(button.getAttribute('aria-controls'));
        details.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        order.scrollIntoView({ block: 'nearest' });
    }
}

function renderPasswordForm() {
    const form = createForm(async instance => {
        const { currentPassword, newPassword, repeatPassword } = getFields(instance);
        if (newPassword !== repeatPassword) throw new Error('Hai lần nhập mật khẩu mới chưa khớp.');
        await api('/account/password', { currentPassword, newPassword });
        instance.reset();
        notice('Đã đổi mật khẩu.');
    });
    field(form, 'Mật khẩu hiện tại', 'currentPassword', { type: 'password', required: '', maxlength: 128, autocomplete: 'current-password' });
    const options = { type: 'password', required: '', minlength: 10, maxlength: 128, autocomplete: 'new-password' };
    field(form, 'Mật khẩu mới', 'newPassword', options);
    field(form, 'Nhập lại mật khẩu mới', 'repeatPassword', options);
    form.append(action('Lưu mật khẩu', null, true));
    find('[data-account-password]').replaceChildren(form);
}

let productCatalog;
function loadCatalog() {
    productCatalog ??= fetchPurchaseData('./api/products').catch(error => {
        productCatalog = null;
        throw error;
    });
    return productCatalog;
}

function renderOrderDetails(order) {
    const list = node('ul', null, { class: 'history-items' });
    const thumbnails = [];
    for (const item of order.items) {
        const row = node('li');
        const image = node('img', null, { alt:'', width:56, height:56, loading:'lazy' });
        const fallback = './assets/images/brand/logo.png';
        image.src = fallback;
        image.addEventListener('error', () => { image.src = fallback; }, {once:true});
        thumbnails.push({image, variantId:item.variantId});
        const info = node('div');
        const yarn = customerYarnQuantity(item);
        const variant = item.variantName === 'Mặc định' ? '' : item.variantName;
        const detail = yarn ?? [variant, '× ' + item.quantity].filter(Boolean).join(' ');
        info.append(node('strong', item.productName), node('small', detail));
        row.append(image, info);
        list.append(row);
    }
    loadCatalog().then(products => {
        const byVariant = new Map(products.flatMap(product =>
            product.variants.map(variant => [variant.id, purchaseProductImage(product)])));
        for (const {image, variantId} of thumbnails) {
            const path = byVariant.get(variantId);
            if (path) image.src = './' + path;
        }
    }).catch(() => {}); // Vẫn đọc được đơn cũ nếu danh mục tạm thời không tải được.
    const cell = node('td', null, { colspan: orderColumns.length, role: 'cell' });
    cell.append(list, node('a', 'Hỏi về đơn này', {
        class: 'button button-secondary', href: '/account.html', 'data-support-chat': '', 'data-order-code': order.code,
    }));
    if (order.status === 'awaiting_payment' && order.paymentMethod === 'sandbox' && Date.parse(order.expiresAt) > Date.now()) {
        cell.append(action('Tiếp tục thanh toán',()=>goToPayment({kind:'ready',code:order.code},'./account.html#don-' + order.code)));
    }
    if (['pending', 'awaiting_payment'].includes(order.status)) {
        const form = createForm(async instance => {
            await api('/account/orders/' + encodeURIComponent(order.code) + '/cancel', getFields(instance));
            await reload();
        });
        field(form, 'Lý do hủy', 'reason', { required: '', maxlength: 500 });
        form.append(action('Hủy đơn', null, true));
        cell.append(form);
    }
    const row = node('tr', null, {
        id: 'chi-tiet-' + order.code, class: 'account-order-details', role: 'row', hidden: '',
    });
    row.append(cell);
    return row;
}

function renderOrderHistory(orders) {
    lastOrders = JSON.stringify(orders);
    const table = node('table', null, { class: 'account-order-table', role: 'table', 'aria-labelledby': 'account-orders-title' });
    const head = node('thead', null, { role: 'rowgroup' });
    const headings = node('tr', null, { role: 'row' });
    for (const [key, label] of orderColumns) {
        headings.append(node('th', label, { id: 'order-column-' + key, scope: 'col', role: 'columnheader' }));
    }
    head.append(headings);
    table.append(head);
    if (!orders.length) {
        const body = node('tbody', null, { role: 'rowgroup' });
        const empty = node('tr', null, { role: 'row' });
        empty.append(node('td', 'Chưa có đơn mua hàng.', {
            colspan: orderColumns.length, class: 'account-orders-empty', role: 'cell',
        }));
        body.append(empty);
        table.append(body);
    }
    for (const order of orders) {
        const details = renderOrderDetails(order);
        const entry = node('tbody', null, { class: 'account-order-entry', role: 'rowgroup' });
        entry.dataset.status = order.status;
        const row = node('tr', null, {
            id: 'don-' + order.code, class: 'account-order-summary', role: 'row',
        });
        const codeCell = node('td');
        const expand = node('button', order.code, {
            type: 'button', class: 'account-order-toggle', 'aria-expanded': 'false', 'aria-controls': details.id,
        });
        expand.addEventListener('click', () => {
            details.hidden = !details.hidden;
            expand.setAttribute('aria-expanded', String(!details.hidden));
        });
        codeCell.append(expand);
        const reviewCell = node('td');
        const products = order.reviewProducts ?? [];
        if (products.length) {
            reviewCell.append(orderReviewButton(order,products));
        } else {
            reviewCell.textContent = ['pending', 'confirmed', 'preparing', 'shipping', 'awaiting_payment', 'delivery_failed']
                .includes(order.status) ? 'Sau khi giao hàng' : '—';
        }
        const cells = [codeCell, node('td', formatTime(order.createdAt)),
            node('td', orderAddress(order.deliveryAddress)), node('td', formatMoney(order.total)),
            node('td', order.status === 'completed' ? 'Đã giao' : labelFor(order.status)),
            node('td', labelFor(order.paymentStatus)), reviewCell];
        for (const [index, [key, label]] of orderColumns.entries()) {
            const cell = cells[index];
            cell.dataset.orderColumn = key;
            cell.setAttribute('role', 'cell');
            cell.setAttribute('headers', 'order-column-' + key);
            cell.prepend(node('span', label, { class: 'account-order-label', 'aria-hidden': 'true' }));
            row.append(cell);
        }
        entry.append(row, details);
        table.append(entry);
    }
    history.replaceChildren(table);
}

async function reload() {
    const version = ++loadVersion;
    historyOwner = null;
    const current = await api('/account').catch(error=>{ if (error.status !== 401) throw error; return null; });
    if (version !== loadVersion) return;
    updateAccountShortcut(current);
    find('[data-account-admin]').hidden = current?.role !== 'admin' && !current?.staffRole;
    find('[data-account-title]').hidden = !current;
    guestPanel.hidden = Boolean(current);
    document.body.classList.toggle('lenly-page', Boolean(current));
    document.body.classList.toggle('page-account', Boolean(current));
    document.body.classList.toggle('auth-page', !current);
    dashboard.hidden = !current;
    if (!current) {
        find('[data-recently-viewed]').hidden = true;
        history.replaceChildren();
        addressPanel.replaceChildren();
        profile.replaceChildren();
        find('[data-account-password]').replaceChildren();
        renderAuthCard(guestPanel, { returnTo, onLogin: reload });
        return;
    }
    guestPanel.replaceChildren();
    if (readViewedProductIds().length) {
        loadCatalog().then(catalog => {
            if (version === loadVersion) renderRecentlyViewed(catalog);
        }).catch(() => {});
    }
    const greeting = find('[data-account-greeting]');
    greeting.innerHTML = pet(current.avatar);
    greeting.append('Xin chào, ' + current.name);
    const edit = createForm(async form => {
        const { name, avatar } = getFields(form);
        await api('/account/profile',{ name, avatar:Number(avatar) });
        try { localStorage.setItem('lenly-profile-updated',String(Date.now())); } catch {}
        notice('Đã lưu hồ sơ.');
        await reload();
    });
    const picker = node('fieldset', null, { class:'animal-picker' });
    picker.append(node('legend','Ảnh đại diện'));
    pets.forEach((title,index)=>{
        const option = node('label',null,{title});
        const radio = node('input',null,{type:'radio',name:'avatar',value:index,'aria-label':title});
        radio.checked = index === (current.avatar ?? 0);
        const icon = node('span',null,{'aria-hidden':'true'});
        icon.innerHTML = pet(index);
        option.append(radio,icon);
        picker.append(option);
    });
    edit.append(picker);
    field(edit,'Họ tên','name',{ value:current.name,required:'',maxlength:100 });
    field(edit, 'Email đăng ký', 'emailDisplay', { value: current.email, type: 'email', readonly: '' });
    if (current.phone) field(edit, 'Số điện thoại', 'phoneDisplay', { value: current.phone, type: 'tel', disabled: '' });
    edit.append(action('Lưu thay đổi',null,true));
    profile.replaceChildren(edit);
    renderPasswordForm();
    showAccountPanel();

    const [addresses,areas,orders] = await Promise.all([
        api('/account/addresses'),api('/shipping-areas?method=sandbox&level=province'),api('/account/orders'),
    ]);
    if (version !== loadVersion) return;
    function addressEditor(address) {
        const form = createForm(async element => {
            const fields = getFields(element);
            await api('/account/addresses', {
                ...fields, id: address?.id, makePrimary: fields.makePrimary === 'on',
            });
            await reload();
        });
        field(form,'Họ và tên','recipient',{ value:address?.recipient ?? current.name,required:'',maxlength:100 });
        field(form,'Số điện thoại','phone',{ type:'tel',value:address?.phone ?? current.phone,required:'',maxlength:24 });
        const area = areas.find(item => item.id === address?.area_id) ??
            areas.find(item => item.province === address?.province);
        field(form,'Tỉnh/Thành phố','areaId',{ choices:provinceChoices(areas),required:'',value:area?.id });
        field(form,'Địa chỉ','address',{ required:'',minlength:5,maxlength:250,
            value:address ? streetAddress(address) : '', placeholder:'Số nhà, tên đường, phường/xã' });
        if (addresses.length && !address?.is_default) {
            field(form,'Đặt làm địa chỉ mặc định','makePrimary',{type:'checkbox'}).parentElement.className='address-check';
        }
        form.append(action(address ? 'Lưu thay đổi' : 'Thêm địa chỉ',null,true));
        const editor = node('details', null, {class:'account-order'});
        editor.append(node('summary',address ? 'Chỉnh sửa' : 'Thêm địa chỉ'),form);
        return editor;
    }
    addressPanel.replaceChildren();
    find('[data-address-tab]').textContent = 'Sổ địa chỉ (' + addresses.length + ')';
    for (const address of addresses) {
        const box = node('div',null,{class:'book-card'});
        box.append(node('strong',address.recipient + ' · ' + address.phone));
        if (address.is_default) box.append(node('span','Mặc định',{class:'address-badge'}));
        box.append(node('p',streetAddress(address) + ', ' + provinceLabel(address.province)));
        const buttons = node('div',null,{class:'book-buttons'});
        if (!address.is_default) buttons.append(action('Đặt làm mặc định',async()=>{
            await api('/account/addresses',{id:address.id,defaultOnly:true});
            await reload();
        }));
        buttons.append(action('Xóa địa chỉ',async()=>{
            if (!confirm('Xóa địa chỉ này khỏi sổ? Các đơn đã đặt vẫn giữ địa chỉ cũ.')) return;
            await api('/account/addresses/remove',{id:address.id});
            await reload();
        }));
        box.append(buttons,addressEditor(address));
        addressPanel.append(box);
    }
    addressPanel.append(addressEditor());
    historyOwner = current.id;
    renderOrderHistory(orders);
    showAccountPanel();
}

reload().catch(error=>notice(error.message,true));
window.addEventListener('hashchange', showAccountPanel);
find('[data-account-signout]').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
        await api('/account/logout', {});
        switchShopper(null);
        window.history.replaceState(null, '', location.pathname + location.search);
        await reload();
        notice('Đã đăng xuất.');
    } catch (error) {
        notice(error.message, true);
    } finally {
        button.disabled = false;
    }
});
