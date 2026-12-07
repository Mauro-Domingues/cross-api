import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';
import { BaseTemplateModule } from '#templates/modules/base';

export class ShowController extends BaseTemplateModule {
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
import { Show${this.names.upperModuleName}Service } from './Show${this.names.upperModuleName}Service';

@injectable()
export class Show${this.names.upperModuleName}Controller {
  public constructor(
    @inject('Show${this.names.upperModuleName}Service')
    private readonly show${this.names.upperModuleName}Service: Show${this.names.upperModuleName}Service,
  ) {}
  
  public async handle(
    request: Request<Required<I${this.names.upperModuleName}DTO>>,
    response: Response<IResponseDTO<${this.names.upperModuleName}>>,
  ): Promise<void> {
    const { id } = request.params;

    const ${this.names.lowerModuleName} = await this.show${this.names.upperModuleName}Service.execute(request.dbConnection, id);

    response.status(${this.names.lowerModuleName}.code).json(${this.names.lowerModuleName});
  }
}
`;
  }
}
