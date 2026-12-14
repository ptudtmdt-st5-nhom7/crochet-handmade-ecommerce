import { withCartLock, shopperId } from '../utils/shopper.js';
import { getCart, removePurchasedLines } from '../services/cart.js';
import { formatPrice } from '../utils/product-utils.js';
import { getPurchaseVariant, getPurchaseItem, purchasePricing, purchaseProductImage, usePurchaseCatalog } from '../services/purchase-catalog.js';
import { saleAmount } from '../services/promotion-price.js';
import { isGiftPackaging } from '../services/gift-packaging.js';
import { provinceLabel, provinceChoices, streetAddress } from '../utils/delivery-address.js';
import { readBuyNowItems } from '../services/buy-now.js';
import { goToPayment } from '../api/order-api.js';
import { customerYarnQuantity, gramsPerYarnUnit, isMeasuredYarn, isYarn, maxYarnUnits,
    minMeasuredYarnGrams, minMeasuredYarnUnits, yarnRollGrams, yarnUnits } from '../utils/yarn.js';

const find = selector => document.querySelector(selector);
const message = find('[data-message]');
const statuses = {
    pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', expired: 'Đã hủy do quá hạn',
    awaiting_payment: 'Chờ thanh toán', preparing: 'Đang chuẩn bị hàng', shipping: 'Đang giao',
    delivery_failed: 'Giao hàng thất bại', completed: 'Hoàn thành', cancelled: 'Đã hủy',
};
const paymentLabels = {
    unpaid: 'Chưa thanh toán', processing: 'Đang xử lý', payment_failed: 'Thanh toán thất bại',
    paid: 'Đã thanh toán', refund_pending: 'Chờ hoàn tiền', refunding:'Đang hoàn tiền', refunded: 'Đã hoàn tiền', refund_failed: 'Hoàn tiền thất bại',
};

function node(tag, text) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    return element;
}

function show(text = '', error = false) {
    message.textContent = text;
    message.dataset.error = String(error);
}

async function api(path, body) {
    const response = await fetch(path, {
        cache: 'no-store',
        headers: body === undefined ? { Accept: 'application/json' } : {
            Accept: 'application/json', 'Content-Type': 'application/json',
        },
        ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
    });
    let payload;
    try { payload = await response.json(); } catch {
        throw new Error('Hãy mở trang này trên bản Lenly có máy chủ Express đang chạy.');
    }
    if (!response.ok) {
        const error = new Error(payload.error?.message ?? 'Không thể xử lý yêu cầu lúc này.');
        error.status = response.status;
        error.code = payload.error?.code;
        throw error;
    }
    return payload.data;
}

function totals(element, data, shippingHint) {
    const money = amount => Number.isFinite(amount) ? formatPrice(amount) : '—';
    element.replaceChildren();
    for (const [label, text] of [
        ['Tiền hàng', money(data.subtotal)],
        ...(data.productDiscount ? [['Khuyến mãi', '-' + formatPrice(data.productDiscount)]] : []),
        ...(data.voucherDiscount ? [['Voucher', '-' + formatPrice(data.voucherDiscount)]] : []),
        ['Phí vận chuyển', money(data.shippingFee)],
        ...(data.redeliveryFee ? [['Phí giao lại', formatPrice(data.redeliveryFee)]] : []),
        ['Tổng thanh toán', money(data.total)],
    ]) {
        element.append(node('dt', label), node('dd', text));
        if (shippingHint && label === 'Phí vận chuyển') {
            const note = node('dd');
            note.className = 'shipping-note';
            note.append(shippingHint);
            element.append(note);
        }
    }
    element.hidden = false;
}

function receiptImage(item) {
    const image = node('img');
    image.alt = '';
    image.className = 'receipt-thumb';
    const product = item?.variantId && getPurchaseVariant(item.variantId);
    const path = product && purchaseProductImage(product);
    const fallback = './assets/images/brand/logo.png';
    image.addEventListener('error', () => { image.src = fallback; }, {once:true});
    image.src = path ? './' + path : fallback;
    return image;
}

function receiptStatus(order, onlineLabel) {
    const group = node('div');
    group.className = 'receipt-status';
    const fields = [
        ['Trạng thái đơn', statuses[order.status], order.status === 'completed'],
        ['Phương thức', order.paymentMethod === 'sandbox' ? onlineLabel : 'COD', null],
        ['Thanh toán', paymentLabels[order.paymentStatus], order.paymentStatus === 'paid'],
    ];
    for (const [label, value, done] of fields) {
        const column = node('div');
        const text = node('strong', value || '—');
        if (done !== null) text.className = done ? 'is-paid' : 'is-pending';
        column.append(node('small', label), text);
        group.append(column);
    }
    return group;
}

function receiptLine(name, variant, quantity, unitPrice, item, yarn = null) {
    const row = node('li');
    row.className = 'receipt-line';
    const info = node('div');
    info.append(node('strong', name));
    if (variant) info.append(node('small', variant));
    if (!yarn) info.append(node('small', quantity + ' × ' + formatPrice(unitPrice)));
    if (item && document.body.dataset.orderPage === 'checkout') row.append(receiptImage(item));
    row.append(info, node('strong', formatPrice(quantity * unitPrice)));
    return row;
}

function receiptItems(order) {
    const list = node('ul');
    list.className = 'receipt-items';
    for (const item of order.singleItems ?? order.items) {
        const yarn = customerYarnQuantity(item);
        const detail = yarn ?? item.variantName;
        list.append(receiptLine(item.productName, detail, item.quantity, item.unitPrice, item, yarn));
    }
    for (const gift of order.giftSets ?? []) {
        const row = receiptLine(gift.name, 'Bộ quà', gift.setQuantity, gift.unitPrice, gift.items[0]);
        const parts = node('ul');
        for (const item of gift.items) {
            const detail = customerYarnQuantity(item) ??
                item.variantName + ' × ' + item.quantity + ' · ' + formatPrice(item.unitPrice) + '/món';
            const part = node('li', item.productName + ' · ' + detail + ' (mỗi bộ)');
            if (document.body.dataset.orderPage === 'checkout') part.prepend(receiptImage(item));
            parts.append(part);
        }
        row.append(parts);
        if (!gift.hasPackaging) row.append(node('small', 'Gói cơ bản miễn phí cho từng bộ.'));
        list.append(row);
    }
    return list;
}



function fillOrder(element, order, onlineLabel = 'Thanh toán trực tuyến') {
    const list = receiptItems(order);
    const prices = node('dl');
    prices.className = 'order-totals';
    totals(prices, order);
    element.replaceChildren(
        node('p', `Mã đơn ${order.code}`),
        receiptStatus(order, onlineLabel),
        list,
        prices,
    );
    if (order.phoneSuffix) element.append(node('p', `Điện thoại •••${order.phoneSuffix}`));
    for (const refund of order.refunds ?? []) {
        element.append(node('p',[paymentLabels[refund.status],formatPrice(refund.amount),refund.method].join(' · ')));
    }
}

function paymentButton(element, order, contact, back, label = 'Tiếp tục thanh toán') {
    if (order.status !== 'awaiting_payment') return;
    const button = node('button', label);
    button.type = 'button';
    button.className = 'button button-primary';
    button.addEventListener('click', async () => {
        button.disabled = true;
        try {
            await goToPayment({ kind: 'ready', code: order.code, contact },back);
        } catch (error) {
            show(error.message, true);
            button.disabled = false;
        }
    });
    element.append(button);
}

async function checkout() {
    const form = find('[data-checkout]');
    const quoteArea = find('[data-quote]');
    const quoteStatus = find('[data-quote-status]');
    const retryQuote = find('[data-quote-retry]');
    const button = find('[data-checkout-action]');
    function redirectToLogin() {
        form.hidden = true;
        const query = new URLSearchParams({ returnTo: 'checkout.html' + location.search });
        location.replace('./account.html?' + query);
    }
    const account = await api('./api/order-flow/account').catch(error => {
        if (error.status !== 401) throw error;
        redirectToLogin();
        return null;
    });
    if (!account) return;
    if (String(account.id) !== shopperId()) {
        show('Phiên đăng nhập đã thay đổi. Vui lòng tải lại trang.', true);
        return;
    }
    if (account.role !== 'customer') {
        location.replace('./admin.html');
        return;
    }
    window.addEventListener('pageshow', event => {
        if (event.persisted) location.reload();
    });
    const params = new URLSearchParams(location.search);
    const legacyProduct = params.get('product');
    const direct = params.has('item') || Boolean(legacyProduct);
    const cart = direct ? [] : getCart().lines;
    if (!direct && !cart.length) {
        show('Giỏ đang trống. Chọn sản phẩm để tiếp tục.');
        return;
    }
    const [catalog, areas, payment, { default: wardsByProvince }] = await Promise.all([
        api('./api/products'), api('./api/order-flow/shipping-areas?method=sandbox&level=province'),
        api('./api/order-flow/payments/config').catch(() => null),
        import('../data/wards.js'),
    ]);
    usePurchaseCatalog(catalog);
    const cartLines = params.has('item') ? readBuyNowItems(params)
        : legacyProduct ? [{ productId: legacyProduct, quantity: 1 }] : cart;
    if (!cartLines) {
        show('Lựa chọn mua ngay không còn hợp lệ. Hãy chọn lại sản phẩm.', true);
        return;
    }
    const usingDemo = payment?.provider === 'demo' && payment.enabled;
    const usingVnpay = payment?.provider === 'vnpay' && payment.enabled;
    const onlineOption = find('[data-online-payment]');
    onlineOption.disabled = !usingDemo && !usingVnpay;
    onlineOption.textContent = usingDemo ? 'Thanh toán trải nghiệm' : 'VNPay Sandbox';
    onlineOption.hidden = onlineOption.disabled;
    const paymentNote = find('#payment-mode-note');
    paymentNote.hidden = false;
    if (usingDemo) paymentNote.textContent = 'Giao dịch thử, không trừ tiền. Bạn có thể chọn kết quả ở bước tiếp theo.';
    else if (usingVnpay) paymentNote.textContent = 'VNPay Sandbox dùng thẻ thử nghiệm. Không nhập thông tin thẻ thật.';
    else paymentNote.textContent = payment
        ? 'Hiện cửa hàng chỉ hỗ trợ thanh toán khi giao hàng.'
        : 'Chưa tải được phương thức trực tuyến. Bạn có thể tải lại trang hoặc chọn thanh toán khi giao hàng.';
    if (!areas.length) {
        show('Shop chưa cấu hình khu vực giao COD.', true);
        return;
    }
    const areaSelect = form.elements.areaId;
    const areasById = new Map(areas.map(area => [area.id, area]));
    for (const [id, label] of provinceChoices(areas)) {
        areaSelect.add(new Option(label, id));
    }
    const shippingHint = find('[data-shipping-hint]');
    const saved = form.elements.savedAddress;
    const savedAddresses = new Map();
    const canShip = area => Boolean(area) && (form.elements.paymentMethod.value === 'sandbox' || area.codEnabled);
    const wardSelect = form.elements.ward;
    let wardArea = '';
    // Đổi tỉnh thì nạp lại danh sách phường/xã; mã khu vực có dạng province-01.
    const syncWards = () => {
        if (wardArea === areaSelect.value) return;
        wardArea = areaSelect.value;
        const names = [...(wardsByProvince[wardArea.replace('province-', '')] ?? [])]
            .sort((first, second) => first.localeCompare(second, 'vi', { numeric: true }));
        wardSelect.replaceChildren(new Option(wardArea ? 'Chọn phường/xã' : 'Chọn tỉnh/thành phố trước', ''),
            ...names.map(name => new Option(name, name)));
        wardSelect.disabled = !names.length;
    };
    // Địa chỉ đã lưu chỉ có một dòng chữ: chọn sẵn phường/xã nếu tên nằm trong đó.
    const matchWard = () => {
        const text = form.elements.address.value.toLocaleLowerCase('vi');
        wardSelect.value = [...wardSelect.options].map(option => option.value)
            .filter(name => name && text.includes(name.toLocaleLowerCase('vi')))
            .sort((first, second) => second.length - first.length)[0] ?? '';
    };
    const updateShippingHint = () => {
        syncWards();
        const area = areasById.get(areaSelect.value);
        shippingHint.hidden = !area;
        shippingHint.replaceChildren();
        if (area) {
            shippingHint.append(
                node('span', 'Giao tiêu chuẩn: ' + formatPrice(area.baseFee)),
                node('span', 'Miễn phí từ ' + formatPrice(300000) + ' sau giảm giá'),
            );
        }
    };
    const updateAreas = () => {
        for (const option of areaSelect.options) {
            option.disabled = Boolean(option.value) && !canShip(areasById.get(option.value));
        }
        for (const option of saved.options) {
            option.disabled = Boolean(option.value) && !canShip(savedAddresses.get(option.value)?.area);
        }
        if (areaSelect.selectedOptions[0]?.disabled) areaSelect.value = '';
        if (saved.selectedOptions[0]?.disabled) {
            saved.value = '';
            useSavedAddress();
            showSelection();
        }
        updateShippingHint();
    };
    const addressFields = ['recipient', 'phone', 'areaId', 'address'];
    function useSavedAddress() {
        const entry = savedAddresses.get(saved.value);
        if (entry) {
            form.elements.recipient.value = entry.address.recipient;
            form.elements.phone.value = entry.address.phone;
            form.elements.address.value = streetAddress(entry.address);
            areaSelect.value = entry.area.id;
        } else {
            for (const key of addressFields) form.elements[key].value = '';
        }
        updateShippingHint();
        matchWard();
    }
    form.elements.email.value = account.email;
    form.elements.email.readOnly = true;
    form.elements.recipient.value = account.name;
    form.elements.phone.value = account.phone ?? '';
    const addresses = await api('./api/order-flow/account/addresses').catch(error => {
        if (error.status !== 401) throw error;
        redirectToLogin();
        return null;
    });
    if (!addresses) return;
    find('[data-saved-address]').hidden = addresses.length === 0;
    for (const address of addresses) {
        const area = areasById.get(address.area_id) ?? areas.find(item => item.province === address.province);
        const id = String(address.id);
        const label = [address.is_default && "Mặc định", address.recipient, address.address, provinceLabel(address.province)].filter(Boolean).join(' · ');
        savedAddresses.set(id, { address, area });
        const option = new Option(area ? label : label + ' · Chưa hỗ trợ', id);
        saved.append(option);
    }
    const card = find('[data-address-card]');
    const picker = find('[data-saved-address]');
    const details = find('[data-address-fields]');
    const save = find('[data-save-address]');
    const primary = find('[data-primary-address]');
    function showSelection() {
        const entry = savedAddresses.get(saved.value);
        card.hidden = !entry;
        details.hidden = Boolean(entry);
        picker.hidden = Boolean(entry) || !savedAddresses.size;
        save.checked = primary.checked = false;
        primary.parentElement.hidden = true;
        if (!entry) return;
        const {address} = entry;
        find('[data-address-name]').textContent = address.recipient + ' · ' + address.phone;
        find('[data-address-default]').hidden = !address.is_default;
        find('[data-address-line]').textContent = streetAddress(address) + ', ' + provinceLabel(address.province);
    }
    find('[data-change-address]').onclick = () => {
        picker.hidden = !picker.hidden;
        if (!picker.hidden) saved.focus();
    };
    save.onchange = () => {
        primary.parentElement.hidden = !save.checked || !savedAddresses.size;
        if (!save.checked) primary.checked = false;
    };
    const addressInput = form.elements.address;
    const suggestions = find('[data-address-suggestions]');
    const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d').trim();
    const recent = await api('./api/order-flow/account/addresses?recent=1').catch(() => []);
    const candidates = [];
    const seen = new Set();
    for (const address of [...addresses, ...recent]) {
        const area = areasById.get(address.area_id) ?? areas.find(item => item.province === address.province);
        if (!area) continue;
        const street = streetAddress(address);
        const label = street + ', ' + provinceLabel(area.province);
        const key = normalize(label + address.recipient + address.phone);
        if (seen.has(key)) continue;
        seen.add(key);
        candidates.push({address, area, street, label});
    }
    function suggestAddress() {
        const search = normalize(addressInput.value);
        suggestions.replaceChildren();
        for (const {address, area, street, label} of candidates) {
            if (!canShip(area) || !normalize(label + ' ' + address.recipient).includes(search)) continue;
            const option = node('button');
            option.type = 'button';
            option.textContent = label;
            option.title = address.recipient + ' · ' + label;
            option.addEventListener('mousedown', event => event.preventDefault());
            option.onclick = () => {
                form.elements.recipient.value = address.recipient;
                form.elements.phone.value = address.phone;
                areaSelect.value = area.id;
                addressInput.value = street;
                updateShippingHint();
                matchWard();
                save.checked = primary.checked = false;
                primary.parentElement.hidden = true;
                suggestions.hidden = true;
                scheduleQuote();
            };
            suggestions.append(option);
            if (suggestions.childElementCount === 5) break;
        }
        suggestions.hidden = !suggestions.childElementCount;
    }
    addressInput.addEventListener('focus',suggestAddress);
    addressInput.addEventListener('click',suggestAddress);
    addressInput.addEventListener('input',suggestAddress);
    form.addEventListener('focusout',event => {
        if (event.relatedTarget !== addressInput && !suggestions.contains(event.relatedTarget)) suggestions.hidden = true;
    });
    form.addEventListener('keydown',event => {
        if (suggestions.hidden || !event.target.closest('.address-anchor')) return;
        if (event.key === 'Escape') {
            addressInput.focus();
            suggestions.hidden = true;
        } else if (['ArrowDown','ArrowUp'].includes(event.key)) {
            event.preventDefault();
            const next = event.key === 'ArrowDown'
                ? (event.target === addressInput ? suggestions.firstElementChild : event.target.nextElementSibling)
                : (event.target === addressInput ? suggestions.lastElementChild : event.target.previousElementSibling);
            (next || addressInput).focus();
        }
    });
    const firstSaved = [...savedAddresses].find(([, entry]) => entry.address.is_default && canShip(entry.area));
    if (firstSaved) {
        saved.value = firstSaved[0];
        useSavedAddress();
    }
    showSelection();
    saved.addEventListener('change', () => {
        useSavedAddress();
        if (!saved.value) {
            form.elements.recipient.value = account.name;
            form.elements.phone.value = account.phone ?? '';
        }
        showSelection();
        scheduleQuote();
    });
    updateAreas();
    areaSelect.addEventListener('change', updateShippingHint);
    const products = new Map(catalog.map(product => [product.id, product]));
    const thumb = product => {
        const image = node('img');
        image.src = './' + purchaseProductImage(product);
        image.alt = '';
        return image;
    };
    // Bỏ chữ "Mặc định" khi hiển thị; dữ liệu biến thể giữ nguyên.
    const describeVariant = name => String(name ?? '').split(' · ').filter(part => part !== 'Mặc định').join(' · ');
    const controls = [];
    const gifts = [];
    const giftItems = [];
    let giftPriceKnown = true;
    for (const line of cartLines) {
        if (line.type === 'gift') {
            const block = node('div');
            block.className = 'order-line';
            block.append(node('h3', `${line.name} × ${line.setQuantity} bộ`));
            const parts = node('ul');
            const items = line.items.map(item => {
                const product = getPurchaseItem(item);
                if (product) giftItems.push({
                    productId: product.id, variantId: product.variantId, quantity: item.quantity * line.setQuantity,
                });
                else giftPriceKnown = false;
                const variantId = item.variantId ?? product?.variantId ?? item.productId + '-DEFAULT';
                const name = product ? [product.name, describeVariant(product.saleUnit), product.color].filter(Boolean).join(' · ') : variantId;
                const part = node('li');
                if (product) part.append(thumb(product));
                part.append(node('span', `${isGiftPackaging(product) ? 'Gói quà · ' : ''}${name} × ${item.quantity}/bộ`));
                parts.append(part);
                return { variantId, quantity: item.quantity };
            });
            block.append(parts);
            if (!line.items.some(item => isGiftPackaging(getPurchaseItem(item)))) {
                block.append(node('p', 'Gói cơ bản miễn phí cho từng bộ.'));
            }
            block.append(node('p', 'Bạn có thể chỉnh số bộ trong giỏ hàng.'));
            find('[data-lines]').append(block);
            gifts.push({ giftSetId: line.giftSetId, setQuantity: line.setQuantity, items });
            continue;
        }
        const product = products.get(line.productId);
        const roll = isYarn(product) && (Boolean(legacyProduct) || Boolean(yarnRollGrams(line.variantId)));
        const gramsInput = !roll && isMeasuredYarn(getPurchaseItem(line));
        const variants = (product?.variants ?? []).filter(variant => !isYarn(product)
            || (roll ? yarnRollGrams(variant.id) : variant.name === 'Phần 5 g'));
        if (direct && !variants.some(variant => variant.stockQuantity > 0)) {
            show(`Sản phẩm ${line.productId} đang hết hàng hoặc ngừng bán. Vui lòng quay lại kiểm tra giỏ.`, true);
            return;
        }
        const block = node('div');
        block.className = 'order-line';
        const label = node('label', 'Biến thể');
        const select = node('select');
        select.required = true;
        const preferredId = line.variantId ?? (variants.find(variant => variant.id === line.productId + '-DEFAULT' && variant.stockQuantity)
            ?? variants.find(variant => variant.stockQuantity > 0) ?? variants[0])?.id ?? line.productId + '-DEFAULT';
        for (const variant of variants) {
            const price = saleAmount(variant.price * (gramsInput ? minMeasuredYarnUnits : 1), product.promotionPercent);
            const unitPrice = gramsInput ? `${formatPrice(price)}/${minMeasuredYarnGrams} g`
                : formatPrice(price) + (roll ? '/cuộn' : '');
            const shortName = item => [describeVariant(item.name), item.color].filter(Boolean).join(' · ');
            const label = shortName(variant);
            const needsSize = !label || variants.filter(other => shortName(other) === label).length > 1;
            const description = [label, needsSize ? variant.size : '', unitPrice].filter(Boolean).join(' · ');
            const option = node('option', variant.stockQuantity ? description : `${description} · Hết hàng`);
            option.value = variant.id;
            option.disabled = variant.id !== preferredId && !variant.stockQuantity;
            select.append(option);
        }
        if (!variants.some(variant => variant.id === preferredId)) {
            const unavailable = node('option', `${preferredId} không còn bán`);
            unavailable.value = preferredId;
            select.prepend(unavailable);
        }
        select.value = preferredId;
        label.append(select);
        const quantityLabel = node('label', roll ? 'Số cuộn' : gramsInput ? 'Khối lượng (g)' : 'Số lượng');
        const quantity = node('input');
        quantity.type = 'number';
        quantity.min = gramsInput ? String(minMeasuredYarnGrams) : '1';
        quantity.max = String(gramsInput ? maxYarnUnits * gramsPerYarnUnit : 99);
        quantity.step = gramsInput ? String(gramsPerYarnUnit) : '1';
        quantity.required = true;
        quantity.value = gramsInput ? line.quantity * gramsPerYarnUnit : line.quantity;
        quantityLabel.append(quantity);
        block.classList.add('order-line--single');
        if (product) block.append(thumb(product));
        block.append(node('h3', product?.name ?? line.productId), label, quantityLabel);
        if (gramsInput) block.append(node('p', `Mua tối thiểu ${minMeasuredYarnGrams} g mỗi màu.`));
        find('[data-lines]').append(block);
        controls.push({ select, quantity, gramsInput, diyId:line.diyId, variants, productId: line.productId });
    }
    form.hidden = false;
    let formVersion = 0;
    let timer;
    let currentQuote;
    let inFlight;
    let attempt;
    let submitting = false;

    function selection() {
        const items = controls.map(({ select, quantity, gramsInput, diyId }) => ({
            ...(diyId?{diyId}:{}),
            variantId: select.value,
            quantity: gramsInput ? yarnUnits(Number(quantity.value)) : Number(quantity.value),
        }));
        return { items, ...(gifts.length ? { gifts } : {}) };
    }

    function quoteInput() {
        return {
            checkoutAccountId: account.id,
            areaId: areaSelect.value,
            voucherCode: form.elements.voucherCode.value,
            paymentMethod: form.elements.paymentMethod.value,
            ...selection(),
        };
    }

    function reportQuote(version, input) {
        if (currentQuote?.version === version) return Promise.resolve(currentQuote.data);
        if (inFlight?.version === version) return inFlight.promise;
        clearTimeout(timer);
        const promise = api('./api/order-flow/cod/quote', input).then(data => {
            if (version !== formVersion) return null;
            currentQuote = { version, data };
            totals(quoteArea, data, shippingHint);
            quoteStatus.textContent = '';
            button.disabled = submitting;
            return data;
        }).catch(error => {
            if (version === formVersion) {
                if (error.status === 401) {
                    redirectToLogin();
                    return null;
                }
                quoteStatus.textContent = error.message;
                quoteStatus.dataset.error = 'true';
                retryQuote.hidden = false;
            }
            return null;
        }).finally(() => {
            if (inFlight?.version === version) inFlight = undefined;
        });
        inFlight = { version, promise };
        return promise;
    }

    function scheduleQuote() {
        const version = ++formVersion;
        clearTimeout(timer);
        currentQuote = undefined;
        const input = quoteInput();
        const validItems = controls.every(({ select, quantity, variants }) =>
            quantity.validity.valid && variants.some(variant => variant.id === select.value));
        const estimate = validItems && giftPriceKnown ? purchasePricing([
            ...giftItems,
            ...input.items.map((item, index) => ({ ...item, productId: controls[index].productId })),
        ]) : {};
        totals(quoteArea, estimate, shippingHint);
        quoteStatus.dataset.error = 'false';
        const ready = Boolean(input.areaId) && validItems && giftPriceKnown;
        button.disabled = true;
        retryQuote.hidden = true;
        quoteStatus.textContent = !validItems || !giftPriceKnown ? 'Hãy kiểm tra các món trong giỏ hàng.'
            : !input.areaId ? 'Chọn tỉnh/thành phố để tính phí giao.' : 'Đang cập nhật tổng tiền…';
        button.textContent = input.paymentMethod === 'cod'
            ? 'Thanh toán khi giao hàng (COD)'
            : usingVnpay ? 'Đặt đơn qua VNPay Sandbox' : 'Đặt đơn thử';
        if (ready) timer = setTimeout(() => reportQuote(version, input), 220);
    }

    form.addEventListener('input', event => {
        const target = event.target;
        if (target === form.elements.paymentMethod) updateAreas();
        if (target === areaSelect || target === form.elements.voucherCode || target === form.elements.paymentMethod
            || target.closest('[data-lines]')) scheduleQuote();
    });
    retryQuote.addEventListener('click', scheduleQuote);
    scheduleQuote();
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submitting || button.disabled) return;
        submitting = true;
        button.disabled = true;
        show('');
        const { ward, ...fields } = Object.fromEntries(new FormData(form));
        // Máy chủ chỉ có một trường địa chỉ, nên ghép phường/xã vào cuối.
        if (ward && !fields.address.split(',').some(part => part.trim().toLocaleLowerCase('vi') === ward.toLocaleLowerCase('vi'))) {
            fields.address = `${fields.address.trim()}, ${ward}`;
        }
        const input = quoteInput();
        const version = formVersion;
        try {
            form.inert = true;
            const quote = await reportQuote(version, input);
            if (!quote || version !== formVersion) return;
            if (!direct && JSON.stringify(getCart().lines) !== JSON.stringify(cart)) {
                show('Giỏ hàng đã thay đổi ở tab khác. Vui lòng tải lại trước khi đặt.', true);
                return;
            }
            const body = { ...fields, ...input, quoteVersion: quote.quoteVersion };
            if (!saved.value && save.checked) {
                body.saveAddress = true;
                body.makePrimary = primary.checked;
            }
            const key = JSON.stringify(body);
            if (attempt?.key !== key) attempt = { key, requestKey: crypto.randomUUID() };
            const order = await api('./api/order-flow/cod/orders', {
                ...body, requestKey: attempt.requestKey,
            });
            const updatedCart = direct ? null : await withCartLock(() => removePurchasedLines(cart, input.items));
            form.hidden = true;
            find('[data-order-result]').hidden = false;
            fillOrder(find('[data-result-content]'), order, onlineOption.textContent);
            const orderUrl = './account.html#don-' + encodeURIComponent(order.code);
            paymentButton(find('[data-result-content]'), order, fields.email, orderUrl,
                usingVnpay ? 'Mở VNPay Sandbox' : 'Mở thanh toán thử nghiệm');
            find('[data-account-order-link]').href = orderUrl;
            window.scrollTo({ top: 0 });
            show(updatedCart?.ok === false
                ? 'Đơn đã được tạo. Giỏ trên máy chưa lưu được thay đổi.'
                : 'Bạn có thể xem trạng thái đơn trong Tài khoản.');
        } catch (error) {
            if (error.status === 401) {
                redirectToLogin();
                return;
            }
            if (error.status === 409 || error.code === 'VOUCHER_INVALID') scheduleQuote();
            show(error.message, true);
        } finally {
            form.inert = false;
            submitting = false;
            button.disabled = !currentQuote;
        }
    });
}

function tracking() {
    const form = find('[data-lookup]');
    const result = find('[data-order-result]');
    const button = form.querySelector('button');
    form.elements.code.value = new URLSearchParams(location.search).get('code') ?? '';
    form.addEventListener('submit', async event => {
        event.preventDefault();
        button.disabled = true;
        result.hidden = true;
        show('');
        try {
            const fields = Object.fromEntries(new FormData(form));
            const order = await api('./api/order-flow/cod/lookup', fields);
            fillOrder(find('[data-result-content]'), order);
            paymentButton(find('[data-result-content]'), order, fields.contact, './track-order.html?code=' + encodeURIComponent(order.code));
            if (['awaiting_payment','pending'].includes(order.status)) {
                const cancel = node('form');
                cancel.className = 'order-fields';
                const label = node('label','Lý do hủy đơn');
                const reason = node('input');
                reason.required = true;
                reason.maxLength = 500;
                const cancelButton = node('button','Gửi yêu cầu hủy');
                cancelButton.className = 'button button-primary';
                label.append(reason);
                cancel.append(label,cancelButton);
                cancel.addEventListener('submit', async event => {
                    event.preventDefault();
                    cancelButton.disabled = true;
                    try {
                        await api('./api/order-flow/cod/cancel',{ ...fields,reason:reason.value });
                        form.requestSubmit();
                    } catch (error) {
                        show(error.message,true);
                    } finally {
                        cancelButton.disabled = false;
                    }
                });
                find('[data-result-content]').append(cancel);
            }
            result.hidden = false;
        } catch (error) {
            show(error.message, true);
        } finally {
            button.disabled = false;
        }
    });
    button.disabled = false;
}

const pages = { checkout, tracking };
Promise.resolve(pages[document.body.dataset.orderPage]?.()).catch(error => show(error.message, true));
