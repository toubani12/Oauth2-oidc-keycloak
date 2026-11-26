package ma.enset.order;

import java.math.BigDecimal;
 import org.springframework.cloud.openfeign.FeignClient;
 import org.springframework.web.bind.annotation.*;
 @FeignClient(name="inventory",url="${lab.inventory-url}",configuration=InventoryFeignConfig.class)
 public interface InventoryClient {
     @GetMapping("/api/products/{id}") ProductView find(@PathVariable("id") String id);
     record ProductView(String id,String name,BigDecimal price,int quantity) {}
 }
