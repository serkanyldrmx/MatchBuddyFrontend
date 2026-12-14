import { DISTRICTS, districtOptions, matchProvince } from './districts';
import { PROVINCES } from './provinces';

test('her il için ilçe listesi var ve toplam 973 ilçe', () => {
  expect(Object.keys(DISTRICTS).sort()).toEqual([...PROVINCES].sort());
  const total = Object.values(DISTRICTS).reduce((s, l) => s + l.length, 0);
  expect(total).toBe(973);
  // Büyükşehir örnekleri
  expect(DISTRICTS['İstanbul']).toHaveLength(39);
  expect(DISTRICTS.Ankara).toHaveLength(25);
  expect(DISTRICTS['İzmir']).toHaveLength(30);
  expect(DISTRICTS.Konya).toHaveLength(31);
  // Aynı ilde tekrar yok
  Object.entries(DISTRICTS).forEach(([p, l]) => expect(new Set(l).size).toBe(l.length));
});

test('il adı büyük/küçük harf ve Türkçe karakter farkıyla eşleşir', () => {
  expect(matchProvince('istanbul')).toBe('İstanbul');
  expect(matchProvince(' IZMIR ')).toBe(null); // "I" ≠ "İ" (Türkçe)
  expect(matchProvince('izmir')).toBe('İzmir');
  expect(districtOptions('Bayburt').map((o) => o.value)).toEqual(['Aydıntepe', 'Demirözü', 'Merkez']);
  expect(districtOptions('Yok')).toEqual([]);
});

test('Türkçe harf duyarsız arama', () => {
  const { trFilter } = require('./districts');
  expect(trFilter('izmi', { label: 'İzmir' })).toBe(true);
  expect(trFilter('canakkale', { label: 'Çanakkale' })).toBe(true);
  expect(trFilter('IĞDIR', { label: 'Iğdır' })).toBe(true);
  expect(trFilter('bor', { label: 'Bornova' })).toBe(true);
  expect(trFilter('ank', { label: 'İzmir' })).toBe(false);
});
