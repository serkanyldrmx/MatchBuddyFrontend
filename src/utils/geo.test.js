import { distanceKm, formatDistance } from './geo';

describe('distanceKm', () => {
  it('returns null without both points', () => {
    expect(distanceKm(null, [1, 2])).toBeNull();
  });

  it('is zero for the same point', () => {
    expect(distanceKm([38.42, 27.14], [38.42, 27.14])).toBeCloseTo(0, 5);
  });

  it('measures Ankara to Istanbul as roughly 350 km', () => {
    const km = distanceKm([39.9334, 32.8597], [41.0082, 28.9784]);
    expect(km).toBeGreaterThan(340);
    expect(km).toBeLessThan(360);
  });
});

describe('formatDistance', () => {
  it('shows metres under 1 km', () => {
    expect(formatDistance(0.853)).toBe('850 m');
    expect(formatDistance(0.001)).toBe('10 m');
  });

  it('shows one decimal with a Turkish comma under 10 km', () => {
    expect(formatDistance(2.437)).toBe('2,4 km');
  });

  it('rounds to whole km from 10 km', () => {
    expect(formatDistance(18.6)).toBe('19 km');
  });

  it('is empty for missing values', () => {
    expect(formatDistance(null)).toBe('');
  });
});
