import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AnimatedCarouselProps {
  children: React.ReactNode[];
  interval?: number;
  showIndicators?: boolean;
  className?: string;
  autoPlay?: boolean;
  preserveStyles?: boolean;
}

export function AnimatedCarousel({
  children,
  interval = 5000,
  showIndicators = true,
  className = '',
  autoPlay = true,
  preserveStyles = false,
}: AnimatedCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!autoPlay) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % children.length);
    }, interval);

    return () => clearInterval(timer);
  }, [children.length, interval, autoPlay]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % children.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + children.length) % children.length);
  };

  return (
    <div className={`animated-carousel ${className}`}>
      <div className="carousel-track">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
            className="carousel-slide"
            style={{ position: 'absolute', inset: 0 }}
          >
            {children[currentIndex]}
          </motion.div>
        </AnimatePresence>
      </div>

      {showIndicators && (
        <div className="carousel-indicators">
          {children.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`carousel-indicator ${index === currentIndex ? 'active' : ''}`}
              aria-label={`Aller à la slide ${index + 1}`}
            />
          ))}
        </div>
      )}

      <button
        onClick={prevSlide}
        className="carousel-nav carousel-nav-prev"
        aria-label="Slide précédente"
      >
        ‹
      </button>
      <button
        onClick={nextSlide}
        className="carousel-nav carousel-nav-next"
        aria-label="Slide suivante"
      >
        ›
      </button>
    </div>
  );
}