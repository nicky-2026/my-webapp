package com.example.api.resourcenote;

import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ResourceNoteService {

	private static final int LIST_LIMIT = 100;

	private final ResourceNoteRepository repository;

	public ResourceNoteService(ResourceNoteRepository repository) {
		this.repository = repository;
	}

	@Transactional(readOnly = true)
	public List<ResourceNoteResponse> list(ResourceNoteStatus status) {
		PageRequest pageable = PageRequest.of(0, LIST_LIMIT);
		List<ResourceNote> notes = status == null
				? repository.findAll(pageable).getContent()
				: repository.findByStatus(status, pageable);
		return notes.stream().map(ResourceNoteResponse::from).toList();
	}

	@Transactional(readOnly = true)
	public ResourceNoteResponse get(Long id) {
		return ResourceNoteResponse.from(findOrThrow(id));
	}

	@Transactional
	public ResourceNoteResponse create(ResourceNoteRequest request) {
		Instant now = Instant.now();
		ResourceNote note = new ResourceNote();
		note.setTitle(request.getTitle().trim());
		note.setContent(normalizeContent(request.getContent()));
		note.setStatus(request.getStatus() == null ? ResourceNoteStatus.ACTIVE : request.getStatus());
		note.setCreatedAt(now);
		note.setUpdatedAt(now);
		return ResourceNoteResponse.from(repository.save(note));
	}

	@Transactional
	public ResourceNoteResponse update(Long id, ResourceNoteRequest request) {
		ResourceNote note = findOrThrow(id);
		note.setTitle(request.getTitle().trim());
		note.setContent(normalizeContent(request.getContent()));
		note.setStatus(request.getStatus() == null ? ResourceNoteStatus.ACTIVE : request.getStatus());
		note.setUpdatedAt(Instant.now());
		return ResourceNoteResponse.from(repository.save(note));
	}

	@Transactional
	public void delete(Long id) {
		ResourceNote note = findOrThrow(id);
		repository.delete(note);
	}

	private ResourceNote findOrThrow(Long id) {
		return repository.findById(id).orElseThrow(() -> new ResourceNoteNotFoundException(id));
	}

	private static String normalizeContent(String content) {
		return content == null ? "" : content;
	}
}
