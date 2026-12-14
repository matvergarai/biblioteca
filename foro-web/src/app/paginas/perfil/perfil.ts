import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Sesion } from '../../servicios/sesion';
import { claveSegura, clavesIguales } from '../../validacion/clave';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule],
  templateUrl: './perfil.html',
})
export class Perfil {
  readonly sesion = inject(Sesion);
  readonly mensaje = signal('');
  readonly listo = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      nombre: [this.sesion.actual()?.nombre ?? '', [Validators.required, Validators.maxLength(120)]],
      correo: [this.sesion.actual()?.correo ?? '', [Validators.required, Validators.email, Validators.maxLength(150)]],
      clave: ['', claveSegura()],
      confirmar: [''],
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
    const { nombre, correo, clave } = this.form.getRawValue();
    const error = await this.sesion.actualizarPerfil(nombre, correo, clave);
    if (error) {
      this.mensaje.set(error);
      return;
    }
    this.listo.set(true);
    this.form.controls.clave.reset('');
    this.form.controls.confirmar.reset('');
  }
}
