package com.foro.usuarios.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.foro.usuarios.model.Rol;
import com.foro.usuarios.repository.UsuarioRepository;
import com.foro.usuarios.service.UsuarioService;
import com.foro.usuarios.web.dto.UsuarioRequest;

@Configuration
public class DatosIniciales {

	@Bean
	ApplicationRunner usuariosIniciales(UsuarioRepository usuarioRepository, UsuarioService usuarioService) {
		return args -> {
			crearSiFalta(usuarioRepository, usuarioService,
					"Administrador Nexo", "admin@nexo.cl", "Admin123!", Rol.ADMINISTRADOR);
			crearSiFalta(usuarioRepository, usuarioService,
					"Ana Riquelme", "ana@nexo.cl", "Ana1234!", Rol.USUARIO);
		};
	}

	private void crearSiFalta(
			UsuarioRepository usuarioRepository,
			UsuarioService usuarioService,
			String nombre,
			String correo,
			String clave,
			Rol rol) {
		if (usuarioRepository.findByCorreo(correo).isPresent()) {
			return;
		}
		usuarioService.crear(new UsuarioRequest(nombre, correo, clave, rol));
	}

}
