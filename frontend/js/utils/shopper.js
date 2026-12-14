// Khóa lưu trữ chỉ phân vùng dữ liệu giao diện. API luôn xác thực bằng cookie.
const online = typeof window !== 'undefined' && /^https?:$/.test(location.protocol)
    && !location.hostname.endsWith('.github.io');
const signal = 'lenly.session.changed';
async function identify() {
    if (!online) return '';
    try {
        const response = await fetch('/api/shopper', { cache:'no-store', signal:AbortSignal.timeout(5000) });
        if (response.status === 404) return '';
        if (!response.ok) throw Error();
        const { id } = await response.json();
        return String(id ?? '');
    } catch { return null; }
}
let owner = await identify();
export const shopperId = () => owner;
export const scopedKey = (key, id = owner) => id ? key + '.user.' + id : key;
// Giữ nguyên thao tác đọc–sửa–ghi khi hai cửa sổ thao tác cùng lúc.
export function withCartLock(change) {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request('lenly.cart.write', change) : change();
}
export function switchShopper(id) {
    owner = String(id ?? '');
    if (!online) return;
    try { localStorage.setItem(signal, crypto.randomUUID()); } catch {}
    window.dispatchEvent(new Event('lenly-shopper'));
}
if (online) {
    window.addEventListener('storage', e => {
        if (e.key === signal) location.reload();
    });
    window.addEventListener('pageshow', e => {
        if (e.persisted) location.reload();
    });
    window.addEventListener('focus', async () => {
        const before = owner;
        const current = await identify();
        if (current !== null && owner === before && current !== owner) location.reload();
    });
}
