import React from 'react';
import { motion, useInView, useMotionValue, useSpring } from 'framer-motion';
import { Building2, Home, Target } from 'lucide-react';
import CountUp from './Contup';

const milestones = [
  {
    icon: Home,
    title: 'Properties Listed',
    value: 5000,
    description: 'And growing daily',
  },
  {
    icon: Target,
    title: 'Happy Clients',
    value: 10000,
    description: 'Satisfied customers',
  },
];

export default function Milestones() {
  return (
    <section className="py-10 md:py-24 bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mb-6 md:mb-16"
        >
          <h2 className="text-balance text-[1.75rem] leading-tight md:text-4xl font-bold text-[#142333] md:text-inherit mb-3 md:mb-4">Our Journey So Far</h2>
          <div className="w-24 h-1 bg-blue-600 mx-auto mb-4 md:mb-6"></div>
          <p className="text-gray-600 text-base md:text-lg max-w-2xl mx-auto">
            Milestones that mark our growth and success
          </p>
        </motion.div>

        <div className="grid grid-cols-2 gap-3 md:gap-12 max-w-4xl mx-auto">
          {milestones.map((milestone, index) => {
            const Icon = milestone.icon;
            return (
              <motion.div
                key={milestone.title}
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                className="bg-white p-4 text-center md:p-8 md:text-left rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300"
                whileHover={{ y: -5 }}
              >
                <div className="w-12 h-12 md:w-24 md:h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3 md:mb-6">
                  <Icon className="w-6 h-6 md:w-12 md:h-12 text-blue-600" />
                </div>
                <h3 className="min-h-[1.2em] text-[clamp(1.5rem,7vw,2.25rem)] md:text-5xl font-bold tabular-nums text-blue-600 mb-2 md:mb-4">
                  <CountUp from={0} to={milestone.value} duration={2} separator="," />
                </h3>
                <p className="text-base md:text-2xl font-semibold mb-1 md:mb-3">{milestone.title}</p>
                <p className="text-gray-600 text-sm md:text-lg">{milestone.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}