import { Shell } from '#tools/shell';

const shell = Shell.getInstance();

shell.execute('npm install express@^4.21.2 cors -D');
shell.execute('yarn add express@^4.21.2 cors -D');
shell.execute('bun remove express');
shell.execute('deno add npm:express@^4.21.2 --dev');
