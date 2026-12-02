const { getPagination, buildMeta } = require('../../src/utils/pagination');

describe('getPagination', () => {
  it('uses defaults when nothing is passed', () => {
    expect(getPagination({})).toEqual({ page: 1, limit: 10, skip: 0 });
  });

  it('calculates skip from page and limit', () => {
    expect(getPagination({ page: 3, limit: 5 })).toEqual({ page: 3, limit: 5, skip: 10 });
  });

  it('caps the limit at 50 and fixes bad values', () => {
    expect(getPagination({ page: -2, limit: 500 })).toEqual({ page: 1, limit: 50, skip: 0 });
  });
});

describe('buildMeta', () => {
  it('works out total pages', () => {
    expect(buildMeta({ page: 2, limit: 10, total: 25 })).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
  });
});
