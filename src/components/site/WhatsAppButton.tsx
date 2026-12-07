"use client";
import { MessageCircle } from "lucide-react";
import { pixel, track } from "@/lib/client/track";

export default function WhatsAppButton({ number, name, inline = false }: { number: string; name: string; inline?: boolean }) {
  const href = `https://wa.me/${number}?text=${encodeURIComponent(`Hello ${name}, I'd like to know more.`)}`;
  const click = () => { track("whatsapp_click"); pixel("Contact", { method: "whatsapp" }); };
  if (inline) return <a href={href} target="_blank" rel="noopener noreferrer" onClick={click} className="btn-primary"><MessageCircle className="h-4 w-4" /> Chat on WhatsApp</a>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={click} aria-label="Chat on WhatsApp" className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-lg transition hover:scale-105">
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}
