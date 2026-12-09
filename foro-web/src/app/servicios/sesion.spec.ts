import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ANA, ERROR_HTTP, LEO, USUARIOS } from '../pruebas/muestras';
import { URL_USUARIOS } from './foro-api';
import { CLAVE_SESION, mensajeHttp, Sesion } from './sesion';

describe('Sesion', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
  });

  function crear(): { sesion: Sesion; http: HttpTestingController } {
    return {
      sesion: TestBed.inject(Sesion),
      http: TestBed.inject(HttpTestingController),
    };
  }

  it('describe el mensaje que devuelve la API', () => {
    expect(mensajeHttp(null, 'x')).toBe('x');
    expect(mensajeHttp('no', 'x')).toBe('x');
    expect(mensajeHttp({}, 'x')).toBe('x');
    expect(mensajeHttp({ error: null }, 'x')).toBe('x');
    expect(mensajeHttp({ error: { mensaje: '' } }, 'x')).toBe('x');
    expect(mensajeHttp({ error: { mensaje: 4 } }, 'x')).toBe('x');
    expect(mensajeHttp({ error: { mensaje: 'Ya existe' } }, 'x')).toBe('Ya existe');
  });

  it('inicia y cierra sesion', async () => {
    const { sesion, http } = crear();
    const fallo = sesion.ingresar('ana@nexo.cl', 'mala');
    http.expectOne(`${URL_USUARIOS}/usuarios/login`).flush(
      { mensaje: 'Correo o clave incorrectos' },
      { status: 401, statusText: 'Unauthorized' },
    );
    expect(await fallo).toBeNull();
    expect(sesion.actual()).toBeNull();

    const entrada = sesion.ingresar('  ANA@NEXO.CL ', 'Ana1234!');
    const peticion = http.expectOne(`${URL_USUARIOS}/usuarios/login`);
    expect(peticion.request.body).toEqual({ correo: 'ana@nexo.cl', clave: 'Ana1234!' });
    peticion.flush(ANA);
    expect((await entrada)?.nombre).toBe('Ana Riquelme');
    expect(sesion.esAdministrador()).toBeFalse();
    expect(sessionStorage.getItem(CLAVE_SESION)).toContain('ana@nexo.cl');

    sesion.cerrar();
    expect(sesion.actual()).toBeNull();
    expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('reconoce al administrador guardado en el navegador', () => {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify({
      id: 1,
      nombre: 'Administrador Nexo',
      correo: 'admin@nexo.cl',
      clave: '',
      rol: 'ADMINISTRADOR',
    }));
    const { sesion } = crear();
    expect(sesion.actual()?.correo).toBe('admin@nexo.cl');
    expect(sesion.esAdministrador()).toBeTrue();
  });

  it('ignora una sesion guardada que no es JSON', () => {
    sessionStorage.setItem(CLAVE_SESION, '{');
    const { sesion } = crear();
    expect(sesion.actual()).toBeNull();
    expect(sessionStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('registra una cuenta nueva y muestra el error de la API', async () => {
    const { sesion, http } = crear();
    const repetido = sesion.registrar('Ana', 'ana@nexo.cl', 'Ana1234!');
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush(
      { mensaje: 'Ya existe un usuario con el correo ana@nexo.cl' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(await repetido).toBe('Ya existe un usuario con el correo ana@nexo.cl');

    const caido = sesion.registrar('Ana', 'ana@nexo.cl', 'Ana1234!');
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush('no', ERROR_HTTP);
    expect(await caido).toBe('No se pudo crear la cuenta.');

    const creado = sesion.registrar('  Nueva  ', '  NUEVA@NEXO.CL ', 'Nueva123!');
    const peticion = http.expectOne(`${URL_USUARIOS}/usuarios`);
    expect(peticion.request.body).toEqual({
      nombre: 'Nueva',
      correo: 'nueva@nexo.cl',
      clave: 'Nueva123!',
      rol: 'USUARIO',
    });
    peticion.flush({ id: 4, nombre: 'Nueva', correo: 'nueva@nexo.cl', rol: 'USUARIO' });
    expect(await creado).toBeNull();
    expect(sesion.actual()?.correo).toBe('nueva@nexo.cl');
  });

  it('recupera la clave de una cuenta existente', async () => {
    const { sesion, http } = crear();
    const nadie = sesion.recuperar('nadie@nexo.cl', 'Nueva123!');
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush(USUARIOS);
    expect(await nadie).toBe('No hay una cuenta con ese correo.');

    const caido = sesion.recuperar('ana@nexo.cl', 'Nueva123!');
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush('no', ERROR_HTTP);
    expect(await caido).toBe('No se pudo actualizar la clave.');

    const hecho = sesion.recuperar('  ANA@NEXO.CL ', 'Nueva123!');
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush(USUARIOS);
    await Promise.resolve();
    const actualizacion = http.expectOne(`${URL_USUARIOS}/usuarios/2`);
    expect(actualizacion.request.body).toEqual({
      nombre: 'Ana Riquelme',
      correo: 'ana@nexo.cl',
      clave: 'Nueva123!',
      rol: 'USUARIO',
    });
    actualizacion.flush(ANA);
    expect(await hecho).toBeNull();
  });

  it('actualiza el perfil solo con una sesion abierta y un correo libre', async () => {
    const { sesion, http } = crear();
    expect(await sesion.actualizarPerfil('Ana', 'ana@nexo.cl')).toBe('Debes iniciar sesion.');

    const entrada = sesion.ingresar('ana@nexo.cl', 'Ana1234!');
    http.expectOne(`${URL_USUARIOS}/usuarios/login`).flush(ANA);
    await entrada;

    const repetido = sesion.actualizarPerfil('Ana', 'admin@nexo.cl');
    http.expectOne(`${URL_USUARIOS}/usuarios/2`).flush(
      { mensaje: 'Ya existe un usuario con el correo admin@nexo.cl' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(await repetido).toBe('Ya existe un usuario con el correo admin@nexo.cl');

    const sinClave = sesion.actualizarPerfil('Ana', 'ana@nexo.cl', '');
    const peticion = http.expectOne(`${URL_USUARIOS}/usuarios/2`);
    expect(peticion.request.body).toEqual({ nombre: 'Ana', correo: 'ana@nexo.cl', rol: 'USUARIO' });
    peticion.flush({ ...ANA, nombre: 'Ana' });
    expect(await sinClave).toBeNull();

    const conClave = sesion.actualizarPerfil('Ana Editada', 'ana@nexo.cl', 'Otra123!');
    const cambio = http.expectOne(`${URL_USUARIOS}/usuarios/2`);
    expect(cambio.request.body).toEqual({
      nombre: 'Ana Editada',
      correo: 'ana@nexo.cl',
      rol: 'USUARIO',
      clave: 'Otra123!',
    });
    cambio.flush({ ...ANA, nombre: 'Ana Editada' });
    expect(await conClave).toBeNull();
    expect(sesion.actual()?.nombre).toBe('Ana Editada');
    expect(sesion.actual()?.clave).toBe('');
  });

  it('recupera aunque el listado traiga a Leo', async () => {
    const { sesion, http } = crear();
    const hecho = sesion.recuperar('leo@nexo.cl', 'Nueva123!');
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush([LEO]);
    await Promise.resolve();
    http.expectOne(`${URL_USUARIOS}/usuarios/3`).flush(LEO);
    expect(await hecho).toBeNull();
  });
});
