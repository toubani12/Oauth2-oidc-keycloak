package ma.enset.inventory;

import jakarta.persistence.*;
 import java.math.BigDecimal;
 @Entity
 public class Product {
     @Id private String id;
     private String name;
     private BigDecimal price;
     private int quantity;
     protected Product() {}
     public Product(String id, String name, BigDecimal price, int quantity) {
         this.id=id; this.name=name; this.price=price; this.quantity=quantity;
     }
     public String getId(){return id;}
     public String getName(){return name;}
     public BigDecimal getPrice(){return price;}
     public int getQuantity(){return quantity;}
 }
