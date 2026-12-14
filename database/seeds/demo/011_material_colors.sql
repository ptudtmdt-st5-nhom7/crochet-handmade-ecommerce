UPDATE product_variants AS v SET color = c.color
FROM (VALUES
  ('VT-003-DEFAULT', 'Trắng'),
  ('VT-005-DEFAULT', 'Hồng đất'),
  ('VT-006-DEFAULT', 'Bạc'),
  ('VT-007-DEFAULT', 'Hồng, tím'),
  ('VT-016-DEFAULT', 'Bạc'),
  ('VT-017-DEFAULT', 'Xanh lá'),
  ('VT-018-DEFAULT', 'Be'),
  ('VT-019-DEFAULT', 'Hồng'),
  ('VT-020-DEFAULT', 'Đen'),
  ('VT-021-DEFAULT', 'Bạc'),
  ('GQ-001-DEFAULT', 'Nâu kraft'),
  ('GQ-002-DEFAULT', 'Kem'),
  ('GQ-003-DEFAULT', 'Hồng'),
  ('GQ-004-DEFAULT', 'Kem'),
  ('GQ-005-DEFAULT', 'Kem'),
  ('GQ-006-DEFAULT', 'Kem phối hồng')
) AS c(id, color)
WHERE v.id = c.id AND coalesce(trim(v.color), '') = '';
