import { api, node, formatTime, labelFor } from '../api/order-api.js';

function loadStyles() {
  if (document.querySelector('[data-support-styles]')) return;
  document.head.append(node('link', null, {
    rel: 'stylesheet', href: new URL('../../css/components/support-chat.css', import.meta.url).href,
    'data-support-styles': '',
  }));
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ mime: file.type, data: reader.result.split(',')[1] });
    reader.onerror = () => reject(new Error('Không đọc được ảnh đã chọn.'));
    reader.readAsDataURL(file);
  });
}

function button(text, run) {
  const control = node('button', text, { type: 'button' });
  control.addEventListener('click', run);
  return control;
}

export function supportView({ staff = false, productId = '', orderCode = '', threadId = '', compact = false } = {}) {
  loadStyles();
  const base = staff ? '/admin/support' : '/support';
  const root = node('div', null, { class: 'support-view', 'data-side': staff ? 'staff' : 'customer' });
  const sidebar = node('div', null, { class: 'support-sidebar' });
  const threadPicker = node('select', null, { 'aria-label': 'Cuộc trò chuyện' });
  const status = node('p', '', { role: 'status', class: 'support-status' });
  const context = node('p', '', { class: 'support-context' });
  const messages = node('ol', null, {
    class: 'support-messages', role: 'log', 'aria-label': 'Lịch sử tin nhắn', 'aria-relevant': 'additions',
  });
  const empty = node('p', staff ? 'Chọn một cuộc trò chuyện để xem tin nhắn.' : 'Gửi tin nhắn để bắt đầu trò chuyện với nhân viên Lenly.', { class: 'support-empty' });
  const transcript = node('div', null, { class: 'support-transcript' });
  transcript.append(empty, messages);
  const orderPicker = node('select', null, { 'aria-label': 'Đơn hàng liên quan' });
  const older = button('Xem tin nhắn cũ hơn', () => run(loadOlder));
  const form = node('form', null, { class: 'support-compose' });
  const input = node('textarea', null, {
    maxlength: '2000', rows: '2', 'aria-label': 'Nội dung tin nhắn', placeholder: 'Nhập tin nhắn…',
  });
  const send = node('button', 'Gửi', { type: 'submit' });
  const imagePicker = node('input', null, { type: 'file', accept: 'image/jpeg,image/png,image/webp',
    'aria-label': 'Chọn ảnh JPG, PNG hoặc WebP, tối đa 2 MB' });
  const fileName = node('span', '', { class: 'support-image-name' });
  const removeImage = button('Bỏ ảnh', () => resetImage());
  removeImage.hidden = true;
  const update = node('div');
  const inbox = node('ul', null, { class: 'support-inbox-list', 'aria-label': 'Danh sách hội thoại' });
  const inboxEmpty = node('p', 'Chưa có cuộc trò chuyện.', { class: 'support-inbox-empty' });
  const info = node('div', null, { class: 'support-info-data' });
  let inboxKey;
  let lastRead;
  let active = staff ? null : crypto.randomUUID();
  let draft = !staff;
  let cursor;
  let latestId;
  let pending;
  let loading = false;
  let sending = false;
  let contextKey;
  let initialOrder = orderCode;
  let initialSelection = true;
  let requestedThread = threadId;
  const endpoint = () => base + '/' + active;

  const orderOptions = node('details', null, { class: 'support-options', hidden: '' });
  orderOptions.append(node('summary', 'Gắn đơn hàng'), orderPicker);
  threadPicker.hidden = true;
  sidebar.append(threadPicker, orderOptions);
  form.append(input, send);
  if (!staff) {
    const attachment = node('div', null, { class: 'support-attach' });
    const choose = node('label', 'Thêm ảnh', { class: 'support-image-picker' });
    choose.append(imagePicker);
    attachment.append(choose, fileName, removeImage);
    form.append(attachment);
  }
  if (staff) {
    const mailbox = node('section', null, { class: 'support-mailbox', 'aria-label': 'Hộp thư' });
    mailbox.append(node('h2', 'Hộp thư'), inboxEmpty, inbox);
    const chat = node('section', null, { class: 'support-conversation', 'aria-label': 'Cuộc trò chuyện' });
    chat.append(context, status, older, transcript, form);
    const detail = node(compact ? 'details' : 'section', null, {
      class: 'support-info', 'aria-label': 'Thông tin khách và đơn',
    });
    info.append(node('p', 'Chọn cuộc chat để xem thông tin khách và đơn hàng.'));
    detail.append(node(compact ? 'summary' : 'h2', 'Thông tin khách và đơn'), info, update);
    root.append(mailbox, chat, detail);
  } else {
    root.append(sidebar, context, status, older, transcript, form);
  }
  form.hidden = true;
  older.hidden = true;

  function run(task) {
    return Promise.resolve().then(task).catch(error => {
      status.textContent = error.message;
      if (!staff && error.status === 401) {
        form.hidden = true;
        status.append(' ', node('a', 'Đăng nhập', { href: '/account.html' }));
      }
    });
  }

  function resetImage() {
    imagePicker.value = '';
    fileName.textContent = '';
    removeImage.hidden = true;
  }

  imagePicker.onchange = () => {
    const file = imagePicker.files[0];
    if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024)) {
      resetImage();
      status.textContent = 'Chỉ nhận JPG, PNG hoặc WebP, tối đa 2 MB mỗi ảnh.';
      return;
    }
    fileName.textContent = file?.name ?? '';
    removeImage.hidden = !file;
    status.textContent = '';
  };

  function messageItem(message) {
    const role = { customer: staff ? 'Khách hàng' : 'Bạn', staff: 'Lenly Studio', system: 'Hệ thống' }[message.role];
    const item = node('li', null, { 'data-role': message.role });
    item.append(node('small', role + ' · ' + formatTime(message.createdAt)));
    if (message.body) item.append(node('div', message.body));
    if (message.hasImage) {
      const url = '/api/order-flow' + endpoint() + '/images/' + encodeURIComponent(message.id);
      const attachment = node('a', null, { href: url, target: '_blank', rel: 'noopener', 'aria-label': 'Mở ảnh đính kèm' });
      attachment.append(node('img', null, { src: url, alt: 'Ảnh đính kèm từ khách', class: 'support-image' }));
      item.append(attachment);
    }
    return item;
  }

  function orderUpdate(thread) {
    update.replaceChildren();
    if (!staff || !thread.orderCode) return;
    if (!thread.orderEditable) {
      update.append(node('p', 'Đơn hiện tại không cho sửa người nhận.', { class: 'support-context' }));
      return;
    }
    const details = node('details', null, { class: 'support-update' });
    const editor = node('form');
    const fields = [
      ['recipient', 'Người nhận', 'text', '100'], ['phone', 'Số điện thoại', 'tel', '20'],
      ['address', 'Địa chỉ chi tiết (giữ nguyên khu vực giao)', 'text', '250'],
    ];
    for (const [key, label, type, maxlength] of fields) {
      const wrapper = node('label', label);
      const field = node('input', null, { name: key, type, maxlength, required: '' });
      field.value = thread[key] ?? '';
      wrapper.append(field);
      editor.append(wrapper);
    }
    const confirmation = node('label', null, { class: 'support-confirm' });
    confirmation.append(node('input', null, { type: 'checkbox', required: '' }), ' Xác nhận cập nhật đơn ' + thread.orderCode);
    const submit = node('button', 'Lưu thông tin người nhận', { type: 'submit' });
    editor.append(confirmation, submit);
    editor.addEventListener('submit', event => {
      event.preventDefault();
      submit.disabled = true;
      const target = endpoint();
      run(async () => {
        await api(target + '/recipient', { ...Object.fromEntries(new FormData(editor)), confirmed: true });
        status.textContent = 'Đã cập nhật đơn và lưu vào lịch sử chat.';
        details.open = false;
        if (endpoint() === target) await refreshThread();
      }).finally(() => { submit.disabled = false; });
    });
    details.append(node('summary', 'Cập nhật người nhận'), editor);
    update.append(details);
  }

  function renderInbox(threads) {
    const signature = JSON.stringify(threads);
    if (signature === inboxKey) return;
    inboxKey = signature;
    const focusedId = inbox.contains(document.activeElement) ? document.activeElement.dataset.threadId : null;
    inboxEmpty.hidden = threads.length > 0;
    inbox.replaceChildren(...threads.map(thread => {
      const entry = node('li');
      const control = button('', () => { if (!sending && active !== thread.id) selectThread(thread.id); });
      control.className = 'support-inbox-item';
      control.dataset.threadId = thread.id;
      control.setAttribute('aria-current', String(thread.id === active));
      const heading = node('span', null, { class: 'support-inbox-heading' });
      heading.append(node('strong', thread.customerName), node('span', 'Chưa đọc', {
        class: 'support-unread', ...(thread.unread ? {} : { hidden: '' }),
      }));
      const prefix = thread.previewRole === 'staff' ? 'Lenly: ' : '';
      const subject = [thread.productName, thread.orderCode].filter(Boolean).join(' · ');
      control.append(heading);
      if (subject) control.append(node('small', subject));
      control.append(node('span', prefix + (thread.preview ?? ''), { class: 'support-inbox-preview' }),
        node('small', formatTime(thread.updatedAt)));
      entry.append(control);
      return entry;
    }));
    if (focusedId) inbox.querySelector('[data-thread-id="' + focusedId + '"]')?.focus({ preventScroll: true });
  }

  function renderInfo(thread) {
    const data = node('dl');
    function field(label, value) {
      if (value) data.append(node('dt', label), node('dd', value));
    }
    field('Khách hàng', thread.customerName);
    field('Email', thread.customerEmail);
    field('Sản phẩm đang hỏi', [thread.productName, thread.productId].filter(Boolean).join(' · '));
    field('Đơn hàng', thread.orderCode);
    if (thread.orderCode) {
      field('Trạng thái', labelFor(thread.orderStatus));
      field('Người nhận', thread.recipient);
      field('Điện thoại', thread.phone);
      field('Địa chỉ', [thread.address, thread.deliveryArea].filter(Boolean).join(', '));
    }
    info.replaceChildren(data);
    if (!thread.orderCode) info.append(node('p', 'Cuộc chat chưa gắn đơn hàng.'));
    if (thread.orderItems?.length) {
      const items = node('ul', null, { class: 'support-order-items' });
      for (const item of thread.orderItems) {
        items.append(node('li', [item.name, item.variant, '×' + item.quantity].filter(Boolean).join(' · ')));
      }
      info.append(node('h3', 'Sản phẩm trong đơn'), items);
    }
  }

  async function refreshThread() {
    if (!active || draft) return;
    const target = endpoint();
    const thread = await api(target);
    if (endpoint() !== target || draft || !active) return;
    context.textContent = [staff ? thread.customerName : '', thread.productName, thread.orderCode].filter(Boolean).join(' · ');
    if (staff) {
      const { messages: _messages, before: _before, ...details } = thread;
      const key = JSON.stringify(details);
      if (key !== contextKey && !update.querySelector('details[open]')) {
        contextKey = key;
        renderInfo(thread);
        orderUpdate(thread);
      }
    }
    if (staff) empty.textContent = 'Chưa có tin nhắn trong cuộc trò chuyện này.';
    empty.hidden = thread.messages.length > 0;
    const last = thread.messages.at(-1)?.id;
    if (latestId === undefined || last !== latestId) {
      const follow = latestId === undefined || messages.scrollHeight - messages.scrollTop - messages.clientHeight < 44;
      if (latestId === undefined) {
        messages.replaceChildren(...thread.messages.map(messageItem));
        cursor = thread.before;
      } else {
        const index = thread.messages.findIndex(message => message.id === latestId);
        if (index < 0) {
          messages.replaceChildren(...thread.messages.map(messageItem));
          cursor = thread.before;
        } else {
          messages.append(...thread.messages.slice(index + 1).map(messageItem));
        }
      }
      latestId = last ?? null;
      older.hidden = !cursor;
      if (follow) messages.scrollTop = messages.scrollHeight;
    }
    if (staff && last && last !== lastRead && root.isConnected && !document.hidden) {
      await api(target + '/read', { messageId: last });
      if (target === endpoint()) {
        lastRead = last;
        inbox.querySelector('[aria-current="true"] .support-unread')?.setAttribute('hidden', '');
      }
    }
  }

  async function loadOlder() {
    const target = endpoint();
    const before = cursor;
    if (!before) return;
    older.disabled = true;
    try {
      const page = await api(target + '?before=' + encodeURIComponent(before));
      if (target !== endpoint() || before !== cursor) return;
      const height = messages.scrollHeight;
      messages.prepend(...page.messages.map(messageItem));
      messages.scrollTop += messages.scrollHeight - height;
      cursor = page.before;
      older.hidden = !cursor;
    } finally { older.disabled = false; }
  }

  async function refreshList() {
    const data = await api(base);
    if (staff) {
      renderInbox(data);
      if (requestedThread && data.some(thread => thread.id === requestedThread)) {
        const id = requestedThread;
        requestedThread = '';
        selectThread(id);
      }
      return;
    }
    const threads = data.threads;
    if (initialSelection) {
      initialSelection = false;
      const previous = threads.find(thread => {
        if (orderCode) return thread.orderCode === orderCode && (!productId || thread.productId === productId);
        return !productId || thread.productId === productId;
      });
      if (previous) selectThread(previous.id);
    }
    threadPicker.hidden = !threads.length;
    threadPicker.replaceChildren(new Option('Cuộc chat mới', ''),
      ...threads.map(thread => new Option(
        [thread.productName, thread.orderCode].filter(Boolean).join(' · ')
          || ('Chat · ' + formatTime(thread.updatedAt)), thread.id)));
    threadPicker.value = draft ? '' : active ?? '';
    if (!staff) {
      const selected = initialOrder || orderPicker.value;
      initialOrder = '';
      orderPicker.replaceChildren(new Option('Không gắn đơn hàng', ''),
        ...data.orders.map(order => new Option(order.code + ' · ' + formatTime(order.createdAt), order.code)));
      orderPicker.value = data.orders.some(order => order.code === selected) ? selected : '';
      orderOptions.hidden = !draft || !data.orders.length;
      if (draft) context.textContent = [productId ? 'Sản phẩm · ' + productId : '', orderPicker.value].filter(Boolean).join(' · ');
    }
    form.hidden = !active;
  }

  function selectThread(id) {
    draft = !staff && !id;
    active = id || (draft ? crypto.randomUUID() : null);
    if (staff) root.dataset.threadId = active || '';
    latestId = undefined;
    lastRead = undefined;
    cursor = null;
    pending = null;
    contextKey = null;
    context.textContent = draft && productId ? 'Sản phẩm liên quan · ' + productId : '';
    status.textContent = '';
    input.value = '';
    resetImage();
    messages.replaceChildren();
    update.replaceChildren();
    if (staff) {
      info.replaceChildren(node('p', 'Đang tải thông tin…'));
      for (const control of inbox.querySelectorAll('[data-thread-id]')) {
        control.setAttribute('aria-current', String(control.dataset.threadId === active));
      }
    }
    older.hidden = true;
    empty.hidden = false;
    orderOptions.hidden = !draft || orderPicker.options.length < 2;
    threadPicker.value = id;
    form.hidden = !active;
    if (staff) empty.textContent = 'Đang tải tin nhắn…';
    run(refreshThread);
  }

  threadPicker.onchange = () => selectThread(threadPicker.value);
  orderPicker.onchange = () => {
    context.textContent = [productId ? 'Sản phẩm · ' + productId : '', orderPicker.value].filter(Boolean).join(' · ');
  };
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !sending) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (sending) return;
    const body = input.value.trim();
    const file = imagePicker.files[0];
    if (!body && !file) return;
    const target = endpoint();
    if (pending?.body !== body || pending?.file !== file) {
      pending = { requestId: crypto.randomUUID(), body, file };
    }
    const requestId = pending.requestId;
    const context = draft ? { productId, orderCode: orderPicker.value } : {};
    sending = send.disabled = input.readOnly = true;
    threadPicker.disabled = orderPicker.disabled = imagePicker.disabled = removeImage.disabled = true;
    run(async () => {
      await api(target, { requestId, body, ...context, ...(file ? { image: await readImage(file) } : {}) });
      draft = false;
      pending = null;
      input.value = '';
      resetImage();
      status.textContent = '';
      await refreshList();
      await refreshThread();
    }).finally(() => {
      sending = send.disabled = input.readOnly = false;
      threadPicker.disabled = orderPicker.disabled = imagePicker.disabled = removeImage.disabled = false;
    });
  });

  async function refresh() {
    if (loading || sending) return;
    loading = true;
    try {
      await run(async () => {
        const recovering = status.querySelector('a');
        await refreshList();
        await refreshThread();
        if (recovering) status.textContent = '';
      });
    } finally { loading = false; }
  }

  if (draft && productId) context.textContent = 'Sản phẩm liên quan · ' + productId;
  refresh();
  const timer = setInterval(() => {
    if (!root.isConnected) return clearInterval(timer);
    if (!document.hidden) refresh();
  }, 3500);
  return root;
}

export function installStaffChatDock(container, openInbox) {
  loadStyles();
  const dialog = node('dialog', null, {
    id: 'studio-chat-dock', class: 'support-dialog staff-support-dock', 'aria-labelledby': 'studio-chat-title',
  });
  let view;
  let selected = '';
  const shortcut = button('Chat với khách', () => {
    if (dialog.open) {
      dialog.close();
      return;
    }
    view = supportView({ staff: true, compact: true, threadId: selected });
    dialog.append(view);
    dialog.show();
    shortcut.setAttribute('aria-expanded', 'true');
  });
  shortcut.className = 'support-shortcut';
  shortcut.hidden = true;
  shortcut.setAttribute('aria-controls', dialog.id);
  shortcut.setAttribute('aria-expanded', 'false');

  const header = node('div', null, { class: 'support-header' });
  const actions = node('div', null, { class: 'support-dock-actions' });
  actions.append(button('Mở hộp thư', () => {
    const id = view?.dataset.threadId;
    dialog.close();
    openInbox(id);
  }), button('Thu gọn', () => dialog.close()));
  header.append(node('h2', 'Chat với khách', { id: 'studio-chat-title' }), actions);
  dialog.append(header);
  dialog.addEventListener('close', () => {
    selected = view?.dataset.threadId || selected;
    view?.remove();
    view = undefined;
    shortcut.setAttribute('aria-expanded', 'false');
    if (!shortcut.hidden) shortcut.focus();
  });
  container.append(shortcut, dialog);
  return visible => {
    shortcut.hidden = !visible;
    if (!visible && dialog.open) dialog.close();
    if (!visible) selected = '';
  };
}

export function installSupportChat() {
  let dialog;
  let opener;
  function open(control, productId, orderCode) {
    if (dialog?.open && control === opener) {
      dialog.close();
      return;
    }
    opener = control;
    if (!dialog) {
      dialog = node('dialog', null, { class: 'support-dialog', 'aria-labelledby': 'support-title' });
      dialog.addEventListener('close', () => {
        dialog.replaceChildren();
        opener?.focus();
      });
      document.body.append(dialog);
    }
    const header = node('div', null, { class: 'support-header' });
    header.append(node('h2', 'Chat với Lenly', { id: 'support-title' }), button('Thu gọn', () => dialog.close()));
    dialog.replaceChildren(header, supportView({ productId, orderCode }));
    if (!dialog.open) dialog.show();
  }
  const productId = location.pathname.endsWith('/product-detail.html')
    ? new URLSearchParams(location.search).get('id') || '' : '';
  const shortcut = button('Chat với Lenly', () => open(shortcut, productId, ''));
  shortcut.className = 'support-shortcut';
  loadStyles();
  document.body.append(shortcut);

  const productPanel = document.querySelector('.detail-information');
  if (productPanel && productId) {
    const productChat = button('Chat với Lenly về sản phẩm này', () => open(productChat, productId, ''));
    productChat.className = 'support-product-button';
    productPanel.append(productChat);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-support-chat]');
    if (!link) return;
    event.preventDefault();
    open(link, link.dataset.productId || '', link.dataset.orderCode || '');
  });
}
