import { useState } from "react";

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState("arame");
  const [messages, setMessages] = useState([
    { id: 1, type: 'bot', content: '👋 Bonjour ! Je suis Arame, votre assistante IA.' },
    { id: 2, type: 'bot', content: 'Comment puis-je vous aider aujourd\'hui ?' }
  ]);
  const [inputValue, setInputValue] = useState('');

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

    // Simuler une réponse automatique
    setTimeout(() => {
      const botResponse = {
        id: messages.length + 2,
        type: 'bot' as const,
        content: getBotResponse(inputValue, selectedAgent)
      };
      setMessages(prev => [...prev, botResponse]);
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
      <div className="chat-lanceurs">
        <a
          className="chat-btn wa"
          id="btnWa"
          href="https://wa.me/221766211111"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact WhatsApp LO Multimédia"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: '29px', height: '29px', fill: 'currentColor' }}>
            <path d="M20.5 3.5A11.9 11.9 0 0 0 12 0C5.4 0 .1 5.3.1 11.9c0 2.1.5 4.1 1.6 5.9L0 24l6.3-1.7a11.9 11.9 0 0 0 5.7 1.5c6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.4-8.4Zm-8.5 18.3c-1.8 0-3.5-.5-5.1-1.4l-.4-.2-3.7 1 1-3.7-.2-.4a9.8 9.8 0 0 1-1.5-5.2c0-5.5 4.4-9.9 9.9-9.9 2.7 0 5.1 1 7 2.9a9.8 9.8 0 0 1 2.9 7c0 5.5-4.4 9.9-9.9 9.9Z" />
            <path d="M17.5 14.4c-.3-.2-1.8-.9-2-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.5c.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5-.1-.2-.7-1.7-1-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3Z" />
          </svg>
          <span className="bulle">Contact WhatsApp · 76 621 11 11</span>
        </a>
        <button
          className="chat-btn ia"
          id="btnChat"
          aria-label="Ouvrir Arame, l'assistante IA"
          onClick={() => setIsOpen(!isOpen)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: '29px', height: '29px', fill: 'currentColor' }}>
            <path d="M11 1.8l1.9 5.2 5.2 1.9-5.2 1.9-1.9 5.2-1.9-5.2L3.9 8.9l5.2-1.9L11 1.8Z" />
            <path d="M18.4 13.6l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" />
          </svg>
          <span className="chat-point" style={{ 
            background: '#D14356',
            border: '2px solid #fff'
          }}></span>
          <span className="bulle">Demandez à Arame · IA 24 h/24</span>
        </button>
      </div>

      {isOpen && (
        <div 
          className="chat-fen" 
          id="chatFen" 
          role="dialog" 
          aria-label="Assistants IA LO Multimédia"
          style={{
            position: 'fixed',
            bottom: '92px',
            right: '22px',
            width: '352px',
            maxWidth: 'calc(100vw - 30px)',
            height: '472px',
            maxHeight: '70vh',
            background: '#fff',
            borderRadius: '20px',
            boxShadow: '0 14px 40px rgba(27,58,140,.16)',
            zIndex: 961,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            border: '1px solid #e3e8f0',
            animation: 'monte 0.26s ease'
          }}
        >
          <div 
            className="chat-tete" 
            id="chatTete"
            style={{
              background: 'linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%)',
              color: '#fff',
              padding: '15px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '11px'
            }}
          >
            <span 
              className="av" 
              id="chatAv"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,.18)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '18px'
              }}
            >
              {selectedAgent === 'arame' ? '⭐' : '🔧'}
            </span>
            <span>
              <b id="chatNom" style={{ display: 'block', fontSize: '14.5px' }}>
                {selectedAgent === 'arame' ? 'Arame — assistante IA' : 'Mouhamed — expert SAV'}
              </b>
              <small style={{ fontSize: '11px', color: 'rgba(255,255,255,.82)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span className="pt" style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#5BE58A' }}></span>
                <span id="chatEtat">En ligne 24 h/24</span>
              </small>
            </span>
            <button
              className="chat-fermer"
              id="chatFermer"
              aria-label="Fermer"
              onClick={() => setIsOpen(false)}
              style={{
                marginLeft: 'auto',
                fontSize: '19px',
                color: '#fff',
                opacity: 0.8,
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,.16)';
                e.currentTarget.style.opacity = '1';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'none';
                e.currentTarget.style.opacity = '0.8';
              }}
            >
              ✕
            </button>
          </div>
          
          <div 
            className="chat-agents" 
            id="chatAgents"
            style={{
              display: 'flex',
              gap: '6px',
              padding: '9px 11px',
              background: '#fff',
              borderBottom: '1px solid #e3e8f0',
              flexWrap: 'wrap'
            }}
          >
            <button
              className={selectedAgent === "arame" ? "on" : ""}
              data-agent="arame"
              onClick={() => setSelectedAgent("arame")}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                border: selectedAgent === 'arame' ? '1.5px solid #1B3A8C' : '1.5px solid #e3e8f0',
                background: selectedAgent === 'arame' ? 'linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%)' : '#fff',
                color: selectedAgent === 'arame' ? '#fff' : '#37415c',
                borderRadius: '15px',
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 650,
                transition: '0.18s',
                fontFamily: 'inherit',
                cursor: 'pointer'
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: '14px', height: '14px', fill: 'currentColor' }}>
                <path d="M11 1.8l1.9 5.2 5.2 1.9-5.2 1.9-1.9 5.2-1.9-5.2L3.9 8.9l5.2-1.9L11 1.8Z" />
                <path d="M18.4 13.6l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" />
              </svg>{" "}
              Arame · tout savoir
            </button>
            <button
              className={selectedAgent === "mouhamed" ? "on" : ""}
              data-agent="mouhamed"
              onClick={() => setSelectedAgent("mouhamed")}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                border: selectedAgent === 'mouhamed' ? '1.5px solid #1B3A8C' : '1.5px solid #e3e8f0',
                background: selectedAgent === 'mouhamed' ? 'linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%)' : '#fff',
                color: selectedAgent === 'mouhamed' ? '#fff' : '#37415c',
                borderRadius: '15px',
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 650,
                transition: '0.18s',
                fontFamily: 'inherit',
                cursor: 'pointer'
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: '14px', height: '14px', fill: 'currentColor' }}>
                <path d="M21.7 18.4 13.9 10.6a5.5 5.5 0 0 0-1.3-5.7A5.6 5.6 0 0 0 6.9 3.6l2.8 2.8-1.4 3.4-3.4 1.4-2.8-2.8a5.6 5.6 0 0 0 1.3-5.7 5.5 5.5 0 0 0 5.7-1.3l7.8 7.8a1.2 1.2 0 0 0 1.7 0l3.1-3.1a1.2 1.2 0 0 0 0-1.7Z" />
              </svg>{" "}
              Mouhamed · SAV
            </button>
            <button
              className="wa"
              data-agent="humain"
              onClick={() => window.open("https://wa.me/221766211111", "_blank")}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                border: '1.5px solid #e3e8f0',
                background: '#fff',
                color: '#37415c',
                borderRadius: '15px',
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 650,
                transition: '0.18s',
                fontFamily: 'inherit',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#128C7E';
                e.currentTarget.style.color = '#128C7E';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e3e8f0';
                e.currentTarget.style.color = '#37415c';
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: '14px', height: '14px', fill: 'currentColor' }}>
                <path d="M12 12.5a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2Zm0 2c-4.1 0-7.5 2.3-7.5 5.1v1.1h15v-1.1c0-2.8-3.4-5.1-7.5-5.1Z" />
              </svg>{" "}
              Humain · WhatsApp
            </button>
          </div>
          
          <div 
            className="chat-corps" 
            id="chatCorps"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px',
              background: '#f4f6fa',
              display: 'flex',
              flexDirection: 'column',
              gap: '11px'
            }}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                style={{
                  maxWidth: '82%',
                  padding: '11px 14px',
                  borderRadius: '15px',
                  fontSize: '13px',
                  lineHeight: 1.58,
                  ...(message.type === 'bot' ? {
                    background: '#fff',
                    border: '1px solid #e3e8f0',
                    borderBottomLeftRadius: '5px',
                    alignSelf: 'flex-start'
                  } : {
                    background: 'linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%)',
                    color: '#fff',
                    borderBottomRightRadius: '5px',
                    alignSelf: 'flex-end',
                    marginLeft: 'auto'
                  })
                }}
              >
                {message.content}
              </div>
            ))}
          </div>
          
          <div 
            className="chat-rapide" 
            id="chatRapide"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px',
              padding: '0 16px 12px',
              background: '#f4f6fa'
            }}
          >
            {quickResponses.map((response) => (
              <button
                key={response}
                onClick={() => setInputValue(response)}
                style={{
                  padding: '7px 13px',
                  border: '1.5px solid #1B3A8C',
                  borderRadius: '16px',
                  fontSize: '11.5px',
                  color: '#1B3A8C',
                  background: '#fff',
                  fontWeight: 600,
                  transition: '0.2s',
                  cursor: 'pointer',
                  fontFamily: 'inherit'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%)';
                  e.currentTarget.style.color = '#fff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#fff';
                  e.currentTarget.style.color = '#1B3A8C';
                }}
              >
                {response}
              </button>
            ))}
          </div>
          
          <form 
            className="chat-pied" 
            id="chatForm"
            onSubmit={handleSendMessage}
            style={{
              display: 'flex',
              gap: '8px',
              padding: '12px',
              borderTop: '1px solid #e3e8f0',
              background: '#fff'
            }}
          >
            <label className="sr-only" htmlFor="chatInput">
              Votre message
            </label>
            <input 
              id="chatInput" 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Écrivez votre question…" 
              autoComplete="off"
              style={{
                flex: 1,
                padding: '11px 14px',
                border: '1.5px solid #e3e8f0',
                borderRadius: '20px',
                fontSize: '13px',
                fontFamily: 'inherit',
                outline: 'none'
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#1B3A8C';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = '#e3e8f0';
              }}
            />
            <button 
              type="submit" 
              aria-label="Envoyer"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #1B3A8C 0%, #2E56C0 100%)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                fontSize: '16px',
                flexShrink: 0,
                border: 'none',
                cursor: 'pointer'
              }}
            >
              ➤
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
        
        @keyframes pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(209,67,86,.6);
          }
          50% {
            box-shadow: 0 0 0 8px rgba(209,67,86,0);
          }
        }
        
        .chat-lanceurs {
          position: fixed;
          bottom: 22px;
          right: 22px;
          z-index: 960;
          display: flex;
          flex-direction: column;
          gap: 11px;
          align-items: flex-end;
        }
        
        .chat-btn {
          width: 51px;
          height: 51px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          font-size: 25px;
          box-shadow: 0 14px 40px rgba(27,58,140,.16);
          transition: 0.24s;
          position: relative;
          color: #fff;
          border: none;
          cursor: pointer;
        }
        
        .chat-btn:hover {
          transform: scale(1.08);
        }
        
        .chat-btn .bulle {
          position: absolute;
          right: 66px;
          top: 50%;
          transform: translateY(-50%) translateX(8px);
          background: #0f172e;
          color: #fff;
          padding: 7px 13px;
          borderRadius: 16px;
          fontSize: 12px;
          fontWeight: 650;
          whiteSpace: nowrap;
          opacity: 0;
          pointer-events: none;
          transition: 0.22s;
          box-shadow: 0 2px 8px rgba(27,58,140,.07);
        }
        
        .chat-btn:hover .bulle,
        .chat-btn:focus-visible .bulle {
          opacity: 1;
          transform: translateY(-50%);
        }
        
        .chat-point {
          position: absolute;
          top: 2px;
          right: 2px;
          width: 13px;
          height: 13px;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }
        
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0,0,0,0);
        }
      `}</style>
    </>
  );
}
