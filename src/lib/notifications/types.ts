export type NotificationChannel = "email" | "telegram";

export interface ResumeNotificationEvent {
  eventId: string;
  source: string;
  occurredAt: Date;
  isTest: boolean;
}

interface NotificationChannelStatus {
  enabled: boolean;
  configured: boolean;
  valid: boolean;
}

export interface NotificationConfig {
  email: NotificationChannelStatus & {
    recipient: string;
    user: string;
    password: string;
  };
  telegram: NotificationChannelStatus & {
    botToken: string;
    chatId: string;
    ownerId: string;
  };
}
