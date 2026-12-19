import Chat from "@/components/chat";
import { catalog, modes } from "@/lib/omni";

export const metadata = { title: "Chat" };

export default async function NewChat() {
  return <Chat key="new" models={await catalog()} modes={[...modes]} />;
}
