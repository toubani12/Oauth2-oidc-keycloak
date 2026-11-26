package ma.enset.inventory;

import java.util.List;
 import org.springframework.beans.factory.annotation.Value;
 import org.springframework.context.annotation.*;
 import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
 import org.springframework.security.config.annotation.web.builders.HttpSecurity;
 import org.springframework.security.config.http.SessionCreationPolicy;
 import org.springframework.security.web.SecurityFilterChain;
 import org.springframework.web.cors.*;
 @Configuration
 @EnableMethodSecurity
 public class SecurityConfig {
     @Bean SecurityFilterChain api(HttpSecurity http, RealmRoleConverter roles) throws Exception {
         return http.cors(c -> {}).csrf(c -> c.disable())
             .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
             .authorizeHttpRequests(a -> a.anyRequest().authenticated())
             .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(roles)))
             .build();
     }
     @Bean CorsConfigurationSource corsConfigurationSource(@Value("${lab.frontend-origin}") String origin) {
         CorsConfiguration c = new CorsConfiguration();
         c.setAllowedOrigins(List.of(origin));
         c.setAllowedMethods(List.of("GET", "OPTIONS"));
         c.setAllowedHeaders(List.of("Authorization", "Content-Type"));
         UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
         source.registerCorsConfiguration("/api/**", c);
         return source;
     }
 }
