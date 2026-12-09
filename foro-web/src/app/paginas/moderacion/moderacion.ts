import { Component, inject, OnInit } from '@angular/core';

import { ForoDatos } from '../../datos/foro-datos';
import { Sesion } from '../../servicios/sesion';

@Component({
  selector: 'app-moderacion',
  imports: [],
  templateUrl: './moderacion.html',
})
export class Moderacion implements OnInit {
  readonly foro = inject(ForoDatos);
  private readonly sesion = inject(Sesion);

  ngOnInit(): void {
    void this.foro.cargarModeracion();
  }

  nombreAutor(id: number): string {
    return this.foro.usuario(id)?.nombre ?? 'Usuario';
  }

  banearTema(id: number): void {
    const admin = this.sesion.actual();
    if (!admin) {
      return;
    }
    void this.foro.banearTema(id, admin.id);
  }

  banearComentario(id: number): void {
    const admin = this.sesion.actual();
    if (!admin) {
      return;
    }
    void this.foro.banearComentario(id, admin.id);
  }
}
