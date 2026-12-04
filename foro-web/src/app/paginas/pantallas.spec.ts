import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { ForoDatos } from '../datos/foro-datos';
import { Sesion } from '../servicios/sesion';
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
  it('cuenta los temas publicados de una categoria', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const inicio = TestBed.createComponent(Inicio).componentInstance;
    expect(inicio.cantidad(1)).toBe(1);
    expect(inicio.cantidad(4)).toBe(0);
  });

  it('valida el ingreso y entra con una cuenta real', async () => {
    TestBed.configureTestingModule({ imports: [Ingresar], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Ingresar);
    const pantalla = fixture.componentInstance;
    await fixture.whenStable();

    pantalla.enviar();
    pantalla.form.controls.correo.setValue('ana');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('obligatoria');
    expect(fixture.nativeElement.textContent).toContain('no es valido');

    pantalla.form.setValue({ correo: 'ana@nexo.cl', clave: 'mala' });
    pantalla.enviar();
    fixture.detectChanges();
    expect(pantalla.mensaje).toBe('Correo o clave incorrectos.');

    pantalla.form.setValue({ correo: 'ana@nexo.cl', clave: 'Ana1234!' });
    pantalla.enviar();
    expect(TestBed.inject(Sesion).actual()?.correo).toBe('ana@nexo.cl');
  });

  it('valida el registro y rechaza un correo repetido', () => {
    TestBed.configureTestingModule({ imports: [Registro], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Registro);
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ nombre: '', correo: 'ana', clave: '1', confirmar: '2' });
    pantalla.enviar();
    fixture.detectChanges();
    pantalla.form.controls.nombre.setValue('A'.repeat(121));
    pantalla.form.controls.clave.setValue('A'.repeat(80));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('caracter especial');

    pantalla.form.setValue({
      nombre: 'Ana',
      correo: 'ana@nexo.cl',
      clave: 'Ana1234!',
      confirmar: 'Ana1234!',
    });
    pantalla.enviar();
    fixture.detectChanges();
    expect(pantalla.mensaje).toBe('Ya existe un usuario con ese correo.');

    pantalla.form.setValue({
      nombre: 'Nueva',
      correo: 'nueva@nexo.cl',
      clave: 'Nueva123!',
      confirmar: 'Nueva123!',
    });
    pantalla.enviar();
    expect(TestBed.inject(Sesion).actual()?.correo).toBe('nueva@nexo.cl');
  });

  it('recupera la clave y avisa si el correo no existe', () => {
    TestBed.configureTestingModule({ imports: [Recuperar], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Recuperar);
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ correo: 'leo', clave: '1', confirmar: '2' });
    pantalla.enviar();
    fixture.detectChanges();
    pantalla.form.controls.clave.setValue('A'.repeat(80));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('caracter especial');

    pantalla.form.setValue({ correo: 'nadie@nexo.cl', clave: 'Nueva123!', confirmar: 'Nueva123!' });
    pantalla.enviar();
    fixture.detectChanges();
    expect(pantalla.mensaje).toBe('No hay una cuenta con ese correo.');

    pantalla.form.setValue({ correo: 'leo@nexo.cl', clave: 'Nueva123!', confirmar: 'Nueva123!' });
    pantalla.enviar();
    fixture.detectChanges();
    expect(pantalla.listo).toBeTrue();
    expect(TestBed.inject(ForoDatos).usuarioPorCorreo('leo@nexo.cl')?.clave).toBe('Nueva123!');
  });

  it('actualiza el perfil de la sesion abierta', () => {
    TestBed.configureTestingModule({ imports: [Perfil] });
    TestBed.inject(Sesion).ingresar('ana@nexo.cl', 'Ana1234!');
    const fixture = TestBed.createComponent(Perfil);
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ nombre: '', correo: 'ana', clave: '1', confirmar: '2' });
    pantalla.enviar();
    fixture.detectChanges();
    pantalla.form.controls.clave.setValue('A'.repeat(80));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('obligatorio');

    pantalla.form.setValue({ nombre: 'Ana', correo: 'admin@nexo.cl', clave: '', confirmar: '' });
    pantalla.enviar();
    fixture.detectChanges();
    expect(pantalla.mensaje).toBe('Ya existe un usuario con ese correo.');

    pantalla.form.setValue({ nombre: 'Ana Editada', correo: 'ana@nexo.cl', clave: 'Otra123!', confirmar: 'Otra123!' });
    pantalla.enviar();
    expect(pantalla.listo).toBeTrue();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Perfil actualizado.');
    expect(TestBed.inject(Sesion).actual()?.nombre).toBe('Ana Editada');
  });

  it('exige sesion y datos para publicar un tema', () => {
    TestBed.configureTestingModule({ imports: [Publicar], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Publicar);
    const pantalla = fixture.componentInstance;

    pantalla.enviar();
    expect(TestBed.inject(ForoDatos).temas().length).toBe(3);

    TestBed.inject(Sesion).ingresar('ana@nexo.cl', 'Ana1234!');
    pantalla.form.setValue({ titulo: 'A'.repeat(201), contenido: '', categoriaId: '' });
    pantalla.enviar();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('obligatorio');

    pantalla.form.setValue({ titulo: 'Tema nuevo', contenido: 'Contenido', categoriaId: '3' });
    pantalla.enviar();
    expect(TestBed.inject(ForoDatos).temas()[0].titulo).toBe('Tema nuevo');
  });

  it('filtra los temas y nombra categoria y autor', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'temas', component: Temas }])],
    });
    const harness = await RouterTestingHarness.create();
    const pantalla = await harness.navigateByUrl('/temas', Temas);

    expect(pantalla.resultados().length).toBe(3);
    expect(harness.routeNativeElement?.textContent).toContain('Programacion');
    pantalla.form.setValue({ texto: 'wallet', categoriaId: '' });
    harness.detectChanges();
    expect(pantalla.resultados().length).toBe(1);
    pantalla.form.setValue({ texto: 'zzzz', categoriaId: '' });
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('No hay temas');
    pantalla.form.setValue({ texto: '', categoriaId: '5' });
    expect(pantalla.resultados().length).toBe(1);
    expect(pantalla.nombreCategoria(1)).toBe('Programacion');
    expect(pantalla.nombreCategoria(99)).toBe('General');
    expect(pantalla.nombreAutor(2)).toBe('Ana Riquelme');
    expect(pantalla.nombreAutor(99)).toBe('Usuario');
  });

  it('muestra un tema, publica un comentario y omite un tema inexistente', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'temas/:id', component: TemaDetalle }])],
    });
    const harness = await RouterTestingHarness.create();
    const pantalla = await harness.navigateByUrl('/temas/1', TemaDetalle);

    expect(pantalla.tema()?.titulo).toContain('repositorio');
    expect(pantalla.comentarios().length).toBe(1);
    expect(pantalla.nombreAutor(2)).toBe('Ana Riquelme');
    expect(pantalla.nombreAutor(99)).toBe('Usuario');
    expect(pantalla.nombreCategoria(1)).toBe('Programacion');
    expect(pantalla.nombreCategoria(99)).toBe('General');

    pantalla.comentar();
    expect(pantalla.comentarios().length).toBe(1);

    const vacio = await harness.navigateByUrl('/temas/3', TemaDetalle);
    expect(vacio.comentarios()).toEqual([]);
    expect(harness.routeNativeElement?.textContent).toContain('Todavia no hay comentarios');

    TestBed.inject(Sesion).ingresar('ana@nexo.cl', 'Ana1234!');
    harness.detectChanges();
    vacio.comentar();
    harness.detectChanges();
    expect(harness.routeNativeElement?.textContent).toContain('obligatorio');
    vacio.form.controls.contenido.setValue('A'.repeat(2001));
    vacio.form.controls.contenido.markAsTouched();
    harness.detectChanges();
    expect(vacio.form.controls.contenido.hasError('maxlength')).toBeTrue();

    vacio.form.controls.contenido.setValue('Otro comentario');
    vacio.comentar();
    harness.detectChanges();
    expect(vacio.mensaje).toBe('Comentario publicado.');
    expect(vacio.comentarios().length).toBe(1);

    const inexistente = await harness.navigateByUrl('/temas/99', TemaDetalle);
    expect(inexistente.tema()).toBeUndefined();
    expect(inexistente.comentarios()).toEqual([]);
  });

  it('banea un tema y un comentario', () => {
    TestBed.configureTestingModule({});
    const foro = TestBed.inject(ForoDatos);
    const pantalla = TestBed.createComponent(Moderacion).componentInstance;

    expect(pantalla.nombreAutor(99)).toBe('Usuario');
    pantalla.banearTema(1);
    pantalla.banearComentario(1);
    expect(foro.temaPublicado(1)).toBeUndefined();
    expect(foro.comentariosPublicados(1)).toEqual([]);
  });
});
