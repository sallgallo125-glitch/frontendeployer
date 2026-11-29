import { createFileRoute } from "@tanstack/react-router";

import { AdminChatbotPage } from "@/domains/admin/pages/ChatbotPage";

export const Route = createFileRoute("/admin/chatbot")({
  head: () => ({
    meta: [
      { title: "Chatbot IA — Administration | LO Multimédia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminChatbotPage,
});
