package com.example.api.resourcenote;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ResourceNoteRequest {

	@NotBlank
	@Size(max = 100)
	private String title;

	@Size(max = 2000)
	private String content;

	private ResourceNoteStatus status;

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
}
