-- Địa chỉ minh họa cho ba mức phí. Shop duyệt vùng giao thật trước khi dùng công khai.
INSERT INTO cod_shipping_areas (id, province, district, ward, zone, fee)
VALUES
    ('demo-inner', 'TP. Hồ Chí Minh', 'Khu vực Quận 10 (mẫu)', 'Diên Hồng', 'inner', 20000),
    ('demo-outer', 'TP. Hồ Chí Minh', 'Khu vực Củ Chi (mẫu)', 'Củ Chi', 'outer', 30000),
    ('demo-other', 'Đà Nẵng', 'Khu vực Hải Châu (mẫu)', 'Hải Châu', 'other', 40000)
ON CONFLICT (id) DO NOTHING;
