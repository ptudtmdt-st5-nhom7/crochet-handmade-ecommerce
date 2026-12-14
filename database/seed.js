const { cli } = require('./migrate');
const mode = process.argv[2];
if (!['required','demo'].includes(mode)) throw Error('Chọn required hoặc demo.');
cli(mode);
