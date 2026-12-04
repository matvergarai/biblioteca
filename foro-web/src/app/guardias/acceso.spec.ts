import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../app.routes';
import { Ingresar } from '../paginas/ingresar/ingresar';
import { Inicio } from '../paginas/inicio/inicio';
import { Moderacion } from '../paginas/moderacion/moderacion';
import { Perfil } from '../paginas/perfil/perfil';
import { Sesion } from '../servicios/sesion';
import { adminGuard, sesionGuard } from './acceso';

describe('guardias', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: Inicio },
          { path: 'ingresar', component: Ingresar },
          { path: 'perfil', component: Perfil, canActivate: [sesionGuard] },
          { path: 'moderacion', component: Moderacion, canActivate: [adminGuard] },
        ]),
      ],
    });
  });

  it('publica las rutas del foro', () => {
    expect(routes.some((ruta) => ruta.path === 'moderacion')).toBeTrue();
    expect(routes.some((ruta) => ruta.path === 'recuperar')).toBeTrue();
  });

  it('envia al ingreso cuando no hay sesion', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/perfil');
    expect(TestBed.inject(Router).url).toBe('/ingresar');
  });

  it('deja entrar al perfil con sesion', async () => {
    TestBed.inject(Sesion).ingresar('ana@nexo.cl', 'Ana1234!');
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/perfil', Perfil);
    expect(TestBed.inject(Router).url).toBe('/perfil');
  });

  it('reserva la moderacion para el administrador', async () => {
    const sesion = TestBed.inject(Sesion);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/moderacion');
    expect(TestBed.inject(Router).url).toBe('/');

    sesion.ingresar('ana@nexo.cl', 'Ana1234!');
    await harness.navigateByUrl('/moderacion');
    expect(TestBed.inject(Router).url).toBe('/');

    sesion.ingresar('admin@nexo.cl', 'Admin123!');
    await harness.navigateByUrl('/moderacion', Moderacion);
    expect(TestBed.inject(Router).url).toBe('/moderacion');
  });
});
