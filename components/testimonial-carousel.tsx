"use client";
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { PenLine } from 'lucide-react';
import { SectionTitle } from './section-title';
import { Card } from './card';
import { ScrollReveal, StaggerContainer, StaggerItem } from './scroll-reveal';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { TestimonialSubmitDialog } from './testimonial-submit-dialog';
import { carouselItems, quoteParagraphs, testimonialInitials } from '@/lib/testimonial-rules';
import type { Testimonial } from '@/lib/types';

const TRUE_GRAY_LIGHT = 'var(--true-lighter-gray)';
const VISIBILITY_CLASS = { all: undefined, wide: 'hidden sm:block', none: 'hidden' } as const;

const AVATAR_SIZE = { active: 'w-20 h-20 md:w-24 md:h-24', inactive: 'w-16 h-16 md:w-20 md:h-20' } as const;

type TestimonialCarouselProps = {
  testimonials: Testimonial[];
  /** Se lee en el servidor al pedir la página: null deja cerrado el envío. */
  turnstileSiteKey: string | null;
};

const TestimonialCarousel = ({ testimonials, turnstileSiteKey }: TestimonialCarouselProps) => {
  const t = useTranslations("storefront.home.testimonials");
  const [activeIndex, setActiveIndex] = useState(0);
  const [submitOpen, setSubmitOpen] = useState(false);

  // La lista puede achicarse desde el panel mientras la página está abierta
  const selected = Math.min(activeIndex, Math.max(testimonials.length - 1, 0));
  const active = testimonials[selected];
  const paragraphs = active ? quoteParagraphs(active.quote) : [];

  return (
    <div className="relative w-full max-w-6xl mx-auto text-center py-16 px-4 sm:px-6">
      <SectionTitle className="mb-12 shadow-sm w-full" bgClass="bg-true-orange-medium">
        {t("title")}
      </SectionTitle>
      {active && (
      <>
      <ScrollReveal variant="scale" delay={0.15}>
      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-16 min-h-[16rem] flex flex-col justify-center items-center w-full"
        >
          <Card className="flex-col w-full text-center">
            <blockquote className="text-lg md:text-xl font-sans mb-6 text-gray-800 whitespace-pre-line space-y-6">
              {/* Cada párrafo va entre comillas, también cuando el testimonio tiene varios */}
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{t("quote", { text: paragraph })}</p>
              ))}
            </blockquote>
            <p className="font-sans font-bold text-true-navy">{active.author}</p>
          </Card>
        </motion.div>
      </AnimatePresence>
      </ScrollReveal>

      <StaggerContainer className="flex justify-center items-center gap-2 sm:gap-4" stagger={0.08}>
        {carouselItems(testimonials.length, selected).map(({ index, visibility }) => {
          const testimonial = testimonials[index];
          const isActive = selected === index;
          return (
            <StaggerItem key={testimonial.id} variant="pop" className={VISIBILITY_CLASS[visibility]}>
            <motion.button
              layout
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-pressed={isActive}
              className={`focus:outline-none focus-visible:ring-2 focus-visible:ring-true-orange rounded-full ${isActive ? 'mx-2' : ''}`}
              animate={isActive ? "active" : "inactive"}
              whileHover={isActive ? "active" : "hover"}
              transition={{ type: "spring", stiffness: 500, damping: 30, mass: 1 }}
            >
              <motion.div
                className="p-1 rounded-full"
                variants={{
                  inactive: { scale: 0.9, boxShadow: `0 0 0 0px ${TRUE_GRAY_LIGHT}` },
                  active:   { scale: 1, boxShadow: `0 0 0 3px ${TRUE_GRAY_LIGHT}` },
                  hover:    { scale: 1, boxShadow: `0 0 0 3px ${TRUE_GRAY_LIGHT}` }
                }}
                transition={{ duration: 0.3 }}
              >
                {testimonial.image_url ? (
                  <Image
                    src={testimonial.image_url}
                    alt={testimonial.author}
                    width={96}
                    height={96}
                    className={`rounded-full object-cover ${isActive ? AVATAR_SIZE.active : AVATAR_SIZE.inactive}`}
                  />
                ) : (
                  // Sin foto: iniciales sobre el beige de la marca, del mismo tamaño que las fotos
                  <Avatar className={isActive ? AVATAR_SIZE.active : AVATAR_SIZE.inactive}>
                    <AvatarFallback className="bg-true-beige text-lg font-bold text-true-navy md:text-xl" aria-label={testimonial.author}>
                      {testimonialInitials(testimonial.author)}
                    </AvatarFallback>
                  </Avatar>
                )}
              </motion.div>
            </motion.button>
            </StaggerItem>
          )}
        )}
      </StaggerContainer>
      </>
      )}

      <button
        type="button"
        onClick={() => setSubmitOpen(true)}
        className="mt-10 inline-flex items-center gap-2 text-sm text-true-gray underline underline-offset-4 transition-colors hover:text-true-orange focus:outline-none focus-visible:ring-2 focus-visible:ring-true-orange rounded-sm"
      >
        <PenLine className="h-4 w-4" aria-hidden="true" />
        {t("submit.link")}
      </button>
      <TestimonialSubmitDialog open={submitOpen} onOpenChange={setSubmitOpen} turnstileSiteKey={turnstileSiteKey} />
    </div>
  );
};

export default TestimonialCarousel;
