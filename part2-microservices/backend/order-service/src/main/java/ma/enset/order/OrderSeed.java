package ma.enset.order;

import java.math.BigDecimal;
 import java.time.LocalDate;
 import java.util.List;
 import org.springframework.boot.CommandLineRunner;
 import org.springframework.context.annotation.*;
 @Configuration
 public class OrderSeed {
     @Bean CommandLineRunner seed(OrderRepository repo){return args -> repo.saveAll(List.of(
         new PurchaseOrder("O01",LocalDate.now(),"PENDING",List.of(new OrderItem("P01",2,new BigDecimal("1450")))),
         new PurchaseOrder("O02",LocalDate.now(),"CONFIRMED",List.of(new OrderItem("P02",1,new BigDecimal("280")),new OrderItem("P03",2,new BigDecimal("460"))))));}
 }
