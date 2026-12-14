import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Sesion } from '../../servicios/sesion';
import { claveSegura, clavesIguales } from '../../validacion/clave';

@Component({
  selector: 'app-recuperar',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './recuperar.html',
})
export class Recuperar {
  private readonly sesion = inject(Sesion);
  readonly mensaje = signal('');
  readonly listo = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      correo: ['', [Validators.required, Validators.email]],
      clave: ['', [Validators.required, claveSegura()]],
      confirmar: ['', Validators.required],
    },
    { validators: clavesIguales('clave', 'confirmar') },
  );

  async enviar(): Promise<void> {
    this.mensaje.set('');
    this.listo.set(false);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { correo, clave } = this.form.getRawValue();
    const error = await this.sesion.recuperar(correo, clave);
    if (error) {
      this.mensaje.set(error);
      return;
    }
    this.listo.set(true);
    this.form.reset();
  }
}
