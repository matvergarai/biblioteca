import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ForoDatos } from '../datos/foro-datos';
import {
  ADMIN,
  ANA,
  CATEGORIAS,
  COMENTARIO,
  TEMA_GRILLA,
  TEMA_REPO,
  TEMA_WALLET,
  TEMAS,
  USUARIOS,
} from '../pruebas/muestras';
import { URL_MODERACION, URL_PUBLICACIONES, URL_USUARIOS } from '../servicios/foro-api';
import { CLAVE_SESION, Sesion } from '../servicios/sesion';
import { Ingresar } from './ingresar/ingresar';
import { Inicio } from './inicio/inicio';
import { Moderacion } from './moderacion/moderacion';
import { Perfil } from './perfil/perfil';
import { Publicar } from './publicar/publicar';
import { Recuperar } from './recuperar/recuperar';
import { Registro } from './registro/registro';
import { TemaDetalle } from './tema/tema';
import { Temas } from './temas/temas';

describe('pantallas', () => {
  afterEach(() => {
    const http = TestBed.inject(HttpTestingController);
    http.verify();
    sessionStorage.clear();
  });

  function proveedores() {
    return [provideHttpClient(), provideHttpClientTesting()];
  }

  function http(): HttpTestingController {
    return TestBed.inject(HttpTestingController);
  }

  function flushCarga(temas = TEMAS): void {
    http().expectOne(`${URL_PUBLICACIONES}/categorias`).flush(CATEGORIAS);
    http().expectOne((req) => req.method === 'GET' && req.url === `${URL_PUBLICACIONES}/temas` && !req.params.has('texto')).flush(temas);
    http().expectOne(`${URL_USUARIOS}/usuarios`).flush(USUARIOS);
  }

  async function esperar(coincide: (url: string, texto: string | null) => boolean) {
    for (let i = 0; i < 30; i++) {
      const encontradas = http().match((req) => coincide(req.url, req.params.get('texto')));
      if (encontradas.length > 0) {
        return encontradas[0];
      }
      await new Promise((resolver) => setTimeout(resolver, 0));
    }
    throw new Error('No llego la peticion');
  }

  function turno(): Promise<void> {
    return new Promise((resolver) => setTimeout(resolver, 0));
  }

  it('cuenta los temas publicados de una categoria', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), ...proveedores()] });
    const fixture = TestBed.createComponent(Inicio);
    fixture.detectChanges();
    expect(fixture.componentInstance.cantidad(1)).toBe(0);

    const carga = fixture.componentInstance.foro.cargar();
    flushCarga();
    await carga;
    fixture.detectChanges();

    expect(fixture.componentInstance.cantidad(1)).toBe(1);
    expect(fixture.componentInstance.cantidad(4)).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Programacion');
    expect(fixture.nativeElement.textContent).toContain('1 temas publicados');
    expect(fixture.nativeElement.textContent).toContain('microservicios');
  });

  it('valida el ingreso y entra con una cuenta real', async () => {
    TestBed.configureTestingModule({ imports: [Ingresar], providers: [provideRouter([]), ...proveedores()] });
    const fixture = TestBed.createComponent(Ingresar);
    const pantalla = fixture.componentInstance;

    pantalla.enviar();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('obligatoria');

    const invalido = TestBed.createComponent(Ingresar);
    invalido.componentInstance.form.controls.correo.setValue('ana');
    invalido.componentInstance.enviar();
    invalido.detectChanges();
    expect(invalido.nativeElement.textContent).toContain('no es valido');

    pantalla.form.setValue({ correo: 'ana@nexo.cl', clave: 'mala' });
    const fallo = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios/login`).flush(
      { mensaje: 'Correo o clave incorrectos' },
      { status: 401, statusText: 'Unauthorized' },
    );
    await fallo;
    fixture.detectChanges();
    expect(pantalla.mensaje()).toBe('Correo o clave incorrectos.');
    expect(fixture.nativeElement.textContent).toContain('incorrectos');

    pantalla.form.setValue({ correo: 'ana@nexo.cl', clave: 'Ana1234!' });
    const entrada = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios/login`).flush(ANA);
    await entrada;
    expect(TestBed.inject(Sesion).actual()?.correo).toBe('ana@nexo.cl');
  });

  it('valida el registro y rechaza un correo repetido', async () => {
    TestBed.configureTestingModule({ imports: [Registro], providers: [provideRouter([]), ...proveedores()] });
    const fixture = TestBed.createComponent(Registro);
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ nombre: '', correo: 'ana', clave: '1', confirmar: '2' });
    pantalla.enviar();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('obligatorio');
    expect(fixture.nativeElement.textContent).toContain('caracter especial');

    const largo = TestBed.createComponent(Registro);
    largo.componentInstance.form.setValue({
      nombre: 'A'.repeat(121),
      correo: 'ana@nexo.cl',
      clave: 'A'.repeat(80),
      confirmar: 'distinta',
    });
    largo.componentInstance.enviar();
    largo.detectChanges();
    expect(largo.nativeElement.textContent).toContain('120 caracteres');
    expect(largo.nativeElement.textContent).toContain('72 caracteres');

    pantalla.form.setValue({
      nombre: 'Ana',
      correo: 'ana@nexo.cl',
      clave: 'Ana1234!',
      confirmar: 'Ana1234!',
    });
    const repetido = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios`).flush(
      { mensaje: 'Ya existe un usuario con el correo ana@nexo.cl' },
      { status: 409, statusText: 'Conflict' },
    );
    await repetido;
    fixture.detectChanges();
    expect(pantalla.mensaje()).toContain('Ya existe');

    pantalla.form.setValue({
      nombre: 'Nueva',
      correo: 'nueva@nexo.cl',
      clave: 'Nueva123!',
      confirmar: 'Nueva123!',
    });
    const creado = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios`).flush({
      id: 4,
      nombre: 'Nueva',
      correo: 'nueva@nexo.cl',
      rol: 'USUARIO',
    });
    await creado;
    expect(TestBed.inject(Sesion).actual()?.correo).toBe('nueva@nexo.cl');
  });

  it('recupera la clave y avisa si el correo no existe', async () => {
    TestBed.configureTestingModule({ imports: [Recuperar], providers: [provideRouter([]), ...proveedores()] });
    const fixture = TestBed.createComponent(Recuperar);
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ correo: 'leo', clave: '1', confirmar: '2' });
    pantalla.enviar();
    fixture.detectChanges();
    pantalla.form.controls.clave.setValue('A'.repeat(80));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('caracter especial');

    pantalla.form.setValue({ correo: 'nadie@nexo.cl', clave: 'Nueva123!', confirmar: 'Nueva123!' });
    const nadie = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios`).flush(USUARIOS);
    await nadie;
    fixture.detectChanges();
    expect(pantalla.mensaje()).toBe('No hay una cuenta con ese correo.');

    pantalla.form.setValue({ correo: 'leo@nexo.cl', clave: 'Nueva123!', confirmar: 'Nueva123!' });
    const hecho = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios`).flush(USUARIOS);
    await Promise.resolve();
    http().expectOne(`${URL_USUARIOS}/usuarios/3`).flush(USUARIOS[2]);
    await hecho;
    fixture.detectChanges();
    expect(pantalla.listo()).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('clave fue actualizada');
  });

  it('actualiza el perfil de la sesion abierta', async () => {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ ...ANA, clave: '' }));
    TestBed.configureTestingModule({ imports: [Perfil], providers: [...proveedores()] });
    const fixture = TestBed.createComponent(Perfil);
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ nombre: '', correo: 'ana', clave: '1', confirmar: '2' });
    pantalla.enviar();
    fixture.detectChanges();
    pantalla.form.controls.clave.setValue('A'.repeat(80));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('obligatorio');

    pantalla.form.setValue({ nombre: 'Ana', correo: 'admin@nexo.cl', clave: '', confirmar: '' });
    const repetido = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios/2`).flush(
      { mensaje: 'Ya existe un usuario con el correo admin@nexo.cl' },
      { status: 409, statusText: 'Conflict' },
    );
    await repetido;
    fixture.detectChanges();
    expect(pantalla.mensaje()).toContain('Ya existe');

    pantalla.form.setValue({ nombre: 'Ana Editada', correo: 'ana@nexo.cl', clave: 'Otra123!', confirmar: 'Otra123!' });
    const hecho = pantalla.enviar();
    http().expectOne(`${URL_USUARIOS}/usuarios/2`).flush({ ...ANA, nombre: 'Ana Editada' });
    await hecho;
    expect(pantalla.listo()).toBeTrue();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Perfil actualizado.');
    expect(TestBed.inject(Sesion).actual()?.nombre).toBe('Ana Editada');
  });

  it('exige sesion y datos para publicar un tema', async () => {
    TestBed.configureTestingModule({ imports: [Publicar], providers: [provideRouter([]), ...proveedores()] });
    const fixture = TestBed.createComponent(Publicar);
    const pantalla = fixture.componentInstance;

    await pantalla.enviar();
    expect(TestBed.inject(ForoDatos).temas().length).toBe(0);

    const entrada = TestBed.inject(Sesion).ingresar('ana@nexo.cl', 'Ana1234!');
    http().expectOne(`${URL_USUARIOS}/usuarios/login`).flush(ANA);
    await entrada;

    const categorias = TestBed.inject(ForoDatos).cargar();
    flushCarga();
    await categorias;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Programacion');

    pantalla.form.setValue({ titulo: 'A'.repeat(201), contenido: 'B'.repeat(4001), categoriaId: '' });
    await pantalla.enviar();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('200 caracteres');
    expect(fixture.nativeElement.textContent).toContain('4000');
    expect(fixture.nativeElement.textContent).toContain('obligatoria');

    pantalla.form.setValue({ titulo: 'Tema nuevo', contenido: 'Contenido', categoriaId: '3' });
    const publicado = pantalla.enviar();
    const alta = http().expectOne((req) => req.method === 'POST' && req.url === `${URL_PUBLICACIONES}/temas`);
    expect(alta.request.body).toEqual({ titulo: 'Tema nuevo', contenido: 'Contenido', categoriaId: 3, autorId: 2 });
    alta.flush({ ...TEMA_GRILLA, id: 9, titulo: 'Tema nuevo', contenido: 'Contenido' });
    await Promise.resolve();
    flushCarga([{ ...TEMA_GRILLA, id: 9, titulo: 'Tema nuevo', contenido: 'Contenido' }]);
    await publicado;
    expect(TestBed.inject(ForoDatos).temas()[0].titulo).toBe('Tema nuevo');
  });

  it('filtra los temas y nombra categoria y autor', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'temas', component: Temas }]), ...proveedores()],
    });
    const harness = await RouterTestingHarness.create();
    const navegacion = harness.navigateByUrl('/temas', Temas);
    (await esperar((url, texto) => url === `${URL_PUBLICACIONES}/temas` && texto === '')).flush([
      TEMA_REPO,
      TEMA_WALLET,
      TEMA_GRILLA,
    ]);
    const pantalla = await navegacion;
    harness.detectChanges();

    expect(pantalla.resultados().length).toBe(3);
    expect(harness.routeNativeElement?.textContent).toContain('Programacion');

    const carga = TestBed.inject(ForoDatos).cargar();
    flushCarga();
    await carga;

    pantalla.form.setValue({ texto: 'wallet', categoriaId: '' });
    http().expectOne((req) => req.params.get('texto') === 'wallet').flush([{
      ...TEMA_WALLET,
      categoriaNombre: undefined,
      autorNombre: undefined,
      autorId: 99,
    }]);
    await turno();
    harness.detectChanges();
    expect(pantalla.resultados().length).toBe(1);
    expect(harness.routeNativeElement?.textContent).toContain('Bases de datos');
    expect(harness.routeNativeElement?.textContent).toContain('Usuario');

    pantalla.form.setValue({ texto: 'zzzz', categoriaId: '' });
    http().expectOne((req) => req.params.get('texto') === 'zzzz').flush([]);
    await turno();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('No hay temas');

    pantalla.form.setValue({ texto: '', categoriaId: '5' });
    http().expectOne((req) => req.params.get('categoriaId') === '5').flush([TEMA_GRILLA]);
    await turno();
    expect(pantalla.resultados().length).toBe(1);
    expect(pantalla.nombreCategoria(1)).toBe('Programacion');
    expect(pantalla.nombreCategoria(99)).toBe('General');
    expect(pantalla.nombreAutor(2)).toBe('Ana Riquelme');
    expect(pantalla.nombreAutor(99)).toBe('Usuario');
  });

  it('muestra un tema, publica un comentario y omite un tema inexistente', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'temas/:id', component: TemaDetalle }]), ...proveedores()],
    });
    const harness = await RouterTestingHarness.create();

    const sinNumero = harness.navigateByUrl('/temas/abc', TemaDetalle);
    const vacioId = await sinNumero;
    expect(vacioId.tema()).toBeNull();

    const navegacion = harness.navigateByUrl('/temas/1', TemaDetalle);
    (await esperar((url) => url === `${URL_PUBLICACIONES}/temas/1`)).flush({ tema: TEMA_REPO, comentarios: [COMENTARIO] });
    await turno();
    const pantalla = await navegacion;
    harness.detectChanges();
    expect(pantalla.tema()?.titulo).toContain('repositorio');
    expect(pantalla.comentarios().length).toBe(1);
    expect(harness.routeNativeElement?.textContent).toContain('Ana Riquelme');
    expect(harness.routeNativeElement?.textContent).toContain('Inicia sesion');

    await pantalla.comentar();
    expect(pantalla.comentarios().length).toBe(1);

    const carga = TestBed.inject(ForoDatos).cargar();
    flushCarga();
    await carga;
    expect(pantalla.nombreAutor(2)).toBe('Ana Riquelme');
    expect(pantalla.nombreAutor(99)).toBe('Usuario');
    expect(pantalla.nombreCategoria(1)).toBe('Programacion');
    expect(pantalla.nombreCategoria(99)).toBe('General');

    const haciaTres = harness.navigateByUrl('/temas/3', TemaDetalle);
    (await esperar((url) => url === `${URL_PUBLICACIONES}/temas/3`)).flush({
      tema: { ...TEMA_GRILLA, categoriaNombre: undefined, autorNombre: undefined },
      comentarios: [],
    });
    await turno();
    const vacio = await haciaTres;
    harness.detectChanges();
    expect(vacio.comentarios()).toEqual([]);
    expect(harness.routeNativeElement?.textContent).toContain('Todavia no hay comentarios');
    expect(harness.routeNativeElement?.textContent).toContain('Desarrollo web');
    expect(harness.routeNativeElement?.textContent).toContain('Ana Riquelme');

    const entrada = TestBed.inject(Sesion).ingresar('ana@nexo.cl', 'Ana1234!');
    http().expectOne(`${URL_USUARIOS}/usuarios/login`).flush(ANA);
    await entrada;
    harness.detectChanges();
    await vacio.comentar();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('obligatorio');
    vacio.form.controls.contenido.setValue('A'.repeat(2001));
    vacio.form.controls.contenido.markAsTouched();
    harness.detectChanges();
    expect(vacio.form.controls.contenido.hasError('maxlength')).toBeTrue();

    vacio.form.controls.contenido.setValue('Otro comentario');
    const publicado = vacio.comentar();
    (await esperar((url) => url === `${URL_PUBLICACIONES}/temas/3/comentarios`)).flush({
      ...COMENTARIO,
      id: 9,
      contenido: 'Otro comentario',
      temaId: 3,
      autorNombre: undefined,
      autorId: 99,
    });
    await turno();
    (await esperar((url) => url === `${URL_PUBLICACIONES}/temas/3`)).flush({
      tema: TEMA_GRILLA,
      comentarios: [{ ...COMENTARIO, id: 9, contenido: 'Otro comentario', temaId: 3, autorNombre: undefined, autorId: 99 }],
    });
    await turno();
    await publicado;
    harness.detectChanges();
    expect(vacio.mensaje()).toBe('Comentario publicado.');
    expect(vacio.comentarios().length).toBe(1);
    expect(harness.routeNativeElement?.textContent).toContain('Usuario');

    const haciaNada = harness.navigateByUrl('/temas/99', TemaDetalle);
    (await esperar((url) => url.endsWith('/temas/99'))).flush(
      { mensaje: 'Tema no encontrado' },
      { status: 404, statusText: 'Not Found' },
    );
    await turno();
    const inexistente = await haciaNada;
    harness.detectChanges();
    expect(inexistente.tema()).toBeNull();
    expect(inexistente.comentarios()).toEqual([]);
    expect(harness.routeNativeElement?.textContent).toContain('Tema no disponible');
  });

  it('banea un tema y un comentario', async () => {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ ...ADMIN, clave: '' }));
    TestBed.configureTestingModule({ providers: [...proveedores()] });
    const fixture = TestBed.createComponent(Moderacion);
    const pantalla = fixture.componentInstance;
    fixture.detectChanges();
    http().expectOne(`${URL_MODERACION}/moderacion/temas`).flush([
      TEMA_REPO,
      { ...TEMA_WALLET, autorNombre: undefined, autorId: 99, estado: 'BANEADO' },
    ]);
    http().expectOne(`${URL_MODERACION}/moderacion/comentarios`).flush([
      COMENTARIO,
      { ...COMENTARIO, id: 2, autorNombre: undefined, autorId: 99, estado: 'BANEADO' },
    ]);
    await turno();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ana Riquelme');
    expect(fixture.nativeElement.textContent).toContain('Usuario');
    expect(fixture.nativeElement.textContent).toContain('BANEADO');
    expect(pantalla.nombreAutor(99)).toBe('Usuario');

    const carga = TestBed.inject(ForoDatos).cargar();
    flushCarga();
    await carga;
    expect(pantalla.nombreAutor(2)).toBe('Ana Riquelme');

    pantalla.banearTema(1);
    http().expectOne(`${URL_MODERACION}/moderacion/temas/1/banear`).flush({ ...TEMA_REPO, estado: 'BANEADO' });
    await Promise.resolve();
    http().expectOne(`${URL_MODERACION}/moderacion/temas`).flush([{ ...TEMA_REPO, estado: 'BANEADO' }]);
    http().expectOne(`${URL_MODERACION}/moderacion/comentarios`).flush([COMENTARIO]);
    flushCarga([TEMA_WALLET, TEMA_GRILLA]);
    await fixture.whenStable();
    expect(TestBed.inject(ForoDatos).temaPublicado(1)).toBeUndefined();

    pantalla.banearComentario(1);
    http().expectOne(`${URL_MODERACION}/moderacion/comentarios/1/banear`).flush({ ...COMENTARIO, estado: 'BANEADO' });
    await Promise.resolve();
    http().expectOne(`${URL_MODERACION}/moderacion/temas`).flush([]);
    http().expectOne(`${URL_MODERACION}/moderacion/comentarios`).flush([]);
    flushCarga([TEMA_GRILLA]);
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(TestBed.inject(ForoDatos).comentariosModeracion()).toEqual([]);
  });

  it('no banea si no hay un administrador en sesion', () => {
    TestBed.configureTestingModule({ providers: [...proveedores()] });
    const fixture = TestBed.createComponent(Moderacion);
    const pantalla = fixture.componentInstance;
    fixture.detectChanges();
    http().expectOne(`${URL_MODERACION}/moderacion/temas`).flush([]);
    http().expectOne(`${URL_MODERACION}/moderacion/comentarios`).flush([]);
    pantalla.banearTema(1);
    pantalla.banearComentario(1);
    expect(http().match((req) => req.method === 'PUT').length).toBe(0);
  });
});
