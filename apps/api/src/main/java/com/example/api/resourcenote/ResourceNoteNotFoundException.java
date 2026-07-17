package com.example.api.resourcenote;

public class ResourceNoteNotFoundException extends RuntimeException {

	public ResourceNoteNotFoundException(Long id) {
		super("Resource note not found: " + id);
	}
}
