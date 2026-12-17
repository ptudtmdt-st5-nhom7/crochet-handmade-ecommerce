const { OrderError } = require('../validators/order');

function decodeImageAttachment(image, maxMiB) {
  const { mime, data } = image ?? {};
  const max = maxMiB * 1024 * 1024;
  if (typeof data !== 'string' || data.length > 4 * Math.ceil(max / 3)
      || !['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
    throw new OrderError(400, 'INVALID_ATTACHMENT', `Chỉ nhận JPG, PNG hoặc WebP, tối đa ${maxMiB} MB mỗi ảnh.`);
  }
  const content = Buffer.from(data, 'base64');
  const header = content.subarray(0, 12);
  const valid = mime === 'image/jpeg' ? header.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
    : mime === 'image/png' ? header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP';
  if (!valid || content.length > max || content.toString('base64') !== data) {
    throw new OrderError(400, 'INVALID_ATTACHMENT', 'Nội dung ảnh không hợp lệ.');
  }
  return { mime, content };
}

module.exports = { decodeImageAttachment };
