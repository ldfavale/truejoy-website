"use client";
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { SectionTitle } from './section-title';
import { Card } from './card';
import { ScrollReveal, StaggerContainer, StaggerItem } from './scroll-reveal';

// Textos en messages/es-UY.json (storefront.home.testimonials.items.<id>)
const testimonialsData = [
  {
    id: "garcia",
    image: "/images/family.jpg"
  },
  {
    id: "roberto",
    image: "/images/roberto_granpa.png"
  },
  {
    id: "yasmir",
    image: "/images/sofis_mom.jpg"
  },
  {
    id: "perez",
    image: "/images/family_2.png"
  },
  {
    id: "laura",
    image: "/images/maestra.png"
  }
] as const;

const TRUE_GRAY_LIGHT = 'var(--true-lighter-gray)';

const TestimonialCarousel = () => {
  const t = useTranslations("storefront.home.testimonials");
  const [activeIndex, setActiveIndex] = useState(2); // Start with the middle item

  const handleIndicatorClick = (i: number) => {
    setActiveIndex(i);
  };

  const reorderedTemonials = useMemo(() => {
    const testimonials = testimonialsData.map((t, i) => ({ ...t, originalIndex: i }));
    const middle = Math.floor(testimonials.length / 2);
    
    const reordered = [];
    for (let i = 0; i < testimonials.length; i++) {
        const offset = (i - middle + testimonials.length) % testimonials.length;
        const originalIndex = (activeIndex + offset) % testimonials.length;
        const testimonial = testimonials.find(t => t.originalIndex === originalIndex);
        if(testimonial) {
          reordered.push(testimonial);
        }
    }
    return reordered;
  }, [activeIndex]);

  return (
    <div className="relative w-full max-w-6xl mx-auto text-center py-16 px-4 sm:px-6">
      <SectionTitle className="mb-12 shadow-sm w-full" bgClass="bg-true-orange-medium">
        {t("title")}
      </SectionTitle>
      <ScrollReveal variant="scale" delay={0.15}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-16 min-h-[16rem] flex flex-col justify-center items-center w-full"
        >
          <Card className="flex-col w-full text-center">
            <blockquote className="text-lg md:text-xl font-sans mb-6 text-gray-800">
              {t("quote", { text: t(`items.${testimonialsData[activeIndex].id}.text`) })}
            </blockquote>
            <p className="font-sans font-bold text-true-navy">{t(`items.${testimonialsData[activeIndex].id}.author`)}</p>
            <p className="font-sans">{t(`items.${testimonialsData[activeIndex].id}.role`)}</p>
          </Card>
        </motion.div>
      </AnimatePresence>
      </ScrollReveal>
      
      <StaggerContainer className="flex justify-center items-center gap-4 flex-wrap" stagger={0.08}>
        {reorderedTemonials.map((testimonial) => {
          const isActive = activeIndex === testimonial.originalIndex;
          return (
            <StaggerItem key={`stagger-${testimonial.originalIndex}`} variant="pop">
            <motion.button 
              layout
              key={testimonial.originalIndex} 
              onClick={() => handleIndicatorClick(testimonial.originalIndex)}
              className={`focus:outline-none ${isActive ? 'mx-2' : ''}`}
              animate={isActive ? "active" : "inactive"}
              whileHover={isActive ? "active" : "hover"}
              transition={{ type: "spring", stiffness: 500, damping: 30, mass: 1 }}
            >
              <motion.div
                className="p-1 rounded-full"
                variants={{
                  inactive: { scale: 0.9, boxShadow: `0 0 0 0px ${TRUE_GRAY_LIGHT}` },
                  active:   { scale: 1.1, boxShadow: `0 0 0 3px ${TRUE_GRAY_LIGHT}` },
                  hover:    { scale: 1,   boxShadow: `0 0 0 3px ${TRUE_GRAY_LIGHT}` }
                }}
                transition={{ duration: 0.3 }}
              >
                <Image
                  src={testimonial.image}
                  alt={t(`items.${testimonial.id}.author`)}
                  width={80}
                  height={80}
                  className="rounded-full object-cover w-16 h-16 md:w-20 md:h-20"
                />
              </motion.div>
            </motion.button>
            </StaggerItem>
          )}
        )}
      </StaggerContainer>
    </div>
  );
};

export default TestimonialCarousel;