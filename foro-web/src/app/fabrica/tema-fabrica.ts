import { Injectable } from '@angular/core';

import { EstadoPublicacion, Tema } from '../modelos/foro.model';
import { Fabrica } from './fabrica';

export interface TemaDatos {
  id: number;
  titulo: string;
  contenido: string;
  categoriaId: number;
  autorId: number;
  fechaCreacion?: string | number[];
  estado?: EstadoPublicacion;
  categoriaNombre?: string;
  autorNombre?: string;
}

export function fechaDesdeApi(valor?: string | number[]): string {
  if (typeof valor === 'string' && valor.includes('T')) {
    return valor;
  }
  if (Array.isArray(valor) && valor.length >= 3) {
    const [anio, mes, dia, hora = 0, minuto = 0, segundo = 0] = valor;
    return new Date(anio, mes - 1, dia, hora, minuto, Math.floor(segundo)).toISOString();
  }
  return new Date().toISOString();
}

@Injectable({ providedIn: 'root' })
export class TemaFabrica extends Fabrica<Tema, TemaDatos> {
  protected override nuevaInstancia(): Tema {
    return {
      id: 0,
      titulo: '',
      contenido: '',
      fechaCreacion: '',
      estado: 'PUBLICADO',
      categoriaId: 0,
      autorId: 0,
    };
  }

  protected override completar(tema: Tema, datos: TemaDatos): void {
    tema.id = datos.id;
    tema.titulo = datos.titulo.trim();
    tema.contenido = datos.contenido.trim();
    tema.categoriaId = datos.categoriaId;
    tema.autorId = datos.autorId;
    tema.fechaCreacion = fechaDesdeApi(datos.fechaCreacion);
    tema.estado = datos.estado ?? 'PUBLICADO';
    tema.categoriaNombre = datos.categoriaNombre;
    tema.autorNombre = datos.autorNombre;
  }
}
