import { useRef, useState } from "react";
import { ArrowRight, Bot, LoaderCircle, RotateCcw, Send, Sparkles, UserRound } from "lucide-react";
import RoomCard from "../components/RoomCard";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const prompts = ["A furnished room in Pune under ₹20,000", "PG near Koramangala for women", "2 BHK with parking in Hyderabad"];

export default function AssistantPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  const send = async (message = input) => {
    const text = message.trim();
    if (!text || busy) return;
    if (!user) return showToast("Sign in to get personalized room recommendations.", "error");
    setInput("");
    setBusy(true);
    setMessages((items) => [...items, { role: "user", text }]);
    try {
      const { data } = await api.post("/assistant/recommend", { message: text });
      setMessages((items) => [...items, { role: "assistant", text: data.message, rooms: data.rooms, provider: data.provider, preferences: data.preferences }]);
    } catch (error) {
      setMessages((items) => [...items, { role: "assistant", text: getErrorMessage(error), rooms: [], error: true }]);
    } finally {
      setBusy(false);
      window.setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 80);
    }
  };
  const reset = () => { setMessages([]); setInput(""); };

  return <main className="page-content assistant-page"><div className="container assistant-container"><div className="assistant-heading"><span className="assistant-mark"><Sparkles size={20} /></span><span className="eyebrow">ROOMONRENT ROOMMATE</span><h1>Let's find a place <em>that feels like you.</em></h1><p>Tell me what matters — your budget, the neighbourhood, the little details. I'll find real rooms to match.</p></div>
    <div className="assistant-chat">
      <div className="chat-topbar"><div><span className="chat-online-dot" /><strong>Your room-finding buddy</strong><small>Grounded in real listings</small></div><button type="button" className="icon-button" aria-label="Start a new conversation" onClick={reset}><RotateCcw size={16} /></button></div>
      <div className="chat-messages">
        {!messages.length ? <div className="chat-welcome"><span className="chat-bot-icon"><Bot size={21} /></span><div className="chat-bubble assistant-bubble"><strong>Hi{user ? `, ${user.name.split(" ")[0]}` : ""}! I'm here to help you find your next room.</strong><p>What are you looking for? You can tell me your budget, city, room type, or just what feels important.</p><span className="chat-suggestions-label">SOME IDEAS TO START</span><div className="chat-suggestions">{prompts.map((prompt) => <button key={prompt} onClick={() => send(prompt)} type="button">{prompt}<ArrowRight size={14} /></button>)}</div></div></div> :
          messages.map((message, index) => <div className={`chat-message chat-${message.role}`} key={index}><span className={`chat-avatar ${message.role === "assistant" ? "chat-bot-icon" : ""}`}>{message.role === "assistant" ? <Bot size={18} /> : <UserRound size={16} />}</span><div className="chat-message-content"><div className={`chat-bubble ${message.role === "assistant" ? "assistant-bubble" : "user-bubble"}`}>{message.text}{message.provider === "local-fallback" && <small className="fallback-note">Using secure built-in search. Add an AI provider key for multilingual preference extraction.</small>}</div>{message.rooms?.length > 0 && <div className="assistant-room-results">{message.rooms.map((room) => <RoomCard key={room._id} room={room} />)}</div>}</div></div>)
        }
        {busy && <div className="chat-message chat-assistant"><span className="chat-avatar chat-bot-icon"><Bot size={18} /></span><div className="chat-bubble assistant-bubble chat-typing"><LoaderCircle size={16} className="spin" /> Looking through available rooms…</div></div>}
        <div ref={end} />
      </div>
      <form className="chat-input-row" onSubmit={(event) => { event.preventDefault(); send(); }}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder={user ? "Tell me about the place you're looking for…" : "Sign in to start your room search"} disabled={!user || busy} /><button className="button button-primary" disabled={!input.trim() || busy || !user} aria-label="Send message"><Send size={17} /></button></form>
      <p className="chat-disclaimer">Room suggestions come from active listings. Always verify the details with the owner.</p>
    </div>
  </div></main>;
}
