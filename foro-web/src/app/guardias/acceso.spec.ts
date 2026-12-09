import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from '../app.routes';
import { Ingresar } from '../paginas/ingresar/ingresar';
import { Inicio } from '../paginas/inicio/inicio';
import { Moderacion } from '../paginas/moderacion/moderacion';
import { Perfil } from '../paginas/perfil/perfil';
import { ADMIN, ANA } from '../pruebas/muestras';
import { URL_MODERACION, URL_USUARIOS } from '../servicios/foro-api';
import { CLAVE_SESION, Sesion } from '../servicios/sesion';
import { adminGuard, sesionGuard } from './acceso';

describe('guardias', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: Inicio },
          { path: 'ingresar', component: Ingresar },
          { path: 'perfil', component: Perfil, canActivate: [sesionGuard] },
          { path: 'moderacion', component: Moderacion, canActivate: [adminGuard] },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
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
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ ...ANA, clave: '' }));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/perfil', Perfil);
    expect(TestBed.inject(Router).url).toBe('/perfil');
  });

  it('reserva la moderacion para el administrador', async () => {
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/moderacion');
    expect(TestBed.inject(Router).url).toBe('/');

    const ana = TestBed.inject(Sesion).ingresar('ana@nexo.cl', 'Ana1234!');
    http.expectOne(`${URL_USUARIOS}/usuarios/login`).flush(ANA);
    await ana;
    await harness.navigateByUrl('/moderacion');
    expect(TestBed.inject(Router).url).toBe('/');

    const admin = TestBed.inject(Sesion).ingresar('admin@nexo.cl', 'Admin123!');
    http.expectOne(`${URL_USUARIOS}/usuarios/login`).flush(ADMIN);
    await admin;
    const navegacion = harness.navigateByUrl('/moderacion', Moderacion);
    for (const ruta of [`${URL_MODERACION}/moderacion/temas`, `${URL_MODERACION}/moderacion/comentarios`]) {
      let atendida = false;
      for (let i = 0; i < 30 && !atendida; i++) {
        const encontradas = http.match((req) => req.url === ruta);
        if (encontradas.length > 0) {
          encontradas[0].flush([]);
          atendida = true;
        } else {
          await new Promise((resolver) => setTimeout(resolver, 0));
        }
      }
      expect(atendida).withContext(ruta).toBeTrue();
    }
    await navegacion;
    expect(TestBed.inject(Router).url).toBe('/moderacion');
  });
});
