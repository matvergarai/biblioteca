import { ComentarioFabrica } from './comentario-fabrica';
import { fechaDesdeApi, TemaFabrica } from './tema-fabrica';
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

  it('conserva el rol cuando la API lo envia', () => {
    const admin = new UsuarioFabrica().crear({
      id: 1,
      nombre: 'Administrador Nexo',
      correo: 'admin@nexo.cl',
      clave: '',
      rol: 'ADMINISTRADOR',
    });

    expect(admin.rol).toBe('ADMINISTRADOR');
  });

  it('crea un tema publicado y tambien uno que ya trae fecha y estado', () => {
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

    const conFecha = new TemaFabrica().crear({
      id: 5,
      titulo: 'Listo',
      contenido: 'Detalle',
      categoriaId: 1,
      autorId: 2,
      fechaCreacion: '2026-11-10T15:00:00.000Z',
      estado: 'BANEADO',
      categoriaNombre: 'Programacion',
      autorNombre: 'Ana',
    });
    expect(conFecha.fechaCreacion).toBe('2026-11-10T15:00:00.000Z');
    expect(conFecha.estado).toBe('BANEADO');
    expect(conFecha.categoriaNombre).toBe('Programacion');
    expect(conFecha.autorNombre).toBe('Ana');

    const desdeArreglo = new TemaFabrica().crear({
      id: 6,
      titulo: 'Arreglo',
      contenido: 'Fecha',
      categoriaId: 1,
      autorId: 1,
      fechaCreacion: [2026, 11, 19, 15, 30, 0],
    });
    expect(desdeArreglo.fechaCreacion).toContain('2026');
  });

  it('normaliza fechas vacias o incompletas', () => {
    expect(fechaDesdeApi('sin-hora')).toContain('T');
    expect(fechaDesdeApi([2026, 1])).toContain('T');
    expect(fechaDesdeApi()).toContain('T');
  });

  it('crea un comentario publicado y respeta la fecha de la API', () => {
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

    const conFecha = new ComentarioFabrica().crear({
      id: 6,
      contenido: 'Listo',
      temaId: 1,
      autorId: 3,
      fechaCreacion: '2026-11-10T16:10:00.000Z',
      estado: 'BANEADO',
      autorNombre: 'Leo',
    });
    expect(conFecha.fechaCreacion).toBe('2026-11-10T16:10:00.000Z');
    expect(conFecha.estado).toBe('BANEADO');
    expect(conFecha.autorNombre).toBe('Leo');
  });
});
