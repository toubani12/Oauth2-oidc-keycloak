package ma.enset.inventory;

import org.springframework.http.HttpStatus;
 import org.springframework.security.access.prepost.PreAuthorize;
 import org.springframework.web.bind.annotation.*;
 import org.springframework.web.server.ResponseStatusException;
 import java.util.List;
 @RestController @RequestMapping("/api/products")
 public class ProductController {
     private final ProductRepository repository;
     public ProductController(ProductRepository repository){this.repository=repository;}
     @GetMapping @PreAuthorize("hasRole('ADMIN')")
     public List<Product> list(){return repository.findAll();}
     @GetMapping("/{id}") @PreAuthorize("hasAnyRole('USER','ADMIN')")
     public Product detail(@PathVariable String id){return repository.findById(id)
         .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found"));}
 }
