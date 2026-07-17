package com.example.api.resourcenote;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ResourceNoteApiTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ResourceNoteRepository repository;

	@BeforeEach
	void clean() {
		repository.deleteAll();
	}

	@Test
	void create_returns201_andIsGettable() throws Exception {
		MvcResult created = mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"First note","content":"hello","status":"ACTIVE"}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id", notNullValue()))
				.andExpect(jsonPath("$.title", is("First note")))
				.andExpect(jsonPath("$.content", is("hello")))
				.andExpect(jsonPath("$.status", is("ACTIVE")))
				.andExpect(jsonPath("$.createdAt", notNullValue()))
				.andExpect(jsonPath("$.updatedAt", notNullValue()))
				.andReturn();

		String id = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.id").toString();

		mockMvc.perform(get("/api/resource-notes/" + id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id", is(Integer.parseInt(id))))
				.andExpect(jsonPath("$.title", is("First note")));
	}

	@Test
	void create_blankOrWhitespaceTitle_returns400() throws Exception {
		mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":""}
								"""))
				.andExpect(status().isBadRequest());

		mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"   "}
								"""))
				.andExpect(status().isBadRequest());
	}

	@Test
	void create_tooLongTitleOrInvalidStatus_returns400() throws Exception {
		String longTitle = "t".repeat(101);
		mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"title\":\"" + longTitle + "\"}"))
				.andExpect(status().isBadRequest());

		mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"ok","status":"UNKNOWN"}
								"""))
				.andExpect(status().isBadRequest());
	}

	@Test
	void get_put_delete_missingId_returns404() throws Exception {
		mockMvc.perform(get("/api/resource-notes/999999"))
				.andExpect(status().isNotFound());

		mockMvc.perform(put("/api/resource-notes/999999")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"x","content":"y","status":"ACTIVE"}
								"""))
				.andExpect(status().isNotFound());

		mockMvc.perform(delete("/api/resource-notes/999999"))
				.andExpect(status().isNotFound());
	}

	@Test
	void list_filtersByStatus() throws Exception {
		mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"active-one","status":"ACTIVE"}
								"""))
				.andExpect(status().isCreated());

		mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"archived-one","status":"ARCHIVED"}
								"""))
				.andExpect(status().isCreated());

		mockMvc.perform(get("/api/resource-notes"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)));

		mockMvc.perform(get("/api/resource-notes").param("status", "ACTIVE"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].title", is("active-one")));

		mockMvc.perform(get("/api/resource-notes").param("status", "ARCHIVED"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].title", is("archived-one")));
	}

	@Test
	void update_success() throws Exception {
		MvcResult created = mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"before","content":"c1","status":"ACTIVE"}
								"""))
				.andExpect(status().isCreated())
				.andReturn();

		String id = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.id").toString();

		mockMvc.perform(put("/api/resource-notes/" + id)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"after","content":"c2","status":"ARCHIVED"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.title", is("after")))
				.andExpect(jsonPath("$.content", is("c2")))
				.andExpect(jsonPath("$.status", is("ARCHIVED")));
	}

	@Test
	void delete_thenGet404() throws Exception {
		MvcResult created = mockMvc.perform(post("/api/resource-notes")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"to-delete"}
								"""))
				.andExpect(status().isCreated())
				.andReturn();

		String id = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.id").toString();

		mockMvc.perform(delete("/api/resource-notes/" + id))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/resource-notes/" + id))
				.andExpect(status().isNotFound());
	}
}
