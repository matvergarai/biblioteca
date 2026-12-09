import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Rol, EstadoPublicacion } from '../modelos/foro.model';

export const URL_USUARIOS = 'http://localhost:8081';
export const URL_PUBLICACIONES = 'http://localhost:8082';
export const URL_MODERACION = 'http://localhost:8083';

export interface UsuarioRespuesta {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
}

export interface CategoriaRespuesta {
  id: number;
  nombre: string;
  descripcion: string;
}

export interface TemaRespuesta {
  id: number;
  titulo: string;
  contenido: string;
  fechaCreacion: string | number[];
  estado: EstadoPublicacion;
  categoriaId: number;
  categoriaNombre?: string;
  autorId: number;
  autorNombre?: string;
}

export interface ComentarioRespuesta {
  id: number;
  contenido: string;
  fechaCreacion: string | number[];
  estado: EstadoPublicacion;
  temaId: number;
  autorId: number;
  autorNombre?: string;
}

export interface TemaDetalleRespuesta {
  tema: TemaRespuesta;
  comentarios: ComentarioRespuesta[];
}

export interface UsuarioCuerpo {
  nombre: string;
  correo: string;
  rol: Rol;
  clave?: string;
}

@Injectable({ providedIn: 'root' })
export class ForoApi {
  private readonly http = inject(HttpClient);

  usuarios(): Observable<UsuarioRespuesta[]> {
    return this.http.get<UsuarioRespuesta[]>(`${URL_USUARIOS}/usuarios`);
  }

  crearUsuario(cuerpo: UsuarioCuerpo & { clave: string }): Observable<UsuarioRespuesta> {
    return this.http.post<UsuarioRespuesta>(`${URL_USUARIOS}/usuarios`, cuerpo);
  }

  actualizarUsuario(id: number, cuerpo: UsuarioCuerpo): Observable<UsuarioRespuesta> {
    return this.http.put<UsuarioRespuesta>(`${URL_USUARIOS}/usuarios/${id}`, cuerpo);
  }

  login(correo: string, clave: string): Observable<UsuarioRespuesta> {
    return this.http.post<UsuarioRespuesta>(`${URL_USUARIOS}/usuarios/login`, { correo, clave });
  }

  categorias(): Observable<CategoriaRespuesta[]> {
    return this.http.get<CategoriaRespuesta[]>(`${URL_PUBLICACIONES}/categorias`);
  }

  temas(): Observable<TemaRespuesta[]> {
    return this.http.get<TemaRespuesta[]>(`${URL_PUBLICACIONES}/temas`);
  }

  buscarTemas(texto: string, categoriaId?: number): Observable<TemaRespuesta[]> {
    let params = new HttpParams().set('texto', texto);
    if (categoriaId) {
      params = params.set('categoriaId', categoriaId);
    }
    return this.http.get<TemaRespuesta[]>(`${URL_PUBLICACIONES}/temas`, { params });
  }

  detalle(id: number): Observable<TemaDetalleRespuesta> {
    return this.http.get<TemaDetalleRespuesta>(`${URL_PUBLICACIONES}/temas/${id}`);
  }

  crearTema(cuerpo: {
    titulo: string;
    contenido: string;
    categoriaId: number;
    autorId: number;
  }): Observable<TemaRespuesta> {
    return this.http.post<TemaRespuesta>(`${URL_PUBLICACIONES}/temas`, cuerpo);
  }

  crearComentario(temaId: number, cuerpo: { contenido: string; autorId: number }): Observable<ComentarioRespuesta> {
    return this.http.post<ComentarioRespuesta>(`${URL_PUBLICACIONES}/temas/${temaId}/comentarios`, cuerpo);
  }

  temasModeracion(): Observable<TemaRespuesta[]> {
    return this.http.get<TemaRespuesta[]>(`${URL_MODERACION}/moderacion/temas`);
  }

  comentariosModeracion(): Observable<ComentarioRespuesta[]> {
    return this.http.get<ComentarioRespuesta[]>(`${URL_MODERACION}/moderacion/comentarios`);
  }

  banearTema(id: number, administradorId: number): Observable<TemaRespuesta> {
    return this.http.put<TemaRespuesta>(`${URL_MODERACION}/moderacion/temas/${id}/banear`, { administradorId });
  }

  banearComentario(id: number, administradorId: number): Observable<ComentarioRespuesta> {
    return this.http.put<ComentarioRespuesta>(`${URL_MODERACION}/moderacion/comentarios/${id}/banear`, { administradorId });
  }
}
