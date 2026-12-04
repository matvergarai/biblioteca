import { TestBed } from '@angular/core/testing';

import { ForoDatos } from './foro-datos';

describe('ForoDatos', () => {
  let foro: ForoDatos;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    foro = TestBed.inject(ForoDatos);
  });

  it('parte con cinco categorias y tres temas publicados', () => {
    expect(foro.categorias().length).toBe(5);
    expect(foro.categoria(1)?.nombre).toBe('Programacion');
    expect(foro.categoria(99)).toBeUndefined();
    expect(foro.temasPublicados().length).toBe(3);
  });

  it('busca temas por texto y categoria, y oculta los baneados', () => {
    expect(foro.temasPublicados('wallet').length).toBe(1);
    expect(foro.temasPublicados('', 5).length).toBe(1);
    expect(foro.temasPublicados('wallet', 1).length).toBe(0);

    const id = foro.temas()[0].id;
    foro.banearTema(id);
    expect(foro.temaPublicado(id)).toBeUndefined();
    expect(foro.temasPublicados().some((tema) => tema.id === id)).toBeFalse();
  });

  it('crea un usuario, un tema y un comentario, y banea el comentario', () => {
    const usuario = foro.crearUsuario('  Nueva  ', '  NUEVA@NEXO.CL ', 'Nueva123!');
    expect(usuario.id).toBe(4);
    expect(usuario.correo).toBe('nueva@nexo.cl');
    expect(foro.usuario(usuario.id)?.nombre).toBe('Nueva');
    expect(foro.usuarioPorCorreo(' nueva@nexo.cl ')).toEqual(usuario);
    expect(foro.usuario(99)).toBeUndefined();

    const tema = foro.crearTema('Nuevo tema', 'Detalle', 3, usuario.id);
    expect(tema.id).toBe(4);
    expect(foro.temas()[0]).toBe(tema);

    const comentario = foro.crearComentario('Un comentario', tema.id, usuario.id);
    expect(foro.comentariosPublicados(tema.id)).toContain(comentario);
    foro.banearComentario(comentario.id);
    expect(foro.comentariosPublicados(tema.id)).not.toContain(comentario);
  });

  it('actualiza el perfil y conserva la clave si no se envia una nueva', () => {
    foro.actualizarUsuario(2, ' Ana ', ' ANA@NEXO.CL ', '');
    expect(foro.usuario(2)).toEqual(jasmine.objectContaining({
      nombre: 'Ana',
      correo: 'ana@nexo.cl',
      clave: 'Ana1234!',
    }));

    foro.actualizarUsuario(2, 'Ana', 'ana@nexo.cl', 'Otra123!');
    expect(foro.usuario(2)?.clave).toBe('Otra123!');
  });
});
