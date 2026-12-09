import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  CATEGORIAS,
  COMENTARIO,
  ERROR_HTTP,
  TEMA_BANEADO,
  TEMA_GRILLA,
  TEMA_REPO,
  TEMA_WALLET,
  TEMAS,
  USUARIOS,
} from '../pruebas/muestras';
import { URL_MODERACION, URL_PUBLICACIONES, URL_USUARIOS } from '../servicios/foro-api';
import { ForoDatos } from './foro-datos';

describe('ForoDatos', () => {
  let foro: ForoDatos;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    foro = TestBed.inject(ForoDatos);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function flushCarga(temas = TEMAS): void {
    http.expectOne(`${URL_PUBLICACIONES}/categorias`).flush(CATEGORIAS);
    http.expectOne((req) => req.method === 'GET' && req.url === `${URL_PUBLICACIONES}/temas` && !req.params.has('texto')).flush(temas);
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush(USUARIOS);
  }

  function flushModeracion(): void {
    http.expectOne(`${URL_MODERACION}/moderacion/temas`).flush(TEMAS);
    http.expectOne(`${URL_MODERACION}/moderacion/comentarios`).flush([COMENTARIO]);
  }

  it('carga categorias, usuarios y oculta los temas baneados', async () => {
    const carga = foro.cargar();
    flushCarga();
    await carga;

    expect(foro.categorias().length).toBe(5);
    expect(foro.categoria(1)?.nombre).toBe('Programacion');
    expect(foro.categoria(99)).toBeUndefined();
    expect(foro.usuario(2)?.nombre).toBe('Ana Riquelme');
    expect(foro.usuario(2)?.rol).toBe('USUARIO');
    expect(foro.usuario(99)).toBeUndefined();
    expect(foro.temasPublicados().length).toBe(3);
    expect(foro.temasPublicados('wallet').length).toBe(1);
    expect(foro.temasPublicados('oracle').length).toBe(2);
    expect(foro.temasPublicados('variable').length).toBe(1);
    expect(foro.temasPublicados('zzzz').length).toBe(0);
    expect(foro.temasPublicados('', 5).length).toBe(1);
    expect(foro.temasPublicados('wallet', 1).length).toBe(0);
    expect(foro.temaPublicado(1)?.titulo).toContain('repositorio');
    expect(foro.temaPublicado(TEMA_BANEADO.id)).toBeUndefined();
    expect(foro.temaPublicado(99)).toBeUndefined();
  });

  it('vacia las listas si un microservicio no responde', async () => {
    const carga = foro.cargar();
    http.expectOne(`${URL_PUBLICACIONES}/categorias`).flush('no', ERROR_HTTP);
    http.expectOne((req) => req.url === `${URL_PUBLICACIONES}/temas`).flush([]);
    http.expectOne(`${URL_USUARIOS}/usuarios`).flush([]);
    await carga;

    expect(foro.categorias()).toEqual([]);
    expect(foro.temas()).toEqual([]);
    expect(foro.usuarios()).toEqual([]);
  });

  it('busca temas en publicaciones y limpia el resultado si falla', async () => {
    const busqueda = foro.buscar('wallet', 2);
    const peticion = http.expectOne((req) => req.url === `${URL_PUBLICACIONES}/temas`);
    expect(peticion.request.params.get('texto')).toBe('wallet');
    expect(peticion.request.params.get('categoriaId')).toBe('2');
    peticion.flush([TEMA_WALLET]);
    await busqueda;
    expect(foro.busqueda().length).toBe(1);

    const libre = foro.buscar('oracle');
    http.expectOne((req) => req.params.get('texto') === 'oracle' && !req.params.has('categoriaId')).flush([TEMA_REPO, TEMA_WALLET]);
    await libre;
    expect(foro.busqueda().length).toBe(2);

    const falla = foro.buscar('x');
    http.expectOne((req) => req.params.get('texto') === 'x').flush('no', ERROR_HTTP);
    await falla;
    expect(foro.busqueda()).toEqual([]);
  });

  it('crea un tema y un comentario con el texto recortado', async () => {
    const hecho = foro.crearTema('  Nuevo tema ', ' Detalle ', 3, 2);
    const alta = http.expectOne((req) => req.method === 'POST' && req.url === `${URL_PUBLICACIONES}/temas`);
    expect(alta.request.body).toEqual({ titulo: 'Nuevo tema', contenido: 'Detalle', categoriaId: 3, autorId: 2 });
    alta.flush({ ...TEMA_GRILLA, id: 9, titulo: 'Nuevo tema', contenido: 'Detalle' });
    await Promise.resolve();
    flushCarga([{ ...TEMA_GRILLA, id: 9, titulo: 'Nuevo tema', contenido: 'Detalle' }]);
    const tema = await hecho;
    expect(tema.id).toBe(9);
    expect(tema.titulo).toBe('Nuevo tema');

    const comentario = foro.crearComentario('  Un comentario ', tema.id, 2);
    const post = http.expectOne(`${URL_PUBLICACIONES}/temas/9/comentarios`);
    expect(post.request.body).toEqual({ contenido: 'Un comentario', autorId: 2 });
    post.flush({ ...COMENTARIO, id: 8, contenido: 'Un comentario', temaId: 9 });
    expect((await comentario).contenido).toBe('Un comentario');
  });

  it('pide el detalle de un tema', async () => {
    const hecho = foro.obtenerDetalle(1);
    http.expectOne(`${URL_PUBLICACIONES}/temas/1`).flush({ tema: TEMA_REPO, comentarios: [COMENTARIO] });
    const detalle = await hecho;
    expect(detalle.tema.titulo).toContain('repositorio');
    expect(detalle.comentarios[0].contenido).toContain('separar');
  });

  it('banea en moderacion y recarga las listas', async () => {
    const tema = foro.banearTema(1, 1);
    const peticion = http.expectOne(`${URL_MODERACION}/moderacion/temas/1/banear`);
    expect(peticion.request.body).toEqual({ administradorId: 1 });
    peticion.flush({ ...TEMA_REPO, estado: 'BANEADO' });
    await Promise.resolve();
    flushModeracion();
    flushCarga([TEMA_WALLET, TEMA_GRILLA]);
    expect(await tema).toBeTrue();
    expect(foro.temaPublicado(1)).toBeUndefined();
    expect(foro.temasModeracion().length).toBe(4);
    expect(foro.comentariosModeracion().length).toBe(1);

    const comentario = foro.banearComentario(1, 1);
    http.expectOne(`${URL_MODERACION}/moderacion/comentarios/1/banear`).flush({ ...COMENTARIO, estado: 'BANEADO' });
    await Promise.resolve();
    flushModeracion();
    flushCarga([TEMA_WALLET]);
    expect(await comentario).toBeTrue();
  });

  it('avisa cuando moderacion rechaza el baneo', async () => {
    const tema = foro.banearTema(1, 2);
    http.expectOne(`${URL_MODERACION}/moderacion/temas/1/banear`).flush(
      { mensaje: 'Solo un administrador puede banear' },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(await tema).toBeFalse();

    const comentario = foro.banearComentario(1, 2);
    http.expectOne(`${URL_MODERACION}/moderacion/comentarios/1/banear`).flush(
      { mensaje: 'Solo un administrador puede banear' },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(await comentario).toBeFalse();
  });

  it('carga la bandeja de moderacion y la vacia si falla', async () => {
    const carga = foro.cargarModeracion();
    flushModeracion();
    await carga;
    expect(foro.temasModeracion()[0].titulo).toContain('repositorio');

    const falla = foro.cargarModeracion();
    http.expectOne(`${URL_MODERACION}/moderacion/temas`).flush('no', ERROR_HTTP);
    http.expectOne(`${URL_MODERACION}/moderacion/comentarios`).flush([]);
    await falla;
    expect(foro.temasModeracion()).toEqual([]);
    expect(foro.comentariosModeracion()).toEqual([]);
  });
});
