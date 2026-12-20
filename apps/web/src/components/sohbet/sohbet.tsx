// Chatbot (GR-60): her sayfada sağ altta. Oturumu okuduğu için Suspense içinde (Cache Components).
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/yetki";
import { ChatPanel } from "./sohbet-paneli";

async function ChatForUser() {
  const user = await getCurrentUser();
  return <ChatPanel signedIn={user !== null} isStudent={user?.role === "STUDENT"} />;
}

export function Chatbot() {
  return (
    <Suspense fallback={null}>
      <ChatForUser />
    </Suspense>
  );
}
