import { Readline } from '#tools/readline';

const readline = new Readline(['enUs', 'ptBr']);

readline.execute(optionChosen => readline.invalidOption(optionChosen));
