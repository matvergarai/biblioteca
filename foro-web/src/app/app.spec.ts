import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { App } from './app';
import { appConfig } from './app.config';
import { Inicio } from './paginas/inicio/inicio';
import { Sesion } from './servicios/sesion';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '', component: Inicio }])],
    });
  });

  it('expone la configuracion de la aplicacion', () => {
    expect(appConfig.providers.length).toBeGreaterThan(0);
  });

  it('abre el menu, lo cierra al navegar y cierra la sesion', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const app = fixture.componentInstance;

    app.alternarMenu();
    expect(app.menuAbierto()).toBeTrue();
    await TestBed.inject(Router).navigateByUrl('/');
    expect(app.menuAbierto()).toBeFalse();

    TestBed.inject(Sesion).ingresar('admin@nexo.cl', 'Admin123!');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Moderacion');

    app.cerrar();
    expect(TestBed.inject(Sesion).actual()).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('muestra ingreso y registro cuando no hay sesion', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Ingresar');
    expect(fixture.nativeElement.textContent).toContain('Registro');
  });
});
