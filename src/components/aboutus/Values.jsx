import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Clock, CheckCircle } from 'lucide-react';

const values = [
  {
    icon: Shield,
    title: 'Trust',
    description: 'We verify all property owners and renters to ensure a safe and reliable experience for everyone.',
  },
  {
    icon: CheckCircle,
    title: 'Transparency',
    description: 'Clear and honest property listings with accurate information and no hidden fees.',
  },
  {
    icon: Clock,
    title: 'Efficiency',
    description: 'Streamlined property search and listing process to save you time and effort.',
  },
];

export default function Values() {
  return (
    <section className="py-10 md:py-24 bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mb-6 md:mb-16"
        >
          <h2 className="text-balance text-[1.75rem] leading-tight md:text-4xl font-bold text-[#142333] md:text-inherit mb-3 md:mb-4">Our Values</h2>
          <div className="w-24 h-1 bg-blue-600 mx-auto mb-4 md:mb-6"></div>
          <p className="text-gray-600 max-w-2xl mx-auto text-base md:text-lg">
            These core values guide everything we do at Searchomes
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-4 md:gap-8">
          {values.map((value, index) => {
            const Icon = value.icon;
            return (
              <motion.div
                key={value.title}
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.2 }}
                className="bg-white p-5 md:p-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100"
                whileHover={{ y: -5 }}
              >
                <div className="w-12 h-12 md:w-16 md:h-16 bg-blue-100 rounded-xl md:rounded-2xl flex items-center justify-center mb-3 md:mb-6 transform transition-transform duration-300 hover:rotate-6">
                  <Icon className="w-6 h-6 md:w-8 md:h-8 text-blue-600" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold mb-2 md:mb-4">{value.title}</h3>
                <p className="text-gray-600 leading-relaxed text-base md:text-lg">{value.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}