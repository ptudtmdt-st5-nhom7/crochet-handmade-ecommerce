function brevoTransport(env, request = globalThis.fetch) {
  const key = env.LENLY_BREVO_API_KEY?.trim();
  const email = env.LENLY_OTP_FROM?.trim();
  if (!key || !email) return null;
  return {
    async sendMail({to, subject, text}) {
      const response = await request('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: {'api-key': key, 'content-type': 'application/json', accept: 'application/json'},
        body: JSON.stringify({
          sender: {name: 'Lenly Crochet', email},
          to: [{email: to.address}], subject, textContent: text
        })
      });
      if (response.status !== 201) throw Error('Brevo HTTP ' + response.status);
    }
  };
}
module.exports = {brevoTransport};
