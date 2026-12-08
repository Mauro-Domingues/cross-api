import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Pluralize } from '#tools/pluralize';

const plural = word => new Pluralize(word).plural();
const singular = word => new Pluralize(word).singular();

describe('Pluralize', () => {
  it('pluralizes regular words', () => {
    assert.equal(plural('user'), 'users');
    assert.equal(plural('box'), 'boxes');
    assert.equal(plural('city'), 'cities');
    assert.equal(plural('thief'), 'thieves');
    assert.equal(plural('bus'), 'buses');
  });

  it('pluralizes the f/fe family, which needs two capture groups', () => {
    assert.equal(plural('knife'), 'knives');
    assert.equal(plural('life'), 'lives');
    assert.equal(plural('wife'), 'wives');
    assert.equal(plural('leaf'), 'leaves');
    assert.equal(plural('shelf'), 'shelves');
    assert.equal(plural('half'), 'halves');
    assert.equal(plural('wolf'), 'wolves');
    assert.equal(plural('hoof'), 'hooves');
    assert.equal(plural('scarf'), 'scarves');
  });

  it('singularizes words matched by a group-less rule', () => {
    assert.equal(singular('deer'), 'deer');
    assert.equal(singular('sheep'), 'sheep');
  });

  it('singularizes regular words', () => {
    assert.equal(singular('users'), 'user');
    assert.equal(singular('boxes'), 'box');
    assert.equal(singular('cities'), 'city');
    assert.equal(singular('buses'), 'bus');
  });

  it('keeps irregular pairs in both directions', () => {
    assert.equal(plural('person'), 'people');
    assert.equal(singular('people'), 'person');
    assert.equal(plural('child'), 'children');
    assert.equal(singular('children'), 'child');
    assert.equal(plural('goose'), 'geese');
    assert.equal(singular('geese'), 'goose');
  });

  it('leaves uncountable words untouched', () => {
    assert.equal(plural('information'), 'information');
    assert.equal(singular('information'), 'information');
    assert.equal(plural('equipment'), 'equipment');
    assert.equal(plural('series'), 'series');
  });

  it('reports whether a word is singular or plural', () => {
    const user = new Pluralize('user');
    const users = new Pluralize('users');

    assert.equal(user.isSingular(), true);
    assert.equal(user.isPlural(), false);
    assert.equal(users.isPlural(), true);
    assert.equal(users.isSingular(), false);
  });

  it('reports an irregular word without replacing it', () => {
    const ox = new Pluralize('ox');
    const oxen = new Pluralize('oxen');

    assert.equal(oxen.isPlural(), true);
    assert.equal(ox.isPlural(), false);
    assert.equal(ox.isSingular(), true);
    assert.equal(oxen.isSingular(), false);
  });

  it('keeps an irregular word already in the asked form', () => {
    assert.equal(plural('oxen'), 'oxen');
    assert.equal(singular('ox'), 'ox');
  });

  it('keeps words that end outside printable ascii untouched', () => {
    assert.equal(plural('café'), 'café');
    assert.equal(singular('café'), 'café');
    assert.equal(plural('日本'), '日本');
    assert.equal(plural('emoji😀'), 'emoji😀');
    assert.equal(plural('usuário'), 'usuários');
    assert.equal(plural('endereço'), 'endereços');
  });

  it('preserves the casing of the input', () => {
    assert.equal(plural('User'), 'Users');
    assert.equal(plural('USER'), 'USERS');
    assert.equal(singular('Users'), 'User');
  });

  it('preserves the casing of an irregular word', () => {
    assert.equal(plural('Ox'), 'Oxen');
    assert.equal(singular('Oxen'), 'Ox');
    assert.equal(plural('OX'), 'OXEN');
    assert.equal(plural('oX'), 'oxen');
    assert.equal(plural('Oxen'), 'Oxen');
  });

  it('rejects an empty word', () => {
    assert.throws(() => plural(undefined));
    assert.throws(() => singular(undefined));
    assert.throws(() => new Pluralize(undefined).isPlural());
    assert.throws(() => new Pluralize(undefined).isSingular());
  });
});
