export class CreateBaseConfig {
  public execute(): string {
    return `import { Joi } from 'celebrate';
import type { Root, SchemaMap, ValidationOptions } from 'joi';

export const baseConfig = <T extends object>(
  config: T,
  rules: (ctx: Root) => SchemaMap<T>,
  joiOpts?: ValidationOptions,
): Readonly<T> => {
  const frozenConfig = Object.freeze<T>(config);

  Joi.assert(frozenConfig, Joi.object<T>(rules(Joi)), joiOpts);

  return frozenConfig;
};
`;
  }
}
