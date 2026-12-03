export interface ContactMessageRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface MessageSummary {
  id: number;
  name: string;
  email: string;
  subject: string;
  createdAt: string;
  isRead: boolean;
}

export interface MessageDetail extends MessageSummary {
  message: string;
}
