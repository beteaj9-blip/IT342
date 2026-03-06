package com.citu.ura.Controller;

import com.citu.ura.DTO.MessageDTO;
import com.citu.ura.Entity.Item;
import com.citu.ura.Entity.Message;
import com.citu.ura.Entity.User;
import com.citu.ura.Repository.ItemRepository;
import com.citu.ura.Repository.MessageRepository;
import com.citu.ura.Repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;
import java.util.stream.Collectors;

@RestController
public class ChatController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ItemRepository itemRepository;

    @MessageMapping("/chat.global")
    public void sendGlobalMessage(@Payload MessageDTO chatMessage, Authentication authentication) {
        String username = authentication.getName();
        User sender = userRepository.findByUsername(username).orElse(null);
        if (sender == null)
            return;

        Message message = new Message();
        message.setSender(sender);
        message.setReceiver(null);
        message.setItem(null);
        message.setContent(chatMessage.getContent());
        Message savedMessage = messageRepository.save(message);

        MessageDTO dto = convertToDto(savedMessage);
        messagingTemplate.convertAndSend("/topic/global", dto);
    }

    @MessageMapping("/chat.private")
    public void sendPrivateMessage(@Payload MessageDTO chatMessage, Authentication authentication) {
        String username = authentication.getName();
        User sender = userRepository.findByUsername(username).orElse(null);
        if (sender == null || chatMessage.getReceiverId() == null || chatMessage.getItemId() == null)
            return;

        User receiver = userRepository.findById(chatMessage.getReceiverId()).orElse(null);
        Item item = itemRepository.findById(chatMessage.getItemId()).orElse(null);
        if (receiver == null || item == null)
            return;

        Message message = new Message();
        message.setSender(sender);
        message.setReceiver(receiver);
        message.setItem(item);
        message.setContent(chatMessage.getContent());
        Message savedMessage = messageRepository.save(message);

        MessageDTO dto = convertToDto(savedMessage);

        // Send to receiver
        messagingTemplate.convertAndSendToUser(
                receiver.getUsername(), "/queue/messages", dto);
        // Also send back to sender
        messagingTemplate.convertAndSendToUser(
                sender.getUsername(), "/queue/messages", dto);
    }

    @GetMapping("/messages/global")
    @Transactional(readOnly = true)
    public ResponseEntity<List<MessageDTO>> getGlobalMessages() {
        List<MessageDTO> messages = messageRepository.findByReceiverIsNullOrderByCreatedAtAsc()
                .stream().map(this::convertToDto).collect(Collectors.toList());
        return ResponseEntity.ok(messages);
    }

    @GetMapping("/messages/private/{userId}")
    @Transactional(readOnly = true)
    public ResponseEntity<List<MessageDTO>> getPrivateMessages(@PathVariable Long userId,
            @RequestParam Long itemId,
            Authentication authentication) {
        String username = authentication.getName();
        User currentUser = userRepository.findByUsername(username).orElse(null);
        User otherUser = userRepository.findById(userId).orElse(null);
        Item item = itemRepository.findById(itemId).orElse(null);

        if (currentUser == null || otherUser == null || item == null) {
            return ResponseEntity.ok(Collections.emptyList());
        }

        List<MessageDTO> messages = messageRepository.findDirectMessages(currentUser, otherUser, item)
                .stream().map(this::convertToDto).collect(Collectors.toList());
        return ResponseEntity.ok(messages);
    }

    @GetMapping("/messages/conversations")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getConversations(Authentication authentication) {
        try {
            String username = authentication.getName();
            User currentUser = userRepository.findByUsername(username).orElse(null);
            if (currentUser == null)
                return ResponseEntity.ok(Collections.emptyList());

            List<Message> allMessages = messageRepository.findAllPrivateMessagesForUser(currentUser);

            // Group by (otherUserId, itemId) and keep only the latest message per group
            Map<String, Map<String, Object>> conversationMap = new LinkedHashMap<>();

            for (Message msg : allMessages) {
                User other = msg.getSender().getUserId().equals(currentUser.getUserId())
                        ? msg.getReceiver()
                        : msg.getSender();
                Item item = msg.getItem();
                if (other == null || item == null)
                    continue;

                String key = other.getUserId() + "-" + item.getId();

                // Only keep the first one (most recent) per key
                if (!conversationMap.containsKey(key)) {
                    Map<String, Object> conv = new HashMap<>();
                    conv.put("userId", other.getUserId());
                    conv.put("username", other.getUsername());
                    conv.put("avatarUrl", other.getAvatarUrl());
                    conv.put("lastMessage", msg.getContent());
                    conv.put("lastMessageAt", msg.getCreatedAt());
                    conv.put("lastMessageSenderId", msg.getSender().getUserId());
                    conv.put("itemId", item.getId());
                    conv.put("itemTitle", item.getTitle());
                    conv.put("itemStatus", item.getStatus().toString());
                    conversationMap.put(key, conv);
                }
            }

            return ResponseEntity.ok(new ArrayList<>(conversationMap.values()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.ok(Collections.emptyList());
        }
    }

    private MessageDTO convertToDto(Message message) {
        MessageDTO dto = new MessageDTO();
        dto.setId(message.getId());
        dto.setSenderId(message.getSender().getUserId());
        dto.setSenderName(message.getSender().getUsername());
        if (message.getReceiver() != null) {
            dto.setReceiverId(message.getReceiver().getUserId());
        }
        if (message.getItem() != null) {
            dto.setItemId(message.getItem().getId());
            dto.setItemTitle(message.getItem().getTitle());
        }
        dto.setContent(message.getContent());
        dto.setSenderWarningMarks(message.getSender().getWarningMarks());
        dto.setSenderAvatar(message.getSender().getAvatarUrl());
        dto.setCreatedAt(message.getCreatedAt());
        return dto;
    }

    @org.springframework.web.bind.annotation.ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleExceptions(Exception e) {
        java.io.StringWriter sw = new java.io.StringWriter();
        e.printStackTrace(new java.io.PrintWriter(sw));
        System.err.println("ChatController Exception: " + sw.toString());
        return ResponseEntity.status(500).body(Map.of(
                "error", e.getClass().getName(),
                "message", e.getMessage() != null ? e.getMessage() : "null",
                "stacktrace", sw.toString()));
    }
}
