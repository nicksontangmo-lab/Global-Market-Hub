import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Package } from 'lucide-react';

export default function ProductImageCarousel({ images = [], alt = 'Product', className = '', autoRotate = true }) {
  const slides = [...new Set(images.filter(Boolean))];
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef(null);
  const scrollTimer = useRef(null);
  const resumeTimer = useRef(null);

  useEffect(() => {
    setActiveIndex(index => Math.min(index, Math.max(0, slides.length - 1)));
  }, [slides.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slides.length < 2 || !autoRotate) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduceMotion || document.hidden) return;
    const timer = window.setInterval(() => setActiveIndex(index => (index + 1) % slides.length), 4200);
    return () => window.clearInterval(timer);
  }, [activeIndex, autoRotate, paused, slides.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || slides.length < 2) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    track.scrollTo({ left: activeIndex * track.clientWidth, behavior });
  }, [activeIndex, slides.length]);

  useEffect(() => () => {
    window.clearTimeout(scrollTimer.current);
    window.clearTimeout(resumeTimer.current);
  }, []);

  function handleScroll() {
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
      const track = trackRef.current;
      if (track?.clientWidth) setActiveIndex(Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth))));
    }, 100);
  }

  function pauseAfterTouch() {
    setPaused(true);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setPaused(false), 5000);
  }

  function moveBy(amount) {
    setActiveIndex(index => (index + amount + slides.length) % slides.length);
  }

  if (!slides.length) {
    return <div className={`product-placeholder ${className}`} aria-label="No product image available"><Package size={38}/></div>;
  }

  return <div
    className={`product-image-carousel ${className}`}
    role="region"
    aria-roledescription="carousel"
    aria-label={`${alt} photos`}
    onMouseEnter={() => setPaused(true)}
    onMouseLeave={() => setPaused(false)}
    onFocusCapture={() => setPaused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
    onTouchStart={pauseAfterTouch}
    onTouchEnd={pauseAfterTouch}
  >
    <div className="product-image-track" ref={trackRef} onScroll={handleScroll}>
      {slides.map((src, index) => <div className="product-image-slide" key={`${src}-${index}`} aria-hidden={index !== activeIndex}>
        <img src={src} alt={index === activeIndex ? alt : ''} loading="lazy" decoding="async" draggable="false"/>
      </div>)}
    </div>
    {slides.length > 1 && <>
      <button type="button" className="product-carousel-arrow product-carousel-prev" aria-label="Previous product photo" onClick={() => moveBy(-1)}><ChevronLeft size={18}/></button>
      <button type="button" className="product-carousel-arrow product-carousel-next" aria-label="Next product photo" onClick={() => moveBy(1)}><ChevronRight size={18}/></button>
      <div className="product-carousel-dots" aria-label={`Photo ${activeIndex + 1} of ${slides.length}`}>
        {slides.map((_, index) => <button type="button" key={index} className={index === activeIndex ? 'active' : ''} aria-label={`Show photo ${index + 1}`} aria-current={index === activeIndex ? 'true' : undefined} onClick={() => setActiveIndex(index)}/>)}
      </div>
    </>}
  </div>;
}
