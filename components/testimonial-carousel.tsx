"use client";
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { SectionTitle } from './section-title';
import { Card } from './card';
import { ScrollReveal, StaggerContainer, StaggerItem } from './scroll-reveal';

const testimonialsData = [
  {
    text: "Desde que compramos 'Luz, Biblia, Acción', nuestras tardes de domingo cambiaron por completo. Es increíble ver cómo mis hijos dejan las pantallas para sentarse juntos a jugar, hacer mímica y reír aprendiendo historias de la Biblia. ¡Totalmente recomendado!",
    author: "Familia García",
    role: "Jugadores frecuentes",
    image: "/images/family.jpg"
  },
  {
    text: "Como abuelo, a veces me costaba encontrar actividades para compartir con mis nietos. Los juegos de memoria '¿Recuerdas?' han sido un puente maravilloso. Son fáciles de aprender y nos mantienen la mente ágil.",
    author: "Roberto y sus nietos",
    role: "Abuelo de 3 niños",
    image: "/images/roberto_granpa.png"
  },
  {
    text: "Mis hijos y sus amigos siempre buscan juegos rápidos y divertidos para sus tardes. '¿Quién Soy?' en edición personajes bíblicos es un éxito rotundo. Las partidas son súper dinámicas y siempre los dejan con ganas de más.",
    author: "Yasmir (Mamá de Sofia)",
    role: "Grupo de amigos",
    image: "/images/sofis_mom.jpg"
  },
  {
    text: "La calidad de los materiales y las ilustraciones es excepcional. A mis hijas pequeñas les encantan las cartas y las historias bíblicas adaptadas. Además, las mecánicas son claras y fáciles de entender para ellas.",
    author: "Familia Pérez",
    role: "Padres de dos niñas",
    image: "/images/family_2.png"
  },
  {
    text: "En la escuela dominical y grupos de niños lo usamos como herramienta didáctica y los chicos están fascinados. Aprenden valores bíblicos, a colaborar y a esperar su turno de una forma alegre y participativa.",
    author: "Laura M. y sus alumnos",
    role: "Docente y líder de niños",
    image: "/images/maestra.png"
  }
];

const TRUE_GRAY_LIGHT = 'var(--true-lighter-gray)';

const TestimonialCarousel = () => {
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
    <div className="relative w-full max-w-6xl mx-auto text-center py-16 px-6">
      <SectionTitle className="mb-12 shadow-sm w-full" bgClass="bg-true-orange-medium">
        Qué dicen de nuestros juegos...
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
              “{testimonialsData[activeIndex].text}”
            </blockquote>
            <p className="font-sans font-bold text-true-navy">{testimonialsData[activeIndex].author}</p>
            <p className="font-sans">{testimonialsData[activeIndex].role}</p>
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
                  alt={testimonial.author}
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