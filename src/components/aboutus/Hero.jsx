import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import aboutimage from '../../assets/images/about_enhanced.jpg';

export default function Hero() {
  const [scrollY, setScrollY] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className='md:mt-16'>
      <div className="relative min-h-[22rem] py-16 md:h-[80vh] md:py-0 flex items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center z-0"
          style={{
            backgroundImage: `url(${aboutimage})`,
            transform: reduceMotion ? undefined : `translateY(${scrollY * 0.5}px)`,
          }}
        >
          <div className="absolute inset-0 bg-[#142333]/65 md:bg-black/40" />
        </div>
        
        <motion.div
          initial={reduceMotion ? false : { y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="relative text-center text-white px-4 max-w-4xl mx-auto"
        >
          <h1 className="text-balance text-[clamp(2rem,9vw,3rem)] sm:text-6xl md:text-7xl font-bold mb-4 md:mb-8 leading-tight">
            Building Your Future,{" "}<br className="hidden sm:inline" />One Home at a Time
          </h1>
          <p className="mx-auto max-w-xl text-base sm:text-xl md:max-w-none md:text-2xl leading-relaxed md:font-light">
            We're more than just a property platform - we're your partner in finding the perfect place to call home.
          </p>
        </motion.div>
      </div>
    </div>
  );
}