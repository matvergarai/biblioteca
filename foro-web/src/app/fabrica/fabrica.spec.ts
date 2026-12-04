import { ComentarioFabrica } from './comentario-fabrica';
import { TemaFabrica } from './tema-fabrica';
import { UsuarioFabrica } from './usuario-fabrica';

describe('fabricas', () => {
  it('crea un usuario con rol USUARIO y el correo en minusculas', () => {
    const usuario = new UsuarioFabrica().crear({
      id: 8,
      nombre: '  Ana Perez  ',
      correo: '  ANA@NEXO.CL ',
      clave: 'Ana1234!',
    });

    expect(usuario).toEqual(jasmine.objectContaining({
      id: 8,
      nombre: 'Ana Perez',
      correo: 'ana@nexo.cl',
      clave: 'Ana1234!',
      rol: 'USUARIO',
    }));
  });

  it('crea un tema publicado', () => {
    const tema = new TemaFabrica().crear({
      id: 4,
      titulo: '  Titulo  ',
      contenido: '  Contenido  ',
      categoriaId: 3,
      autorId: 2,
    });

    expect(tema.estado).toBe('PUBLICADO');
    expect(tema.titulo).toBe('Titulo');
    expect(tema.contenido).toBe('Contenido');
    expect(tema.categoriaId).toBe(3);
    expect(tema.autorId).toBe(2);
    expect(tema.fechaCreacion).toContain('T');
  });

  it('crea un comentario publicado', () => {
    const comentario = new ComentarioFabrica().crear({
      id: 5,
      contenido: '  Gracias  ',
      temaId: 1,
      autorId: 2,
    });

    expect(comentario.estado).toBe('PUBLICADO');
    expect(comentario.contenido).toBe('Gracias');
    expect(comentario.temaId).toBe(1);
    expect(comentario.autorId).toBe(2);
    expect(comentario.fechaCreacion).toContain('T');
  });
});
