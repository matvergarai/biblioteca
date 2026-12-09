import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ComentarioFabrica } from '../fabrica/comentario-fabrica';
import { TemaFabrica } from '../fabrica/tema-fabrica';
import { UsuarioFabrica } from '../fabrica/usuario-fabrica';
import { Categoria, Comentario, Tema, Usuario } from '../modelos/foro.model';
import {
  ComentarioRespuesta,
  ForoApi,
  TemaRespuesta,
  UsuarioRespuesta,
} from '../servicios/foro-api';

@Injectable({ providedIn: 'root' })
export class ForoDatos {
  private readonly api = inject(ForoApi);
  private readonly usuarioFabrica = inject(UsuarioFabrica);
  private readonly temaFabrica = inject(TemaFabrica);
  private readonly comentarioFabrica = inject(ComentarioFabrica);

  readonly categorias = signal<Categoria[]>([]);
  readonly temas = signal<Tema[]>([]);
  readonly busqueda = signal<Tema[]>([]);
  readonly usuarios = signal<Usuario[]>([]);
  readonly temasModeracion = signal<Tema[]>([]);
  readonly comentariosModeracion = signal<Comentario[]>([]);

  async cargar(): Promise<void> {
    try {
      const [categorias, temas, usuarios] = await Promise.all([
        firstValueFrom(this.api.categorias()),
        firstValueFrom(this.api.temas()),
        firstValueFrom(this.api.usuarios()),
      ]);
      this.categorias.set(categorias);
      this.temas.set(temas.map((tema) => this.temaDe(tema)));
      this.usuarios.set(usuarios.map((usuario) => this.usuarioDe(usuario)));
    } catch {
      this.categorias.set([]);
      this.temas.set([]);
      this.usuarios.set([]);
    }
  }

  async buscar(texto: string, categoriaId?: number): Promise<void> {
    try {
      const temas = await firstValueFrom(this.api.buscarTemas(texto, categoriaId));
      this.busqueda.set(temas.map((tema) => this.temaDe(tema)));
    } catch {
      this.busqueda.set([]);
    }
  }

  async cargarModeracion(): Promise<void> {
    try {
      const [temas, comentarios] = await Promise.all([
        firstValueFrom(this.api.temasModeracion()),
        firstValueFrom(this.api.comentariosModeracion()),
      ]);
      this.temasModeracion.set(temas.map((tema) => this.temaDe(tema)));
      this.comentariosModeracion.set(comentarios.map((comentario) => this.comentarioDe(comentario)));
    } catch {
      this.temasModeracion.set([]);
      this.comentariosModeracion.set([]);
    }
  }

  categoria(id: number): Categoria | undefined {
    return this.categorias().find((categoria) => categoria.id === id);
  }

  usuario(id: number): Usuario | undefined {
    return this.usuarios().find((usuario) => usuario.id === id);
  }

  temasPublicados(texto = '', categoriaId?: number): Tema[] {
    const filtro = texto.trim().toLowerCase();
    return this.temas().filter((tema) => {
      if (tema.estado !== 'PUBLICADO') {
        return false;
      }
      if (categoriaId && tema.categoriaId !== categoriaId) {
        return false;
      }
      if (!filtro) {
        return true;
      }
      return tema.titulo.toLowerCase().includes(filtro) || tema.contenido.toLowerCase().includes(filtro);
    });
  }

  temaPublicado(id: number): Tema | undefined {
    return this.temas().find((tema) => tema.id === id && tema.estado === 'PUBLICADO');
  }

  async obtenerDetalle(id: number): Promise<{ tema: Tema; comentarios: Comentario[] }> {
    const detalle = await firstValueFrom(this.api.detalle(id));
    return {
      tema: this.temaDe(detalle.tema),
      comentarios: detalle.comentarios.map((comentario) => this.comentarioDe(comentario)),
    };
  }

  async crearTema(titulo: string, contenido: string, categoriaId: number, autorId: number): Promise<Tema> {
    const creado = await firstValueFrom(this.api.crearTema({
      titulo: titulo.trim(),
      contenido: contenido.trim(),
      categoriaId,
      autorId,
    }));
    const tema = this.temaDe(creado);
    await this.cargar();
    return tema;
  }

  async crearComentario(contenido: string, temaId: number, autorId: number): Promise<Comentario> {
    const creado = await firstValueFrom(this.api.crearComentario(temaId, {
      contenido: contenido.trim(),
      autorId,
    }));
    return this.comentarioDe(creado);
  }

  async banearTema(id: number, administradorId: number): Promise<boolean> {
    try {
      await firstValueFrom(this.api.banearTema(id, administradorId));
      await Promise.all([this.cargarModeracion(), this.cargar()]);
      return true;
    } catch {
      return false;
    }
  }

  async banearComentario(id: number, administradorId: number): Promise<boolean> {
    try {
      await firstValueFrom(this.api.banearComentario(id, administradorId));
      await Promise.all([this.cargarModeracion(), this.cargar()]);
      return true;
    } catch {
      return false;
    }
  }

  private usuarioDe(respuesta: UsuarioRespuesta): Usuario {
    return this.usuarioFabrica.crear({
      id: respuesta.id,
      nombre: respuesta.nombre,
      correo: respuesta.correo,
      clave: '',
      rol: respuesta.rol,
    });
  }

  private temaDe(respuesta: TemaRespuesta): Tema {
    return this.temaFabrica.crear(respuesta);
  }

  private comentarioDe(respuesta: ComentarioRespuesta): Comentario {
    return this.comentarioFabrica.crear(respuesta);
  }
}
