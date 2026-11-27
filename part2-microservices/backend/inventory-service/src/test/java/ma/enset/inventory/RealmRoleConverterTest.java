package ma.enset.inventory;
 import org.junit.jupiter.api.Test;
 import org.springframework.security.oauth2.jwt.Jwt;
 import java.util.*;
 import static org.assertj.core.api.Assertions.assertThat;
 class RealmRoleConverterTest {
   @Test void readsOnlyLabRoles() {
     Jwt token = Jwt.withTokenValue("test").header("alg","RS256").subject("demo")
       .claim("realm_access",Map.of("roles",List.of("USER","ADMIN","offline_access"))).build();
     var auth = new RealmRoleConverter().convert(token);
     assertThat(auth.getAuthorities()).extracting(a -> a.getAuthority()).containsExactlyInAnyOrder("ROLE_USER","ROLE_ADMIN");
   }
   @Test void handlesMissingRoles() {
     Jwt token = Jwt.withTokenValue("test").header("alg","RS256").subject("demo").build();
     assertThat(new RealmRoleConverter().convert(token).getAuthorities()).isEmpty();
   }
 }
