import { FormControl, FormGroup } from '@angular/forms';

import { claveSegura, clavesIguales } from './clave';

describe('clave', () => {
  const validar = claveSegura();

  it('acepta una clave vacia para que el perfil pueda dejarla igual', () => {
    expect(validar(new FormControl(''))).toBeNull();
    expect(validar(new FormControl(null))).toBeNull();
  });

  it('rechaza una clave corta, larga, sin letras, sin numeros o sin caracter especial', () => {
    expect(validar(new FormControl('abc'))).toEqual(jasmine.objectContaining({ minimo: true, numeros: true, especial: true }));
    expect(validar(new FormControl(`${'a'.repeat(73)}1!`))?.['maximo']).toBeTrue();
    expect(validar(new FormControl('12345678!'))?.['letras']).toBeTrue();
    expect(validar(new FormControl('Abcdefgh!'))?.['numeros']).toBeTrue();
    expect(validar(new FormControl('Abcdefg1'))?.['especial']).toBeTrue();
  });

  it('acepta una clave que cumple las cuatro reglas', () => {
    expect(validar(new FormControl('Ana1234!'))).toBeNull();
  });

  it('compara la clave con su confirmacion', () => {
    const distintas = new FormGroup(
      { clave: new FormControl('Ana1234!'), confirmar: new FormControl('Otra123!') },
      { validators: clavesIguales('clave', 'confirmar') },
    );
    const iguales = new FormGroup(
      { clave: new FormControl('Ana1234!'), confirmar: new FormControl('Ana1234!') },
      { validators: clavesIguales('clave', 'confirmar') },
    );
    const vacia = new FormGroup(
      { clave: new FormControl('Ana1234!'), confirmar: new FormControl('') },
      { validators: clavesIguales('clave', 'confirmar') },
    );

    expect(distintas.hasError('distintas')).toBeTrue();
    expect(iguales.hasError('distintas')).toBeFalse();
    expect(vacia.hasError('distintas')).toBeFalse();
  });
});
