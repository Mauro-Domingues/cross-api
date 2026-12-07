import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BuildPayload } from '#tools/buildPayload';
import { Concat } from '#tools/concat';
import { Console } from '#tools/console';
import { CustomError } from '#tools/customError';
import { Messages } from '#tools/messages';

describe('Concat', () => {
  it('joins every fragment in order', () => {
    assert.equal(Concat.getInstance().execute('a', 'b', 'c'), 'abc');
    assert.equal(Concat.getInstance().execute(), '');
  });

  it('is a singleton', () => {
    assert.equal(Concat.getInstance(), Concat.getInstance());
  });
});

describe('BuildPayload', () => {
  const build = assets => BuildPayload.getInstance().execute(assets);

  it('wraps a single asset with color and reset codes', () => {
    const payload = build({ message: 'hello', color: 'red' });

    assert.match(payload, /hello/);
    assert.match(payload, /\u001B\[/);
  });

  it('accepts an array message and a list of assets', () => {
    const payload = build([
      { message: ['a', 'b'], color: 'blue', options: ['bold'] },
      { message: 'c', color: 'green', options: ['breakStart', 'breakEnd'] },
    ]);

    assert.match(payload, /ab/);
    assert.match(payload, /c/);
    assert.match(payload, /\n/);
  });

  it('is a singleton', () => {
    assert.equal(BuildPayload.getInstance(), BuildPayload.getInstance());
  });
});

describe('Console', () => {
  it('writes the built payload to stdout', () => {
    const written = [];
    const original = process.stdout.write;

    process.stdout.write = chunk => {
      written.push(String(chunk));
      return true;
    };

    try {
      Console.getInstance().execute({ message: 'printed', color: 'yellow' });
    } finally {
      process.stdout.write = original;
    }

    assert.equal(written.length, 1);
    assert.match(written[0], /printed/);
  });

  it('is a singleton', () => {
    assert.equal(Console.getInstance(), Console.getInstance());
  });
});

describe('CustomError', () => {
  it('builds its message through BuildPayload', () => {
    const error = new CustomError({ message: 'boom', color: 'red' });

    assert.ok(error instanceof Error);
    assert.match(error.message, /boom/);
  });
});

describe('Messages', () => {
  it('exposes every message group', () => {
    const messages = Messages.getInstance();

    [
      'board',
      'language',
      'providers',
      'modules',
      'dependencies',
      'documentation',
      'help',
      'mappers',
    ].forEach(group => {
      assert.equal(typeof messages[group], 'object', group);
      assert.ok(messages[group] !== null, group);
    });
  });

  it('is a singleton', () => {
    assert.equal(Messages.getInstance(), Messages.getInstance());
  });
});
