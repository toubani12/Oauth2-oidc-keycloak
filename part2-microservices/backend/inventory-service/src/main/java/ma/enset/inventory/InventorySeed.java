package ma.enset.inventory;

import java.math.BigDecimal;
 import java.util.List;
 import org.springframework.boot.CommandLineRunner;
 import org.springframework.context.annotation.*;
 @Configuration
 public class InventorySeed {
     @Bean CommandLineRunner seed(ProductRepository repo) {
         return args -> repo.saveAll(List.of(new Product("P01","Écran",new BigDecimal("1450.00"),12),
             new Product("P02","Clavier",new BigDecimal("280.00"),25),
             new Product("P03","Casque",new BigDecimal("460.00"),18)));
     }
 }
