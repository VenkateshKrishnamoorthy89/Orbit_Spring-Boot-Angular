package dev.app;

import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.security.Principal;
import java.util.Map;
import java.util.Optional;

@SpringBootApplication
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }

    @Bean
    BCryptPasswordEncoder encoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService users(Accounts accounts) {
        return name -> accounts.findByUsername(name)
            .map(a -> User.withUsername(a.username).password(a.hash).roles("USER").build())
            .orElseThrow(() -> new UsernameNotFoundException("Unknown account"));
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/session", "/api/register").permitAll()
                .requestMatchers("/api/**").authenticated().anyRequest().permitAll())
            .exceptionHandling(e -> e.authenticationEntryPoint((r,s,x) -> s.setStatus(401)))
            .formLogin(f -> f.loginProcessingUrl("/login")
                .successHandler((r,s,a) -> s.setStatus(204))
                .failureHandler((r,s,x) -> s.setStatus(401)).permitAll())
            .logout(l -> l.logoutSuccessHandler((r,s,a) -> s.setStatus(204)))
            .build();
    }
}

@Entity
class Account {
    @Id @GeneratedValue Long id;
    @Column(unique=true) String username;
    String hash;
}

interface Accounts extends JpaRepository<Account, Long> {
    Optional<Account> findByUsername(String username);
}

@RestController
class Sessions {
    private final Accounts accounts;
    private final BCryptPasswordEncoder encoder;

    Sessions(Accounts accounts, BCryptPasswordEncoder encoder) {
        this.accounts = accounts;
        this.encoder = encoder;
    }

    record Signup(@NotNull @Pattern(regexp="[a-zA-Z0-9_-]{3,40}") String username,
                  @NotBlank @Size(min=8,max=64) String password) {}

    @GetMapping("/api/session")
    Map<String,String> session(Principal principal, CsrfToken token) {
        return Map.of("user", principal == null ? "" : principal.getName(), "token", token.getToken());
    }

    @PostMapping("/api/register")
    void register(@Valid @RequestBody Signup input) {
        if (input.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        Account account = new Account();
        account.username = input.username();
        account.hash = encoder.encode(input.password());
        accounts.saveAndFlush(account);
    }

    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void duplicate() {}
}
