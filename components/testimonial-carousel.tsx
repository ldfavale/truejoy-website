"use client";
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { SectionTitle } from './section-title';
import { Card } from './card';
import { ScrollReveal } from './scroll-reveal';

// Textos en messages/es-UY.json (storefront.home.testimonials.items.<id>)
const people = ["gerardo", "yasmir"] as const;

const TestimonialCarousel = () => {
  const t = useTranslations("storefront.home.testimonials");

  return (
    <div className="relative w-full max-w-6xl mx-auto text-center py-16 px-4 sm:px-6">
      <SectionTitle className="mb-12 shadow-sm w-full" bgClass="bg-true-orange-medium">
        {t("title")}
      </SectionTitle>
      <ScrollReveal variant="scale" delay={0.15}>
        <Card className="flex-col w-full text-center mb-12">
          {people.map((person) => (
            <figure key={person} className="mb-6 last:mb-0">
              <blockquote className="text-lg md:text-xl font-sans mb-2 text-gray-800">
                {t("quote", { text: t(`items.${person}.text`) })}
              </blockquote>
              <figcaption className="font-sans font-bold text-true-navy">
                {t(`items.${person}.author`)}
              </figcaption>
            </figure>
          ))}
        </Card>
        <div className="inline-block p-1 rounded-full ring-[3px] ring-(--true-lighter-gray)">
          <Image
            src="/images/gerardo-yasmir.jpg"
            alt={t("photoAlt")}
            width={192}
            height={192}
            className="rounded-full object-cover w-40 h-40 md:w-48 md:h-48"
          />
        </div>
      </ScrollReveal>
    </div>
  );
};

export default TestimonialCarousel;
