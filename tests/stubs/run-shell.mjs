import { Shell } from '#tools/shell';

const shell = Shell.getInstance();

shell.execute('npm install yarn --location=global');
shell.execute('yarn add express@^4.21.2 cors -D');
shell.execute('yarn remove express');
