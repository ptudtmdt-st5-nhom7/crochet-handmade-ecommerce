INSERT INTO categories (id, name) VALUES
    ('moc-khoa', 'Móc khóa len'),
    ('thu-len', 'Thú len'),
    ('hoa-len', 'Hoa len'),
    ('phu-kien', 'Phụ kiện móc len'),
    ('len-soi', 'Len sợi'),
    ('phu-lieu', 'Phụ liệu đan móc'),
    ('dung-cu', 'Dụng cụ đan móc'),
    ('goi-qua-hop', 'Hộp quà'),
    ('goi-qua-no', 'Nơ'),
    ('goi-qua-thiep', 'Thiệp')
ON CONFLICT (id) DO NOTHING;
