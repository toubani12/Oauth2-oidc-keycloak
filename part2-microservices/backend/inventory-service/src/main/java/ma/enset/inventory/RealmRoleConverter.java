package ma.enset.inventory;

import java.util.*;
 import org.springframework.core.convert.converter.Converter;
 import org.springframework.security.authentication.AbstractAuthenticationToken;
 import org.springframework.security.core.GrantedAuthority;
 import org.springframework.security.core.authority.SimpleGrantedAuthority;
 import org.springframework.security.oauth2.jwt.Jwt;
 import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
 import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
 import org.springframework.stereotype.Component;
 @Component
 public class RealmRoleConverter implements Converter<Jwt, AbstractAuthenticationToken> {
     private final JwtGrantedAuthoritiesConverter scopes = new JwtGrantedAuthoritiesConverter();
     @Override public AbstractAuthenticationToken convert(Jwt jwt) {
         Set<GrantedAuthority> authorities = new HashSet<>(scopes.convert(jwt));
         Map<String,Object> access = jwt.getClaimAsMap("realm_access");
         if (access != null && access.get("roles") instanceof Collection<?> roles) {
             for (Object role : roles) if (role instanceof String name && Set.of("USER","ADMIN").contains(name))
                 authorities.add(new SimpleGrantedAuthority("ROLE_" + name));
         }
         String username = jwt.getClaimAsString("preferred_username");
         return new JwtAuthenticationToken(jwt, authorities, username == null ? jwt.getSubject() : username);
     }
 }
