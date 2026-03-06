package com.citu.ura.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender javaMailSender;

    public void sendEmail(String to, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("noreply@lostandfound.local");
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);

        javaMailSender.send(message);
    }

    public void sendWelcomeEmail(String to, String name) {
        String subject = "Welcome to LostAndFound!";
        String text = "Hi " + name
                + ",\n\nWelcome to the LostAndFound platform. You can now report lost items or claim items you've found on campus.\n\nBest,\nThe LostAndFound Team";
        sendEmail(to, subject, text);
    }

    public void sendClaimNotification(String to, String itemName, String claimantName) {
        String subject = "New Claim on Your Found Item: " + itemName;
        String text = "Hi,\n\nGood news! A user named " + claimantName + " has submitted a claim for the item: '"
                + itemName + "' you reported.\n\nPlease log in to review the claim.\n\nBest,\nThe LostAndFound Team";
        sendEmail(to, subject, text);
    }
}
