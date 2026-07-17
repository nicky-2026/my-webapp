package com.example.api.resourcenote;

import java.time.Instant;

public class ResourceNoteResponse {

	private Long id;
	private String title;
	private String content;
	private ResourceNoteStatus status;
	private Instant createdAt;
	private Instant updatedAt;

	public ResourceNoteResponse() {
	}

	public ResourceNoteResponse(
			Long id,
			String title,
			String content,
			ResourceNoteStatus status,
			Instant createdAt,
			Instant updatedAt) {
		this.id = id;
		this.title = title;
		this.content = content;
		this.status = status;
		this.createdAt = createdAt;
		this.updatedAt = updatedAt;
	}

	public static ResourceNoteResponse from(ResourceNote note) {
		return new ResourceNoteResponse(
				note.getId(),
				note.getTitle(),
				note.getContent(),
				note.getStatus(),
				note.getCreatedAt(),
				note.getUpdatedAt());
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getTitle() {
		return title;
	}

	public void setTitle(String title) {
		this.title = title;
	}

	public String getContent() {
		return content;
	}

	public void setContent(String content) {
		this.content = content;
	}

	public ResourceNoteStatus getStatus() {
		return status;
	}

	public void setStatus(ResourceNoteStatus status) {
		this.status = status;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public void setCreatedAt(Instant createdAt) {
		this.createdAt = createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	public void setUpdatedAt(Instant updatedAt) {
		this.updatedAt = updatedAt;
	}
}
