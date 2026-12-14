import { cityKey, matchCity } from './cityFilter';

describe('cityKey', () => {
  it('Türkçe büyük/küçük harf ve boşluk farkını yok sayar', () => {
    expect(cityKey('İSTANBUL')).toBe(cityKey(' istanbul '));
    expect(cityKey('IĞDIR')).toBe(cityKey('Iğdır'));
    expect(cityKey('Kahraman  Maraş')).toBe(cityKey('kahraman maraş'));
  });

  it('farklı illeri ayırır, boş ili boş anahtara çevirir', () => {
    expect(cityKey('Ankara')).not.toBe(cityKey('Antalya'));
    expect(cityKey(null)).toBe('');
    expect(cityKey('   ')).toBe('');
  });
});

describe('matchCity', () => {
  it('önce saha ilini, yoksa tesis ilini kullanır', () => {
    expect(matchCity({ stadiumCity: 'İzmir', venue: { city: 'Ankara' } })).toBe('İzmir');
    expect(matchCity({ venue: { city: 'Ankara' } })).toBe('Ankara');
    expect(matchCity({})).toBeNull();
  });
});
