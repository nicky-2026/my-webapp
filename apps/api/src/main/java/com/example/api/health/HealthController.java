package com.example.api.health;

import java.time.Instant;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class HealthController {

	private final JdbcTemplate jdbcTemplate;

	public HealthController(DataSource dataSource) {
		this.jdbcTemplate = new JdbcTemplate(dataSource);
	}

	@GetMapping("/health")
	public Map<String, Object> health() {
		Integer one = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
		String schemaBootstrap = jdbcTemplate.query(
				"SELECT meta_value FROM app_meta WHERE meta_key = ?",
				rs -> rs.next() ? rs.getString(1) : null,
				"schema_bootstrap");

		return Map.of(
				"status", "UP",
				"service", "api",
				"db", one != null && one == 1 ? "UP" : "DOWN",
				"schemaBootstrap", schemaBootstrap == null ? "missing" : schemaBootstrap,
				"timestamp", Instant.now().toString());
	}
}
