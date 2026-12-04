import { TestBed } from '@angular/core/testing';

import { ForoDatos } from '../datos/foro-datos';
import { Sesion } from './sesion';

describe('Sesion', () => {
  let sesion: Sesion;
  let foro: ForoDatos;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    sesion = TestBed.inject(Sesion);
    foro = TestBed.inject(ForoDatos);
  });

  it('inicia y cierra sesion', () => {
    expect(sesion.ingresar('ana@nexo.cl', 'mala')).toBeNull();
    expect(sesion.actual()).toBeNull();
    expect(sesion.ingresar('ana@nexo.cl', 'Ana1234!')?.nombre).toBe('Ana Riquelme');
    expect(sesion.esAdministrador()).toBeFalse();
    sesion.cerrar();
    expect(sesion.actual()).toBeNull();
  });

  it('reconoce al administrador', () => {
    sesion.ingresar('admin@nexo.cl', 'Admin123!');
    expect(sesion.esAdministrador()).toBeTrue();
  });

  it('registra una cuenta nueva y rechaza un correo repetido', () => {
    expect(sesion.registrar('Ana', 'ana@nexo.cl', 'Ana1234!')).toBe('Ya existe un usuario con ese correo.');
    expect(sesion.registrar('Nueva', 'nueva@nexo.cl', 'Nueva123!')).toBeNull();
    expect(sesion.actual()?.correo).toBe('nueva@nexo.cl');
  });

  it('recupera la clave de una cuenta existente', () => {
    expect(sesion.recuperar('nadie@nexo.cl', 'Nueva123!')).toBe('No hay una cuenta con ese correo.');
    expect(sesion.recuperar('ana@nexo.cl', 'Nueva123!')).toBeNull();
    expect(foro.usuarioPorCorreo('ana@nexo.cl')?.clave).toBe('Nueva123!');
  });

  it('actualiza el perfil solo con una sesion abierta y un correo libre', () => {
    expect(sesion.actualizarPerfil('Ana', 'ana@nexo.cl')).toBe('Debes iniciar sesion.');

    sesion.ingresar('ana@nexo.cl', 'Ana1234!');
    expect(sesion.actualizarPerfil('Ana', 'admin@nexo.cl')).toBe('Ya existe un usuario con ese correo.');
    expect(sesion.actualizarPerfil('Ana Editada', 'ana@nexo.cl', 'Otra123!')).toBeNull();
    expect(sesion.actual()?.nombre).toBe('Ana Editada');
    expect(sesion.actual()?.clave).toBe('Otra123!');
  });
});
