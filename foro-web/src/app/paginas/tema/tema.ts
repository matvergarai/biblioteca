import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ForoDatos } from '../../datos/foro-datos';
import { Comentario, Tema } from '../../modelos/foro.model';
import { Sesion } from '../../servicios/sesion';

@Component({
  selector: 'app-tema',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  templateUrl: './tema.html',
})
export class TemaDetalle {
  readonly foro = inject(ForoDatos);
  readonly sesion = inject(Sesion);
  private readonly idActual = signal(0);
  private readonly actual = signal<Tema | null>(null);
  private readonly comentariosLista = signal<Comentario[]>([]);
  readonly mensaje = signal('');

  readonly form = inject(FormBuilder).nonNullable.group({
    contenido: ['', [Validators.required, Validators.maxLength(2000)]],
  });

  constructor() {
    inject(ActivatedRoute).paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      this.idActual.set(Number.isNaN(id) ? 0 : id);
      void this.leer(this.idActual());
    });
  }

  tema() {
    return this.actual();
  }

  comentarios() {
    return this.comentariosLista();
  }

  nombreAutor(id: number): string {
    return this.foro.usuario(id)?.nombre ?? 'Usuario';
  }

  nombreCategoria(id: number): string {
    return this.foro.categoria(id)?.nombre ?? 'General';
  }

  async comentar(): Promise<void> {
    this.mensaje.set('');
    const tema = this.tema();
    const autor = this.sesion.actual();
    if (!tema || !autor) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    await this.foro.crearComentario(this.form.controls.contenido.getRawValue(), tema.id, autor.id);
    this.form.reset();
    await this.leer(tema.id);
    this.mensaje.set('Comentario publicado.');
  }

  private async leer(id: number): Promise<void> {
    if (!id) {
      this.actual.set(null);
      this.comentariosLista.set([]);
      return;
    }
    try {
      const detalle = await this.foro.obtenerDetalle(id);
      if (this.idActual() !== id) {
        return;
      }
      this.actual.set(detalle.tema);
      this.comentariosLista.set(detalle.comentarios);
    } catch {
      if (this.idActual() !== id) {
        return;
      }
      this.actual.set(null);
      this.comentariosLista.set([]);
    }
  }
}
