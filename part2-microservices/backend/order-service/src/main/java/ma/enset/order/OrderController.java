package ma.enset.order;

import java.math.BigDecimal;
 import java.time.LocalDate;
 import java.util.List;
 import org.springframework.http.HttpStatus;
 import org.springframework.security.access.prepost.PreAuthorize;
 import org.springframework.transaction.annotation.Transactional;
 import org.springframework.web.bind.annotation.*;
 import org.springframework.web.server.ResponseStatusException;
 @RestController @RequestMapping("/api/orders") @PreAuthorize("hasRole('USER')")
 public class OrderController {
     private final OrderRepository orders;
     private final InventoryClient inventory;
     public OrderController(OrderRepository orders,InventoryClient inventory){this.orders=orders;this.inventory=inventory;}
     record Summary(String id,LocalDate date,String state) {}
     record Line(String productId,String name,int quantity,BigDecimal unitPrice,BigDecimal total) {}
     record Details(String id,LocalDate date,String state,List<Line> items,BigDecimal total) {}
     @GetMapping @Transactional(readOnly=true)
     public List<Summary> list(){return orders.findAll().stream().map(o->new Summary(o.getId(),o.getOrderDate(),o.getState())).toList();}
     @GetMapping("/{id}") @Transactional(readOnly=true)
     public Details detail(@PathVariable String id){
         var order=orders.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Order not found"));
         List<Line> items=order.getItems().stream().map(i->{
             var product=inventory.find(i.getProductId());
             return new Line(i.getProductId(),product.name(),i.getQuantity(),i.getUnitPrice(),i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity())));
         }).toList();
         return new Details(order.getId(),order.getOrderDate(),order.getState(),items,items.stream().map(Line::total).reduce(BigDecimal.ZERO,BigDecimal::add));
     }
 }
