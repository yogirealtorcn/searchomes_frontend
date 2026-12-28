import React, { useEffect } from 'react'
import { MotionConfig } from 'framer-motion';
import Hero from '../components/aboutus/Hero';
import Mission from '../components/aboutus/Mission';
import Values from '../components/aboutus/Values';
import Team from '../components/aboutus/Team';
import Benefits from '../components/aboutus/Benefit';
import Milestones from '../components/aboutus/Milestone'; 

const About = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
    <div className="overflow-hidden">
      <Hero />
      <Mission />
      <Values />
      <Team />
      <Benefits />
      <Milestones />
    </div>
    </MotionConfig>
  )
}

export default About
