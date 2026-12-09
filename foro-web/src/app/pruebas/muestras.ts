import { ComentarioRespuesta, TemaRespuesta, UsuarioRespuesta } from '../servicios/foro-api';

export const CATEGORIAS = [
  { id: 1, nombre: 'Programacion', descripcion: 'Codigo, lenguajes y buenas practicas' },
  { id: 2, nombre: 'Bases de datos', descripcion: 'Modelado, SQL y Oracle' },
  { id: 3, nombre: 'Redes', descripcion: 'Protocolos, infraestructura y conectividad' },
  { id: 4, nombre: 'Seguridad informatica', descripcion: 'Proteccion de datos y accesos' },
  { id: 5, nombre: 'Desarrollo web', descripcion: 'APIs, frontend y arquitectura web' },
];

export const ADMIN: UsuarioRespuesta = {
  id: 1,
  nombre: 'Administrador Nexo',
  correo: 'admin@nexo.cl',
  rol: 'ADMINISTRADOR',
};

export const ANA: UsuarioRespuesta = {
  id: 2,
  nombre: 'Ana Riquelme',
  correo: 'ana@nexo.cl',
  rol: 'USUARIO',
};

export const LEO: UsuarioRespuesta = {
  id: 3,
  nombre: 'Leo Soto',
  correo: 'leo@nexo.cl',
  rol: 'USUARIO',
};

export const USUARIOS = [ADMIN, ANA, LEO];

export const TEMA_REPO: TemaRespuesta = {
  id: 1,
  titulo: 'Como ordenar un repositorio de microservicios',
  contenido: 'Cada servicio vive en su propia carpeta y comparte la misma base Oracle.',
  fechaCreacion: '2026-11-10T15:00:00.000Z',
  estado: 'PUBLICADO',
  categoriaId: 1,
  categoriaNombre: 'Programacion',
  autorId: 2,
  autorNombre: 'Ana Riquelme',
};

export const TEMA_WALLET: TemaRespuesta = {
  id: 2,
  titulo: 'Wallet de Oracle Cloud en Spring Boot',
  contenido: 'La clave no va en el codigo: se lee desde la variable ORACLE_PASSWORD.',
  fechaCreacion: '2026-11-11T18:30:00.000Z',
  estado: 'PUBLICADO',
  categoriaId: 2,
  categoriaNombre: 'Bases de datos',
  autorId: 3,
  autorNombre: 'Leo Soto',
};

export const TEMA_GRILLA: TemaRespuesta = {
  id: 3,
  titulo: 'Grilla de 12 columnas en el front',
  contenido: 'Con Bootstrap la misma pantalla se acomoda en telefono, tablet y escritorio.',
  fechaCreacion: '2026-11-12T12:15:00.000Z',
  estado: 'PUBLICADO',
  categoriaId: 5,
  categoriaNombre: 'Desarrollo web',
  autorId: 2,
  autorNombre: 'Ana Riquelme',
};

export const TEMA_BANEADO: TemaRespuesta = {
  id: 4,
  titulo: 'Tema oculto',
  contenido: 'Este registro no debe verse en el listado publico.',
  fechaCreacion: '2026-11-13T12:15:00.000Z',
  estado: 'BANEADO',
  categoriaId: 1,
  categoriaNombre: 'Programacion',
  autorId: 2,
  autorNombre: 'Ana Riquelme',
};

export const TEMAS = [TEMA_REPO, TEMA_WALLET, TEMA_GRILLA, TEMA_BANEADO];

export const COMENTARIO: ComentarioRespuesta = {
  id: 1,
  contenido: 'Me sirvio separar usuarios, publicaciones y moderacion.',
  fechaCreacion: '2026-11-10T16:10:00.000Z',
  estado: 'PUBLICADO',
  temaId: 1,
  autorId: 3,
  autorNombre: 'Leo Soto',
};

export const ERROR_HTTP = { status: 500, statusText: 'Error' };
