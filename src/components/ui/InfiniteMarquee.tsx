import React, { useRef, useEffect, useState } from 'react';
import { motion, useAnimation, useInView } from 'framer-motion';

interface InfiniteMarqueeProps {
  children: React.ReactNode;
  direction?: 'left' | 'right';
  speed?: number;
  className?: string;
  pauseOnHover?: boolean;
}

export function InfiniteMarquee({
  children,
  direction = 'left',
  speed = 20,
  className = '',
  pauseOnHover = true,
}: InfiniteMarqueeProps) {
  const [isPaused, setIsPaused] = useState(false);
  const controls = useAnimation();
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: false });

  useEffect(() => {
    if (isInView && !isPaused) {
      controls.start({
        x: direction === 'left' ? '-50%' : '50%',
        transition: {
          duration: speed,
          repeat: Infinity,
          ease: 'linear',
        },
      });
    } else {
      controls.stop();
    }
  }, [controls, direction, speed, isInView, isPaused]);

  return (
    <div className={`infinite-marquee ${className}`}>
      <motion.div
        ref={ref}
        className="marquee-track"
        animate={controls}
        onMouseEnter={() => pauseOnHover && setIsPaused(true)}
        onMouseLeave={() => pauseOnHover && setIsPaused(false)}
      >
        {children}
        {children} {/* Duplicate for seamless loop */}
      </motion.div>
    </div>
  );
}