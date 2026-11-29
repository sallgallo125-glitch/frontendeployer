import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AnimatedAccordionProps {
  question: string;
  answer: string;
  isOpen?: boolean;
  onToggle?: () => void;
}

export function AnimatedAccordion({
  question,
  answer,
  isOpen = false,
  onToggle,
}: AnimatedAccordionProps) {
  const [internalOpen, setInternalOpen] = useState(isOpen);

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalOpen(!internalOpen);
    }
  };

  const open = onToggle !== undefined ? isOpen : internalOpen;

  return (
    <div className="animated-accordion-item">
      <button
        className="animated-accordion-question"
        onClick={handleToggle}
        aria-expanded={open}
      >
        <span>{question}</span>
        <motion.span
          className="accordion-chevron"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          ▾
        </motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="animated-accordion-answer"
          >
            <div className="accordion-content">{answer}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}