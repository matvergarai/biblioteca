import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { UsuarioFabrica } from '../fabrica/usuario-fabrica';
import { Usuario } from '../modelos/foro.model';
import { ForoApi, UsuarioRespuesta } from './foro-api';

export const CLAVE_SESION = 'nexo-sesion';

export function mensajeHttp(error: unknown, porDefecto: string): string {
  if (typeof error === 'object' && error !== null && 'error' in error) {
    const cuerpo = (error as { error?: { mensaje?: string } }).error;
    if (typeof cuerpo?.mensaje === 'string' && cuerpo.mensaje.length > 0) {
      return cuerpo.mensaje;
    }
  }
  return porDefecto;
}

@Injectable({ providedIn: 'root' })
export class Sesion {
  private readonly api = inject(ForoApi);
  private readonly usuarioFabrica = inject(UsuarioFabrica);
  private readonly usuario = signal<Usuario | null>(this.leer());

  readonly actual = computed(() => this.usuario());
  readonly esAdministrador = computed(() => this.actual()?.rol === 'ADMINISTRADOR');

  async ingresar(correo: string, clave: string): Promise<Usuario | null> {
    try {
      const respuesta = await firstValueFrom(this.api.login(correo.trim().toLowerCase(), clave));
      const usuario = this.armar(respuesta);
      this.guardar(usuario);
      return usuario;
    } catch {
      return null;
    }
  }

  async registrar(nombre: string, correo: string, clave: string): Promise<string | null> {
    try {
      const respuesta = await firstValueFrom(this.api.crearUsuario({
        nombre: nombre.trim(),
        correo: correo.trim().toLowerCase(),
        clave,
        rol: 'USUARIO',
      }));
      this.guardar(this.armar(respuesta));
      return null;
    } catch (error) {
      return mensajeHttp(error, 'No se pudo crear la cuenta.');
    }
  }

  async recuperar(correo: string, clave: string): Promise<string | null> {
    try {
      const usuarios = await firstValueFrom(this.api.usuarios());
      const encontrado = usuarios.find((usuario) => usuario.correo.toLowerCase() === correo.trim().toLowerCase());
      if (!encontrado) {
        return 'No hay una cuenta con ese correo.';
      }
      await firstValueFrom(this.api.actualizarUsuario(encontrado.id, {
        nombre: encontrado.nombre,
        correo: encontrado.correo,
        clave,
        rol: encontrado.rol,
      }));
      return null;
    } catch (error) {
      return mensajeHttp(error, 'No se pudo actualizar la clave.');
    }
  }

  async actualizarPerfil(nombre: string, correo: string, clave = ''): Promise<string | null> {
    const actual = this.usuario();
    if (!actual) {
      return 'Debes iniciar sesion.';
    }
    try {
      const respuesta = await firstValueFrom(this.api.actualizarUsuario(actual.id, {
        nombre: nombre.trim(),
        correo: correo.trim().toLowerCase(),
        rol: actual.rol,
        ...(clave ? { clave } : {}),
      }));
      this.guardar(this.armar(respuesta));
      return null;
    } catch (error) {
      return mensajeHttp(error, 'No se pudo actualizar el perfil.');
    }
  }

  cerrar(): void {
    this.usuario.set(null);
    sessionStorage.removeItem(CLAVE_SESION);
  }

  private armar(respuesta: UsuarioRespuesta): Usuario {
    return this.usuarioFabrica.crear({
      id: respuesta.id,
      nombre: respuesta.nombre,
      correo: respuesta.correo,
      clave: '',
      rol: respuesta.rol,
    });
  }

  private guardar(usuario: Usuario): void {
    this.usuario.set(usuario);
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
  }

  private leer(): Usuario | null {
    const guardado = sessionStorage.getItem(CLAVE_SESION);
    if (!guardado) {
      return null;
    }
    try {
      return JSON.parse(guardado) as Usuario;
    } catch {
      sessionStorage.removeItem(CLAVE_SESION);
      return null;
    }
  }
}
