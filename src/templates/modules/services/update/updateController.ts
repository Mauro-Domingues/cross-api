import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';
import { BaseTemplateModule } from '#templates/modules/base';

export class UpdateController extends BaseTemplateModule {
  public constructor(
    private readonly names: Pick<
      IModuleNameDTO,
      'pluralLowerModuleName' | 'lowerModuleName' | 'upperModuleName'
    >,
    fatherNames:
      | Pick<IModuleNameDTO, 'pluralLowerModuleName' | 'lowerModuleName'>
      | undefined,
  ) {
    super(names, fatherNames);
  }

  public execute(): string {
    return `import type { Request, Response } from 'express';
import { inject, injectable } from 'tsyringe';
import type { IResponseDTO } from '@dtos/IResponseDTO';
import type { I${this.names.upperModuleName}DTO } from '@modules/${this.baseNames.pluralLowerModuleName}/dtos/I${this.names.upperModuleName}DTO';
import type { ${this.names.upperModuleName} } from '@modules/${this.baseNames.pluralLowerModuleName}/entities/${this.names.upperModuleName}';
import { Update${this.names.upperModuleName}Service } from './Update${this.names.upperModuleName}Service';

@injectable()
export class Update${this.names.upperModuleName}Controller {
  public constructor(
    @inject('Update${this.names.upperModuleName}Service')
    private readonly update${this.names.upperModuleName}Service: Update${this.names.upperModuleName}Service,
  ) {}

  public async handle(
    request: Request<Required<I${this.names.upperModuleName}DTO>, never, I${this.names.upperModuleName}DTO>,
    response: Response<IResponseDTO<${this.names.upperModuleName}>>,
  ): Promise<void> {
    const { id } = request.params;
    const ${this.names.lowerModuleName}Data = request.body;

    const ${this.names.lowerModuleName} = await this.update${this.names.upperModuleName}Service.execute(
      request.dbConnection,
      id,
      ${this.names.lowerModuleName}Data,
    );

    response.status(${this.names.lowerModuleName}.code).json(${this.names.lowerModuleName});
  }
}
`;
  }
}
