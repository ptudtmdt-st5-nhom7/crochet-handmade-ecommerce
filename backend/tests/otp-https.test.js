const test = require('node:test');
const assert = require('node:assert/strict');
const {brevoTransport} = require('../src/services/otp-https');
const env = {LENLY_BREVO_API_KEY:'dummy', LENLY_OTP_FROM:'shop@example.invalid'};
const mail = {to:{address:'customer@example.invalid'}, subject:'Lenly', text:'Test message'};

test('Gửi OTP HTTPS đến đúng người nhận, không chuyển hướng', async () => {
  const sender = brevoTransport(env, async (url, options) => {
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(options.redirect, 'error');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['api-key'], 'dummy');
    assert.deepEqual(JSON.parse(options.body), {
      sender:{email:env.LENLY_OTP_FROM,name:'Lenly Crochet'},
      to:[{email:mail.to.address}],subject:mail.subject,textContent:mail.text
    });
    return {status:201};
  });
  await sender.sendMail(mail);
});

test('Chặn cấu hình thiếu và không đưa nội dung lỗi nhà cung cấp vào log', async () => {
  assert.equal(brevoTransport({LENLY_BREVO_API_KEY:'dummy'}),null);
  const sender = brevoTransport(env,async()=>({status:401}));
  await assert.rejects(sender.sendMail(mail), {message:'Brevo HTTP 401'});
});
