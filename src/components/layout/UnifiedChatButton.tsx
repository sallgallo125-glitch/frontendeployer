import { useState, useEffect, useRef } from "react";
import { 
  Sparkle, 
  Wrench, 
  User, 
  ChatCircle, 
  X, 
  PaperPlaneRight,
  WhatsappLogo
} from "@phosphor-icons/react";

export function UnifiedChatButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState("arame");
  const [messages, setMessages] = useState<{ id: number; type: 'bot' | 'user'; content: string }[]>([
    { id: 1, type: 'bot', content: '👋 Bonjour ! Je suis Arame, votre assistante IA.' },
    { id: 2, type: 'bot', content: 'Comment puis-je vous aider aujourd\'hui ?' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [typingMessage, setTypingMessage] = useState<{ id: number; content: string; currentText: string } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Messages par défaut pour chaque agent
  const agentMessages = {
    arame: [
      { id: 1, type: 'bot' as const, content: '👋 Bonjour ! Je suis Arame, votre assistante IA.' },
      { id: 2, type: 'bot' as const, content: 'Comment puis-je vous aider aujourd\'hui ?' }
    ],
    mouhamed: [
      { id: 1, type: 'bot' as const, content: '🔧 Bonjour ! Je suis Mouhamed, expert SAV.' },
      { id: 2, type: 'bot' as const, content: 'Comment puis-je vous aider avec vos problèmes techniques ?' }
    ]
  };

  // Changer les messages quand l'agent change
  const handleAgentChange = (agent: string) => {
    setSelectedAgent(agent);
    setMessages(agentMessages[agent as keyof typeof agentMessages] || agentMessages.arame);
  };

  // Auto-scroll vers le bas quand un nouveau message arrive
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingMessage]);

  const typeWriterEffect = (text: string, messageId: number) => {
    let index = 0;
    const speed = 30; // Vitesse de frappe (ms par caractère)
    
    setTypingMessage({ id: messageId, content: text, currentText: '' });
    
    const timer = setInterval(() => {
      if (index < text.length) {
        setTypingMessage(prev => prev ? {
          ...prev,
          currentText: text.substring(0, index + 1)
        } : null);
        index++;
      } else {
        clearInterval(timer);
        setTypingMessage(null);
        setMessages(prev => [...prev, { id: messageId, type: 'bot' as const, content: text }]);
      }
    }, speed);
    
    return timer;
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const newMessage = {
      id: messages.length + 1,
      type: 'user' as const,
      content: inputValue
    };

    setMessages([...messages, newMessage]);
    setInputValue('');

    setTimeout(() => {
      const botResponse = getBotResponse(inputValue, selectedAgent);
      const messageId = messages.length + 2;
      typeWriterEffect(botResponse, messageId);
    }, 1000);
  };

  const getBotResponse = (userMessage: string, agent: string) => {
    const lowerMessage = userMessage.toLowerCase();
    
    if (agent === 'arame') {
      if (lowerMessage.includes('commande') || lowerMessage.includes('suivi')) {
        return 'Pour suivre votre commande, merci de me fournir votre numéro de commande. Je pourrai vous donner son statut en temps réel.';
      } else if (lowerMessage.includes('livraison') || lowerMessage.includes('frais')) {
        return 'Les frais de livraison varient selon votre zone à Dakar. Le tarif standard est de 2 500 FCFA, avec livraison gratuite pour les commandes de plus de 500 000 FCFA.';
      } else if (lowerMessage.includes('stock') || lowerMessage.includes('disponible')) {
        return 'Je peux vérifier la disponibilité d\'un produit pour vous. Quel produit recherchez-vous ?';
      } else if (lowerMessage.includes('prix') || lowerMessage.includes('coût')) {
        return 'Nos prix sont affichés sur chaque fiche produit. Bénéficiez souvent de remises et promotions sur notre site !';
      }
      return 'Je suis là pour vous aider ! N\'hésitez pas à me poser vos questions sur nos produits, commandes ou services.';
    } else if (agent === 'mouhamed') {
      if (lowerMessage.includes('sav') || lowerMessage.includes('garantie')) {
        return 'Tous nos produits bénéficient d\'une garantie constructeur. Pour le SAV, vous pouvez nous contacter ou venir dans l\'un de nos showrooms.';
      } else if (lowerMessage.includes('réparation') || lowerMessage.includes('panne')) {
        return 'Notre service technique peut diagnostiquer et réparer la plupart des équipements. Décrivez-moi votre problème.';
      } else if (lowerMessage.includes('pièce') || lowerMessage.includes('rechange')) {
        return 'Nous disposons d\'un stock de pièces de rechange pour les principales marques que nous distribuons.';
      }
      return 'En tant qu\'expert SAV, je peux vous aider avec tout problème technique ou question sur nos services après-vente.';
    }
    return 'Merci pour votre message. Un agent humain vous répondra bientôt.';
  };

  const quickResponses = [
    'Suivre ma commande',
    'Frais de livraison',
    'Stock produit',
    'Informations SAV',
    'Garantie'
  ];

  return (
    <>
      <div className="unified-chat-container">
        <button
          className="unified-chat-btn"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Ouvrir le chat - IA ou WhatsApp"
        >
          <img 
            src="/logos/conseiller-chat.webp"
            alt="Chat LO Multimédia"
            className="unified-chat-icon"
          />
        </button>

        {isOpen && (
          <div className="unified-chat-menu">
            <button
              className="chat-option ia-option"
              onClick={() => {
                setSelectedAgent("arame");
                setIsOpen(false);
              }}
            >
              <span className="option-icon">
                <Sparkle size={24} weight="fill" />
              </span>
              <div className="option-content">
                <b>Discuter avec l'IA</b>
                <small>Arame · Disponible 24h/24</small>
              </div>
            </button>
            
            <a
              className="chat-option whatsapp-option"
              href="https://wa.me/221766211111"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="option-icon">
                <WhatsappLogo size={24} weight="fill" />
              </span>
              <div className="option-content">
                <b>WhatsApp</b>
                <small>Contact humain · 76 621 11 11</small>
              </div>
            </a>
          </div>
        )}
      </div>

      {/* Fenêtre de chat IA */}
      {isOpen && selectedAgent !== 'whatsapp' && (
        <div className="chat-fen">
          <div className="chat-tete">
            <span className="av">
              {selectedAgent === 'arame' ? <Sparkle size={22} weight="fill" /> : <Wrench size={22} weight="fill" />}
            </span>
            <span>
              <b>{selectedAgent === 'arame' ? 'Arame — assistante IA' : 'Mouhamed — expert SAV'}</b>
              <small>
                <span className="pt"></span>
                <span>En ligne 24 h/24</span>
              </small>
            </span>
            <button
              className="chat-fermer"
              onClick={() => setIsOpen(false)}
            >
              <X size={20} weight="bold" />
            </button>
          </div>
          
          <div className="chat-agents">
            <button
              className={selectedAgent === "arame" ? "on" : ""}
              onClick={() => handleAgentChange("arame")}
            >
              <Sparkle size={16} weight="fill" />
              Arame · tout savoir
            </button>
            <button
              className={selectedAgent === "mouhamed" ? "on" : ""}
              onClick={() => handleAgentChange("mouhamed")}
            >
              <Wrench size={16} weight="fill" />
              Mouhamed · SAV
            </button>
            <button
              className="wa"
              onClick={() => window.open("https://wa.me/221766211111", "_blank")}
            >
              <User size={16} weight="fill" />
              Humain · WhatsApp
            </button>
          </div>
          
          <div className="chat-corps">
            {messages.map((message) => (
              <div key={message.id} className={`msg ${message.type}`}>
                {message.content}
              </div>
            ))}
            {typingMessage && (
              <div className="msg bot typing">
                {typingMessage.currentText}
                <span className="typing-cursor">|</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
          
          <div className="chat-rapide">
            {quickResponses.map((response) => (
              <button
                key={response}
                onClick={() => setInputValue(response)}
              >
                {response}
              </button>
            ))}
          </div>
          
          <form className="chat-pied" onSubmit={handleSendMessage}>
            <input 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Écrivez votre question…" 
              autoComplete="off"
            />
            <button type="submit">
              <PaperPlaneRight size={20} weight="fill" />
            </button>
          </form>
        </div>
      )}
      
      <style>{`
        @keyframes monte {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: none;
          }
        }
        
        .unified-chat-container {
          position: fixed;
          bottom: 40px;
          right: 22px;
          z-index: 960;
        }
        
        .unified-chat-btn {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          border: none;
          cursor: pointer;
          display: grid;
          place-items: center;
          box-shadow: 0 14px 40px rgba(27,58,140,.16);
          transition: transform 0.24s, box-shadow 0.24s;
          position: relative;
          background: transparent;
          padding: 0;
          overflow: hidden;
        }
        
        .unified-chat-btn:hover {
          transform: scale(1.08);
          box-shadow: 0 18px 50px rgba(27,58,140,.24);
        }
        
        .unified-chat-icon {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 50%;
        }
        
        .unified-chat-menu {
          position: absolute;
          bottom: 64px;
          right: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
          animation: monte 0.26s ease;
        }
        
        .chat-option {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 18px;
          border-radius: 16px;
          border: none;
          cursor: pointer;
          text-align: left;
          transition: transform 0.2s, box-shadow 0.2s;
          min-width: 280px;
          box-shadow: 0 8px 24px rgba(27,58,140,.12);
        }
        
        .chat-option:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 32px rgba(27,58,140,.18);
        }
        
        .ia-option {
          background: linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%);
          color: #fff;
        }
        
        .whatsapp-option {
          background: linear-gradient(135deg, #25d366 0%, #128c7e 100%);
          color: #fff;
          text-decoration: none;
        }
        
        .option-icon {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(255,255,255,.2);
          display: grid;
          place-items: center;
          flex-shrink: 0;
          color: white;
        }
        
        .option-content {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        
        .option-content b {
          font-size: 14px;
          font-weight: 700;
        }
        
        .option-content small {
          font-size: 11px;
          opacity: 0.9;
        }
        
        .chat-fen {
          position: fixed;
          bottom: 110px;
          right: 22px;
          width: 352px;
          max-width: calc(100vw - 30px);
          height: 472px;
          max-height: 70vh;
          background: #fff;
          border-radius: 20px;
          box-shadow: 0 14px 40px rgba(27,58,140,.16);
          z-index: 961;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid #e3e8f0;
          animation: monte 0.26s ease;
        }
        
        .chat-tete {
          background: linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%);
          color: #fff;
          padding: 15px 18px;
          display: flex;
          align-items: center;
          gap: 11px;
        }
        
        .chat-tete .av {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: rgba(255,255,255,.18);
          display: grid;
          place-items: center;
          color: white;
        }
        
        .chat-tete b {
          display: block;
          font-size: 14.5px;
        }
        
        .chat-tete small {
          font-size: 11px;
          color: rgba(255,255,255,.82);
          display: flex;
          align-items: center;
          gap: 5px;
        }
        
        .chat-tete .pt {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #5BE58A;
        }
        
        .chat-fermer {
          margin-left: auto;
          font-size: 19px;
          color: #fff;
          opacity: 0.8;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: none;
          border: none;
          cursor: pointer;
          display: grid;
          place-items: center;
        }
        
        .chat-fermer:hover {
          background: rgba(255,255,255,.16);
          opacity: 1;
        }
        
        .chat-agents {
          display: flex;
          gap: 4px;
          padding: 9px 11px;
          background: #fff;
          border-bottom: 1px solid #e3e8f0;
          flex-wrap: nowrap;
          overflow-x: auto;
        }
        
        .chat-agents button {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          border: 1.5px solid #e3e8f0;
          background: #fff;
          color: #37415c;
          border-radius: 11px;
          padding: 4px 7px;
          font-size: 9.5px;
          font-weight: 650;
          transition: 0.18s;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
        }
        
        .chat-agents button:hover {
          border-color: #1B3A8C;
          color: #1B3A8C;
        }
        
        .chat-agents button.on {
          background: linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%);
          border-color: #1B3A8C;
          color: #fff;
        }
        
        .chat-agents button.wa:hover {
          border-color: #128C7E;
          color: #128C7E;
        }
        
        .chat-corps {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          background: #f4f6fa;
          display: flex;
          flex-direction: column;
          gap: 11px;
        }
        
        .msg.bot {
          background: #fff;
          border: 1px solid #e3e8f0;
          border-bottom-left-radius: 5px;
          align-self: flex-start;
          max-width: 82%;
          padding: 11px 14px;
          border-radius: 15px;
          font-size: 13px;
          line-height: 1.58;
        }
        
        .msg.user {
          background: linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%);
          color: #fff;
          border-bottom-right-radius: 5px;
          align-self: flex-end;
          margin-left: auto;
          max-width: 82%;
          padding: 11px 14px;
          border-radius: 15px;
          font-size: 13px;
          line-height: 1.58;
        }
        
        .msg.typing {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        
        .typing-cursor {
          animation: blink 1s infinite;
          color: #1B3A8C;
          font-weight: bold;
        }
        
        @keyframes blink {
          0%, 50% {
            opacity: 1;
          }
          51%, 100% {
            opacity: 0;
          }
        }
        
        .chat-rapide {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          padding: 0 16px 12px;
          background: #f4f6fa;
        }
        
        .chat-rapide button {
          padding: 7px 13px;
          border: 1.5px solid #1B3A8C;
          border-radius: 16px;
          font-size: 11.5px;
          color: #1B3A8C;
          background: #fff;
          font-weight: 600;
          transition: 0.2s;
          cursor: pointer;
          font-family: inherit;
        }
        
        .chat-rapide button:hover {
          background: linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%);
          color: #fff;
        }
        
        .chat-pied {
          display: flex;
          gap: 8px;
          padding: 12px;
          border-top: 1px solid #e3e8f0;
          background: #fff;
        }
        
        .chat-pied input {
          flex: 1;
          padding: 11px 14px;
          border: 1.5px solid #e3e8f0;
          border-radius: 20px;
          font-size: 13px;
          font-family: inherit;
          outline: none;
        }
        
        .chat-pied input:focus {
          border-color: #1B3A8C;
        }
        
        .chat-pied button {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%);
          color: #fff;
          display: grid;
          place-items: center;
          font-size: 16px;
          flex-shrink: 0;
          border: none;
          cursor: pointer;
        }
        
        @media(max-width:480px) {
          .unified-chat-btn {
            width: 44px;
            height: 44px;
          }
          
          .unified-chat-menu {
            bottom: 58px;
            right: -10px;
          }
          
          .chat-option {
            min-width: 240px;
            padding: 12px 14px;
          }
          
          .chat-fen {
            right: 12px;
            bottom: 98px;
            max-width: calc(100vw - 24px);
            height: 66vh;
          }
        }
        
        @media(max-width:620px) {
          .chat-fen {
            right: 12px;
            bottom: 102px;
            height: 66vh;
            max-width: calc(100vw - 20px);
          }
        }
        
        @media print {
          .unified-chat-container,
          .chat-fen {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}