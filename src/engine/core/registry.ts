import type { AutomatonEngineModule, AutomatonKind } from './types';

/** Instancia genérica de un módulo registrado en el motor. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyAutomatonModule = AutomatonEngineModule<any, any, any, any, any, any>;

/** Registro modular abierto/cerrado para sumar nuevos autómatas sin tocar los existentes. */
export interface AutomatonRegistry {
  register<TModule extends AnyAutomatonModule>(module: TModule): TModule;
  get(kind: AutomatonKind): AnyAutomatonModule | undefined;
  list(): AnyAutomatonModule[];
}

/** Crea un registro aislado de módulos de autómatas (útil también en tests). */
export function createAutomatonRegistry(): AutomatonRegistry {
  const modules = new Map<AutomatonKind, AnyAutomatonModule>();

  return {
    register<TModule extends AnyAutomatonModule>(module: TModule): TModule {
      modules.set(module.kind, module);
      return module;
    },
    get(kind: AutomatonKind): AnyAutomatonModule | undefined {
      return modules.get(kind);
    },
    list(): AnyAutomatonModule[] {
      return Array.from(modules.values());
    },
  };
}

/** Registro principal usado por toda la aplicación. */
export const automatonRegistry = createAutomatonRegistry();
