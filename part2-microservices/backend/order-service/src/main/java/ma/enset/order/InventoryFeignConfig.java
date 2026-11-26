package ma.enset.order;

import feign.RequestInterceptor;
 import org.springframework.context.annotation.Bean;
 import org.springframework.security.core.context.SecurityContextHolder;
 import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
 // Feign-specific configuration, not registered globally.
 public class InventoryFeignConfig {
     @Bean RequestInterceptor propagateAccessToken(){return request -> {
         var auth=SecurityContextHolder.getContext().getAuthentication();
         if (!(auth instanceof JwtAuthenticationToken jwt)) throw new IllegalStateException("JWT required for inventory call");
         request.header("Authorization","Bearer " + jwt.getToken().getTokenValue());
     };}
 }
