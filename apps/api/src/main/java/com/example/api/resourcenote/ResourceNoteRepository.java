package com.example.api.resourcenote;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResourceNoteRepository extends JpaRepository<ResourceNote, Long> {

	List<ResourceNote> findByStatus(ResourceNoteStatus status, Pageable pageable);
}
