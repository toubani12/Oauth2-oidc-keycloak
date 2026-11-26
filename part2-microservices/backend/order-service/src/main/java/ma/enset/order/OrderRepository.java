package ma.enset.order;

import org.springframework.data.jpa.repository.JpaRepository;
 public interface OrderRepository extends JpaRepository<PurchaseOrder,String> {}
