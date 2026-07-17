package com.example.api.resourcenote;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/resource-notes")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class ResourceNoteController {

	private final ResourceNoteService service;

	public ResourceNoteController(ResourceNoteService service) {
		this.service = service;
	}

	@GetMapping
	public List<ResourceNoteResponse> list(
			@RequestParam(value = "status", required = false) ResourceNoteStatus status) {
		return service.list(status);
	}

	@GetMapping("/{id}")
	public ResourceNoteResponse get(@PathVariable("id") Long id) {
		return service.get(id);
	}

	@PostMapping
	public ResponseEntity<ResourceNoteResponse> create(@Valid @RequestBody ResourceNoteRequest request) {
		ResourceNoteResponse created = service.create(request);
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@PutMapping("/{id}")
	public ResourceNoteResponse update(
			@PathVariable("id") Long id, @Valid @RequestBody ResourceNoteRequest request) {
		return service.update(id, request);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable("id") Long id) {
		service.delete(id);
		return ResponseEntity.noContent().build();
	}
}
