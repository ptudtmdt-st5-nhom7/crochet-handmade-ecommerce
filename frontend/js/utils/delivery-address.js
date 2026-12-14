const cities = new Set(['hà nội','hải phòng','huế','đà nẵng','cần thơ','hồ chí minh','đồng nai']);

export function provinceLabel(value) {
    const name = (value ?? '').trim();
    if (!name || /^(tỉnh|thành phố|tp\.?)\s/i.test(name)) return name;
    return (cities.has(name.toLocaleLowerCase('vi')) ? 'TP. ' : 'Tỉnh ') + name;
}

// Lịch sử đơn trả về một chuỗi có tỉnh/thành phố ở cuối.
export function orderAddress(text) {
    if (!text) return '—';
    const index = text.lastIndexOf(',');
    if (index < 0) return text;
    return text.slice(0, index + 1) + ' ' + provinceLabel(text.slice(index + 1));
}

export function provinceChoices(areas) {
    const provinces = [...areas].sort((a, b) => a.province.localeCompare(b.province, 'vi'));
    return [['', 'Chọn tỉnh/thành phố'], ...provinces.map(area => [area.id, provinceLabel(area.province)])];
}

export function streetAddress(address) {
    const street = address.address;
    const normalized = street.toLocaleLowerCase('vi');
    const legacyParts = [address.ward, address.district]
        .filter(part => part && !normalized.includes(part.toLocaleLowerCase('vi')));
    return [street, ...legacyParts].join(', ');
}
