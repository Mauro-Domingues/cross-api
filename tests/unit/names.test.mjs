import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GetNames } from '#tools/names';

const names = word => new GetNames(word).execute();

describe('GetNames', () => {
  it('derives every name variant from a singular word', () => {
    assert.deepEqual(names('user'), {
      lowerModuleName: 'user',
      upperModuleName: 'User',
      pluralLowerModuleName: 'users',
      pluralUpperModuleName: 'Users',
      dbModuleName: 'users',
      routeModuleName: 'users',
    });
  });

  it('derives the same variants from a plural word', () => {
    assert.deepEqual(names('users'), names('user'));
  });

  it('splits camelCase into snake_case for the table and kebab for the route', () => {
    assert.deepEqual(names('productCategories'), {
      lowerModuleName: 'productCategory',
      upperModuleName: 'ProductCategory',
      pluralLowerModuleName: 'productCategories',
      pluralUpperModuleName: 'ProductCategories',
      dbModuleName: 'product_categories',
      routeModuleName: 'product-categories',
    });
  });

  it('keeps the first letter lowered on the camel variants', () => {
    const result = names('OrderItem');

    assert.equal(result.lowerModuleName, 'orderItem');
    assert.equal(result.upperModuleName, 'OrderItem');
    assert.equal(result.dbModuleName, 'order_items');
    assert.equal(result.routeModuleName, 'order-items');
  });

  it('returns undefined when no name is given', () => {
    assert.equal(names(undefined), undefined);
  });
});
