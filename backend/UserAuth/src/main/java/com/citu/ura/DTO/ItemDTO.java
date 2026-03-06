package com.citu.ura.DTO;

import com.citu.ura.Entity.Item;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ItemDTO {
    private Long id;
    private String title;
    private String description;
    private Item.ItemStatus status;
    private Item.ItemCategory category;
    private Double locationLat;
    private Double locationLng;
    private String locationDescription;
    private String imagePath;
    private Long reporterId;
    private String reporterName;
    private String reporterEmail;
    private int reporterWarningMarks;
    private String reporterAvatar;
    private LocalDateTime createdAt;
    private LocalDateTime lastUpdate;
}
