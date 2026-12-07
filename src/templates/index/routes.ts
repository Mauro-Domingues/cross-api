export class CreateRouteIndex {
  public execute(): string {
    return `import { Router } from 'express';
// import { guardRouter } from './guardRouter';
import { healthRouter } from './healthRouter';

const routes = Router();

// routes.use(guardRouter); // Use this before all routes to protect using jwt and set open routes/methods at guardRouter.ts
routes.use(healthRouter);

export { routes };
`;
  }
}
