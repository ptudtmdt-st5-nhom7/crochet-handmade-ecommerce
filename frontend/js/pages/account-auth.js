import { withCartLock } from '../utils/shopper.js';
import { notice, action, api, createForm, field, getFields, node, safeAccountRedirect } from '../api/order-api.js';

import { enterAccount } from '../utils/storage.js';

const storeUrl = new URL('../../', import.meta.url);

// Chrome chuyển tên miền quốc tế sang ASCII ở ô email lúc đăng ký.
function loginIdentifier(value) {
    const input = value.trim();
    const match = /^([^@\s]+)@([\p{L}\p{M}\p{N}.-]+)$/u.exec(input);
    if (!match || !/[^\x00-\x7f]/.test(match[2])) return input;
    try {
        return match[1] + '@' + new URL('https://' + match[2]).hostname;
    } catch {
        return input;
    }
}

function passwordField(form, label, name, register) {
    const input = field(form, label, name, {
        type: 'password', required: '', maxlength: 128,
        ...(register ? { minlength: 10, autocomplete: 'new-password' } : { autocomplete: 'current-password' }),
    });
    const fieldLabel = input.parentElement;
    const group = node('div', null, { class: 'auth-password' });
    const toggle = node('button', 'Hiện', { type: 'button', 'aria-label': 'Hiện ' + label.toLocaleLowerCase('vi') });
    toggle.addEventListener('click', () => {
        const reveal = input.type === 'password';
        input.type = reveal ? 'text' : 'password';
        toggle.textContent = reveal ? 'Ẩn' : 'Hiện';
        toggle.setAttribute('aria-label', toggle.textContent + ' ' + label.toLocaleLowerCase('vi'));
    });
    fieldLabel.before(group);
    group.append(fieldLabel, toggle);
}

function renderRecovery(container, back, initialEmail) {
    const heading = node('h1', 'Quên mật khẩu', { id: 'auth-title' });
    const hint = node('p','Nhập email đã đăng ký để nhận mã OTP.');
    const cancel = action('Quay lại đăng nhập', back);
    cancel.className = 'detail-review-link';
    const request = createForm(async instance => {
        const email = getFields(instance).email.trim();
        feedback.hidden=true;
        input.removeAttribute('aria-invalid');
        try {
            await api('/account/forgot-password', { email });
        } catch (error) {
            if (!instance.isConnected) return;
            feedback.textContent=error.message;
            feedback.hidden=false;
            if (error.status===400) {
                input.setAttribute('aria-invalid','true');
                input.focus();
            }
            return;
        }
        if (!instance.isConnected) return;
        heading.textContent = 'Đặt lại mật khẩu';
        hint.textContent = 'Đã gửi mã OTP 6 chữ số đến ' + email + '. Mã có hiệu lực 5 phút. Hãy kiểm tra cả thư rác.';
        const reset = createForm(async form => {
            const { code, newPassword, repeatPassword } = getFields(form);
            if (newPassword !== repeatPassword) throw new Error('Hai lần nhập mật khẩu mới chưa khớp.');
            await api('/account/reset-password', { email, code, newPassword });
            back();
            notice('Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.');
        });
        const otp = field(reset,'Mã OTP','code',{ inputmode:'numeric',maxlength:6,pattern:'[0-9]{6}',autocomplete:'one-time-code',required:'' });
        passwordField(reset,'Mật khẩu mới (10–128 ký tự)','newPassword',true);
        passwordField(reset,'Nhập lại mật khẩu mới','repeatPassword',true);
        reset.append(action('Đặt lại mật khẩu',null,true));
        const resend = action('Gửi lại mã',async () => {
            await api('/account/forgot-password',{email});
            notice('Đã gửi lại mã OTP.');
            startTimer();
        });
        resend.className = 'detail-review-link';
        function startTimer() {
            const end = Date.now() + 60000;
            const tick = () => {
                if (!resend.isConnected) return;
                const seconds = Math.ceil((end - Date.now()) / 1000);
                resend.disabled = seconds > 0;
                resend.textContent = seconds > 0 ? 'Gửi lại mã sau ' + seconds + ' giây' : 'Gửi lại mã';
                if (seconds > 0) setTimeout(tick,1000);
            };
            setTimeout(tick,0);
        }
        container.replaceChildren(heading,hint,reset,resend,cancel);
        startTimer();
        otp.focus();
    });
    const input = field(request,'Email đăng ký','email',{type:'email',value:initialEmail,autocomplete:'email',required:'',maxlength:254});
    const feedback=node('small',null,{role:'alert',id:'recovery-error'});
    feedback.style.color='#ae1948';
    feedback.hidden=true;
    input.setAttribute('aria-describedby','recovery-error');
    input.oninput=()=>{feedback.hidden=true;input.removeAttribute('aria-invalid')};
    request.append(feedback,action('Gửi mã OTP',null,true));
    container.replaceChildren(heading,hint,request,cancel);
    input.focus();
}

export function renderAuthCard(container, { register = false, returnTo, onLogin } = {}) {
    const loginPage = new URL('account.html', storeUrl);
    const signupPage = new URL('pages/register.html', storeUrl);
    const target = safeAccountRedirect(returnTo);
    if (target) {
        loginPage.searchParams.set('returnTo', returnTo);
        signupPage.searchParams.set('returnTo', returnTo);
    }
    const heading = node('h1', register ? 'Đăng ký' : 'Đăng nhập', { id: 'auth-title' });
    const avatar = node('div', null, { class: 'auth-symbol', 'aria-hidden': 'true' });
    avatar.append(node('span', null, { class: 'account-shortcut-icon' }));
    const form = createForm(async instance => {
        const data = getFields(instance);
        if (register && data.password !== data.confirmPassword) throw new Error('Hai lần nhập mật khẩu chưa khớp.');
        const account = await api(register ? '/account/register' : '/account/login', register
            ? { name: data.name, email: data.email, phone: data.phone, password: data.password }
            : { identifier: loginIdentifier(data.identifier), password: data.password, remember: instance.elements.remember.checked });
        await withCartLock(() => enterAccount(account));
        if (account.role === 'admin') {
            location.assign(new URL('admin.html', storeUrl).href);
        } else if (target) {
            location.assign(new URL(target, storeUrl).href);
        } else if (register) {
            location.assign(loginPage.href);
        } else {
            await onLogin();
        }
    });
    if (register) {
        field(form, 'Họ và tên', 'name', { required: '', maxlength: 100, autocomplete: 'name' });
        field(form, 'Email', 'email', { type: 'email', required: '', maxlength: 254, autocomplete: 'email' });
        field(form, 'Số điện thoại (không bắt buộc)', 'phone', { type: 'tel', maxlength: 24, autocomplete: 'tel' });
    } else {
        field(form, 'Tên đăng nhập, số điện thoại hoặc email', 'identifier', {
            required: '', maxlength: 254, autocomplete: 'username',
        });
    }
    passwordField(form, 'Mật khẩu', 'password', register);
    if (register) {
        passwordField(form, 'Nhập lại mật khẩu', 'confirmPassword', true);
    } else {
        const extras = node('div', null, { class: 'auth-extras' });
        field(extras, 'Ghi nhớ đăng nhập', 'remember', { type: 'checkbox' });
        const help = action('Quên mật khẩu?', () => {
            const value = form.elements.identifier.value.trim();
            renderRecovery(container, () => renderAuthCard(container, { returnTo, onLogin }), value.includes('@') ? value : '');
        });
        help.className = 'detail-review-link';
        extras.append(help);
        form.append(extras);
    }
    form.append(action(register ? 'Tạo tài khoản' : 'Đăng nhập', null, true));

    const switchPage = node('p', register ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? ');
    switchPage.append(node('a', register ? 'Đăng nhập' : 'Đăng ký', {
        href: (register ? loginPage : signupPage).href, class: 'detail-review-link',
    }));
    container.replaceChildren(avatar, heading);
    if (target?.startsWith('./checkout.html')) {
        container.append(node('p', register ? 'Tạo tài khoản để tiếp tục thanh toán.' : 'Đăng nhập để tiếp tục thanh toán.'));
    }
    container.append(form, switchPage);
    container.hidden = false;
}

const signup = document.querySelector('[data-account-signup]');
if (signup) renderAuthCard(signup, { register: true, returnTo: new URLSearchParams(location.search).get('returnTo') });
