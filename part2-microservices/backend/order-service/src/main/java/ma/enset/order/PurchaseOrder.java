package ma.enset.order;

import jakarta.persistence.*;
 import java.time.LocalDate;
 import java.util.*;
 @Entity @Table(name="purchase_orders")
 public class PurchaseOrder {
     @Id private String id;
     private LocalDate orderDate;
     private String state;
     @ElementCollection @CollectionTable(name="order_items",joinColumns=@JoinColumn(name="order_id"))
     private List<OrderItem> items = new ArrayList<>();
     protected PurchaseOrder() {}
     public PurchaseOrder(String id, LocalDate date, String state, List<OrderItem> items){
         this.id=id; this.orderDate=date; this.state=state; this.items.addAll(items);
     }
     public String getId(){return id;}
     public LocalDate getOrderDate(){return orderDate;}
     public String getState(){return state;}
     public List<OrderItem> getItems(){return items;}
 }
