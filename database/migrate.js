const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');

function files(folder) {
  const directory = path.join(__dirname, folder);
  return fs.readdirSync(directory).filter(f => f.endsWith('.sql')).sort().map(name => {
    const sql = fs.readFileSync(path.join(directory, name), 'utf8').replace(/\r\n/g, '\n').trim();
    if (!sql || !/^\d{3}_[\w-]+\.sql$/.test(name) || /^(BEGIN|COMMIT|ROLLBACK);/im.test(sql)) {
      throw Error('Kiểm tra tên, nội dung và giao dịch của ' + name);
    }
    return { name: folder + '/' + name, sql, hash: createHash('sha256').update(sql).digest('hex') };
  });
}

const migrations = files('migrations');
const required = files('seeds/required');
const demo = files('seeds/demo');
const all = [...migrations, ...required, ...demo];

async function history(db) {
  const { rows: [state] } = await db.query("SELECT to_regclass('public.schema_migrations') AS registry");
  if (!state.registry) return new Map();
  const { rows } = await db.query('SELECT filename, checksum, adopted FROM public.schema_migrations');
  const saved = new Map(rows.map(row => [row.filename, row.checksum]));
  saved.adopted = new Set(rows.filter(row => row.adopted).map(row => row.filename));
  return saved;
}

async function status(db, print = false) {
  const saved = await history(db);
  for (const [name, hash] of saved) {
    if (all.find(file => file.name === name)?.hash !== hash) {
      throw Error('File đã áp dụng bị sửa hoặc thiếu: ' + name);
    }
  }
  if (print) for (const file of all) console.log(saved.adopted?.has(file.name) ? '[TIẾP NHẬN]' : saved.has(file.name) ? '[OK]' : '[CHỜ]', file.name);
  return saved;
}

// So khớp schema cũ với từng mốc DDL trong schema tạm, không suy đoán từ số bảng.
async function signature(db) {
  const { rows } = await db.query(`
    SELECT c.relname, a.attname, a.attnum, format_type(a.atttypid,a.atttypmod) AS type,
      a.attnotnull, a.attidentity, pg_get_expr(d.adbin,d.adrelid) AS default_value,
      (SELECT array_agg(pg_get_constraintdef(oid) ORDER BY pg_get_constraintdef(oid))
       FROM pg_constraint WHERE conrelid=c.oid) AS rules
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    JOIN pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
    LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
    WHERE n.nspname=current_schema() AND c.relkind='r' AND c.relname <> 'schema_migrations'
    ORDER BY c.relname,a.attnum`);
  return JSON.stringify(rows);
}

async function legacyPrefix(db) {
  const actual = await signature(db);
  if (actual === '[]') return 0;
  const schema = 'lenly_probe_' + randomUUID().replaceAll('-', '');
  await db.query('SAVEPOINT probe');
  await db.query('CREATE SCHEMA ' + schema);
  await db.query('SET LOCAL search_path TO ' + schema);
  let match = 0;
  for (const [i, file] of migrations.slice(0, 9).entries()) {
    await db.query(file.sql);
    if (actual === await signature(db)) match = i + 1;
  }
  await db.query('ROLLBACK TO SAVEPOINT probe');
  if (!match) throw Error('Cấu trúc cũ không khớp Lenly. Giữ nguyên và kiểm tra bản sao lưu.');
  return match;
}

async function record(db, file, adopted = false) {
  await db.query('INSERT INTO schema_migrations(filename,checksum,adopted) VALUES ($1,$2,$3)',
    [file.name, file.hash, adopted]);
}

async function apply(db, group, saved) {
  for (const file of group) {
    if (saved.has(file.name)) continue;
    console.log('[RUN]', file.name);
    await db.query(file.sql);
    await record(db, file);
    saved.set(file.name, file.hash);
  }
}

// Đối chiếu với schema cô lập, tránh chạy UPDATE mẫu lên kho cũ.
async function adoptCatalog(db, saved) {
  const schema = 'lenly_compare_' + randomUUID().replaceAll('-', '');
  await db.query('SAVEPOINT catalog_probe');
  await db.query('CREATE SCHEMA ' + schema);
  await db.query('SET LOCAL search_path TO ' + schema);
  for (const file of [...migrations,...required,...demo]) await db.query(file.sql);
  const missing = await db.query('SELECT id FROM products EXCEPT SELECT id FROM public.products');
  const variants = await db.query('SELECT id,product_id FROM product_variants EXCEPT SELECT id,product_id FROM public.product_variants');
  await db.query('ROLLBACK TO SAVEPOINT catalog_probe');
  if (missing.rowCount || variants.rowCount) throw Error('Thiếu mã mẫu hoặc biến thể. Không ghi nhận bộ mẫu.');
  for (const file of demo) {
    if (saved.has(file.name)) continue;
    if (file.name.endsWith('/002_shipping.sql')) await db.query(file.sql);
    await record(db,file,true);
    saved.set(file.name,file.hash);
  }
  console.log('Đã tiếp nhận danh mục hiện có. Giữ nguyên giá, ảnh, tồn và khuyến mãi riêng.');
}

async function run(pool, mode, flags = []) {
  const db = await pool.connect();
  try {
    if (mode === 'status') return await status(db, true);
    await db.query('BEGIN');
    await db.query('SET LOCAL search_path TO public');
    await db.query('SELECT pg_advisory_xact_lock(1720318)');
    const saved = await status(db);
    if (mode === 'migrate') {
      if (!saved.size) {
        const count = await legacyPrefix(db);
        if (count && !flags.includes('--adopt')) {
          throw Error('Database cũ chưa có lịch sử. Sao lưu rồi chạy npm run db:migrate -- --adopt');
        }
        await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
          filename text PRIMARY KEY, checksum text NOT NULL, adopted boolean NOT NULL,
          applied_at timestamptz NOT NULL DEFAULT now())`);
        for (const file of migrations.slice(0, count)) {
          await record(db, file, true);
          saved.set(file.name, file.hash);
        }
      }
      await apply(db, migrations, saved);
      const legacy = await db.query("SELECT id FROM gift_sets WHERE id IN ('GIFT-01','GIFT-02','GIFT-03')");
      if (legacy.rowCount && !flags.includes('--retire-gifts')) {
        console.warn('Giữ nguyên mẫu quà cũ. Xem database/README.md nếu cần gỡ.');
      }
      if (legacy.rowCount && flags.includes('--retire-gifts')) {
        await db.query("DELETE FROM gift_set_variants WHERE gift_set_id = ANY($1)", [legacy.rows.map(r => r.id)]);
        await db.query("DELETE FROM gift_sets WHERE id = ANY($1)", [legacy.rows.map(r => r.id)]);
      }
    }
    if (['required','demo'].includes(mode)) {
      if (!migrations.every(f => saved.has(f.name))) throw Error('Chạy npm run db:migrate trước.');
      if (mode === 'required') await apply(db, required, saved);
      if (!required.every(f => saved.has(f.name))) throw Error('Chạy npm run db:seed trước.');
      const isDemo = demo.some(f => saved.has(f.name));
      const populated = (await db.query('SELECT 1 FROM products LIMIT 1')).rowCount > 0;
      if (mode === 'demo') {
        if (flags.includes('--adopt-catalog') && !isDemo) await adoptCatalog(db,saved);
        if (populated && !isDemo && !flags.includes('--adopt-catalog') && !flags.includes('--include-existing')) {
          throw Error('Đã có sản phẩm. Xem hướng dẫn --include-existing trước khi thêm mẫu.');
        }
        await apply(db, demo, saved);
      }
    }
    await db.query('COMMIT');
    console.log('Đã lưu thay đổi. Số file có lịch sử:', saved.size);
  } catch (error) {
    if (mode !== 'status') await db.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    db.release();
  }
}

async function cli(mode) {
  try {
    require('../backend/src/config/local')();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }
  const pool = require('../backend/src/config/db');
  try {
    await run(pool, mode, process.argv.slice(2));
  } catch (error) {
    console.error(error.code || '', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
module.exports = { run, cli, status, migrations, required, demo };
if (require.main === module) cli(process.argv[2] === 'status' ? 'status' : 'migrate');
