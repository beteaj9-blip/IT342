package com.citu.ura.Repository;

import com.citu.ura.Entity.Item;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ItemRepository extends JpaRepository<Item, Long> {
    List<Item> findByReporter_UserId(Long userId);

    List<Item> findByStatus(Item.ItemStatus status);
}
