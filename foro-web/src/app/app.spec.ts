import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { App } from './app';
import { appConfig } from './app.config';
import { Inicio } from './paginas/inicio/inicio';
import { ADMIN, CATEGORIAS, TEMAS, USUARIOS } from './pruebas/muestras';
import { URL_PUBLICACIONES, URL_USUARIOS } from './servicios/foro-api';
import { Sesion } from './servicios/sesion';

describe('App', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '', component: Inicio }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
  });

  function flushCarga(): void {
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${URL_PUBLICACIONES}/categorias`).flush(CATEGORIAS);
    http.expectOne((req) => req.method === 'GET' && req.url === `${URL_PUBLICACIONES}/temas` && !req.params.has('texto')).flush(TEMAS);
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush(USUARIOS);
  }

  it('expone la configuracion de la aplicacion', () => {
    expect(appConfig.providers.length).toBeGreaterThan(0);
  });

  it('abre el menu, lo cierra al navegar y cierra la sesion', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    flushCarga();
    await fixture.whenStable();
    const app = fixture.componentInstance;

    app.alternarMenu();
    expect(app.menuAbierto()).toBeTrue();
    await TestBed.inject(Router).navigateByUrl('/');
    expect(app.menuAbierto()).toBeFalse();

    const entrada = TestBed.inject(Sesion).ingresar('admin@nexo.cl', 'Admin123!');
    TestBed.inject(HttpTestingController).expectOne(`${URL_USUARIOS}/usuarios/login`).flush(ADMIN);
    await entrada;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Moderacion');

    app.cerrar();
    await fixture.whenStable();
    expect(TestBed.inject(Sesion).actual()).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ingresar');
  });

  it('muestra ingreso y registro cuando no hay sesion', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    flushCarga();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ingresar');
    expect(fixture.nativeElement.textContent).toContain('Registro');
  });
});
