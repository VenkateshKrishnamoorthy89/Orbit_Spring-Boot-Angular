package dev.app;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.*;

@Entity
class Task {
    @Id @GeneratedValue public Long id;
    @JsonIgnore public String username;
    @NotBlank @Size(max=90) public String title;
    @NotBlank @Size(max=32) public String category;
    @NotNull public LocalDate eventDate;
    @NotNull @Pattern(regexp="To do|In progress|Done") public String status;
    @NotNull @Pattern(regexp="High|Medium|Low") public String priority;
    @Size(max=1000) public String notes;
}

interface Tasks extends JpaRepository<Task,Long> {
    List<Task> findByUsernameOrderByEventDateAscIdAsc(String username);
    Optional<Task> findByIdAndUsername(Long id, String username);
}

@RestController
@RequestMapping("/api/items")
public class TaskController {
    private final Tasks items;

    TaskController(Tasks items) {
        this.items = items;
    }

    @GetMapping
    List<Task> list(Principal user) {
        return items.findByUsernameOrderByEventDateAscIdAsc(user.getName());
    }

    private Task owned(Long id, Principal user) {
        return items.findByIdAndUsername(id, user.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    Task create(@Valid @RequestBody Task input, Principal user) {
        input.id = null;
        input.username = user.getName();
        return items.save(input);
    }

    @PutMapping("/{id}")
    @Transactional
    Task update(@PathVariable Long id, @Valid @RequestBody Task input, Principal user) {
        Task current = owned(id, user);
        current.title = input.title;
        current.category = input.category;
        current.eventDate = input.eventDate;
        current.priority = input.priority;
        current.status = input.status;
        current.notes = input.notes;
        return current;
    }

    @DeleteMapping("/{id}")
    @Transactional
    void delete(@PathVariable Long id, Principal user) {
        items.delete(owned(id, user));
    }
}
