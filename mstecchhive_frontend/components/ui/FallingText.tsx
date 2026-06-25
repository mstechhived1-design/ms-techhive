'use client';

import { useRef, useState, useEffect } from 'react';
import Matter from 'matter-js';

interface FallingTextProps {
  text?: string;
  highlightWords?: string[];
  trigger?: 'auto' | 'scroll' | 'click' | 'hover';
  delay?: number; // delay in milliseconds
  backgroundColor?: string;
  wireframes?: boolean;
  gravity?: number;
  mouseConstraintStiffness?: number;
  fontSize?: string;
  className?: string;
}

const FallingText = ({
  text = '',
  highlightWords = [],
  trigger = 'auto',
  delay = 0,
  backgroundColor = 'transparent',
  wireframes = false,
  gravity = 1,
  mouseConstraintStiffness = 0.2,
  fontSize = '1rem',
  className = ''
}: FallingTextProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const [effectStarted, setEffectStarted] = useState(false);

  useEffect(() => {
    if (!textRef.current) return;
    const words = text.split('|').map(w => w.trim()).filter(Boolean);

    const newHTML = words
      .map(word => {
        const isHighlighted = highlightWords.some(hw => word.toLowerCase().includes(hw.toLowerCase()));
        return `<span
          class="inline-block mx-2 my-1 px-5 py-2.5 rounded-full border border-border bg-card text-card-foreground shadow-md font-medium transition-colors select-none ${isHighlighted ? 'text-primary border-primary/40 font-bold bg-primary/5' : ''}"
          style="visibility: hidden; white-space: nowrap;"
        >
          ${word}
        </span>`;
      })
      .join('');

    textRef.current.innerHTML = newHTML;
  }, [text, highlightWords]);

  useEffect(() => {
    if (trigger === 'auto') {
      const timer = setTimeout(() => {
        setEffectStarted(true);
      }, delay);
      return () => clearTimeout(timer);
    } else if (trigger === 'scroll' && containerRef.current) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            const timer = setTimeout(() => {
              setEffectStarted(true);
            }, delay);
            observer.disconnect();
            return () => clearTimeout(timer);
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, [trigger, delay]);

  useEffect(() => {
    if (!effectStarted || !containerRef.current || !textRef.current || !canvasContainerRef.current) return;

    let engine: Matter.Engine;
    let runner: Matter.Runner;
    let render: Matter.Render;
    let animId: number;

    const setupPhysics = () => {
      const container = containerRef.current!;
      const textContainer = textRef.current!;
      const canvasContainer = canvasContainerRef.current!;
      
      const { Engine, Render, World, Bodies, Runner, Mouse, MouseConstraint } = Matter;
      
      const width = container.offsetWidth;
      const height = container.offsetHeight;
      if (width <= 0 || height <= 0) return;

      engine = Engine.create();
      engine.world.gravity.y = gravity * 2.5; // High gravity for speed

      render = Render.create({
        element: canvasContainer,
        engine,
        options: { width, height, background: 'transparent', wireframes: false }
      });

      // SECURE BOUNDARIES: Thick walls to prevent glitching
      const wallThickness = 200;
      const floor = Bodies.rectangle(width / 2, height + wallThickness / 2, width * 2, wallThickness, { isStatic: true });
      const leftWall = Bodies.rectangle(-wallThickness / 2, height / 2, wallThickness, height * 4, { isStatic: true });
      const rightWall = Bodies.rectangle(width + wallThickness / 2, height / 2, wallThickness, height * 4, { isStatic: true });
      const ceiling = Bodies.rectangle(width / 2, -wallThickness / 2 - 1000, width * 2, wallThickness, { isStatic: true });

      const wordSpans = textContainer.querySelectorAll('span');
      if (wordSpans.length === 0) return;

      const wordBodies = Array.from(wordSpans).map((elem, idx) => {
        // Force the element to stay in place for measurement
        elem.style.visibility = 'visible';
        const rect = elem.getBoundingClientRect();
        
        // Horizontal constraint: spawn within card width with jitter
        const spawnX = (width * 0.25) + (Math.random() * (width * 0.5));
        // Stagger spawn vertically high above to ensure the engine sees them all as they fall
        const spawnY = -200 - (idx * 120); 

        const body = Bodies.rectangle(spawnX, spawnY, rect.width, rect.height, {
          restitution: 0.2, // Low bounce for faster settling
          frictionAir: 0.01, // Low drag for speed
          friction: 0.1,
          chamfer: { radius: 15 }
        });

        // Fast initial drop
        Matter.Body.setVelocity(body, { 
          x: (Math.random() - 0.5) * 5, 
          y: 18 // High initial speed
        });
        
        // Set body mass to be consistent
        Matter.Body.setMass(body, 1);
        
        // Prepare DOM element for absolute positioning
        elem.style.position = 'absolute';
        elem.style.top = '0';
        elem.style.left = '0';
        elem.style.margin = '0';
        elem.style.willChange = 'transform';
        elem.style.transform = `translate3d(${spawnX}px, ${spawnY}px, 0) translate(-50%, -50%)`;

        return { elem, body };
      });

      const mouse = Mouse.create(container);
      const mouseConstraint = MouseConstraint.create(engine, {
        mouse,
        constraint: { stiffness: 0.2, render: { visible: false } }
      });
      // @ts-ignore
      render.mouse = mouse;

      World.add(engine.world, [floor, leftWall, rightWall, ceiling, mouseConstraint, ...wordBodies.map(wb => wb.body)]);

      runner = Runner.create();
      Runner.run(runner, engine);

      const update = () => {
        // Triple physics sub-steps for extreme speed and precision
        for (let i = 0; i < 2; i++) {
           Matter.Engine.update(engine, 1000 / 60);
        }

        wordBodies.forEach(({ body, elem }) => {
          const { x, y } = body.position;
          // GPU accelerated positioning
          elem.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${body.angle}rad)`;
        });
        animId = requestAnimationFrame(update);
      };
      animId = requestAnimationFrame(update);

      return () => {
        cancelAnimationFrame(animId);
        Runner.stop(runner);
        Render.stop(render);
        World.clear(engine.world, false);
        Engine.clear(engine);
        if (canvasContainer) canvasContainer.innerHTML = '';
      };
    };

    let cleanup: (() => void) | undefined;
    
    // Crucial: Wait long enough for React to render the spans so getBoundingClientRect() is 100% accurate
    const timer = setTimeout(() => {
      cleanup = setupPhysics();
    }, 200);

    const handleResize = () => {
      if (cleanup) cleanup();
      cleanup = setupPhysics();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
      if (cleanup) cleanup();
    };
  }, [effectStarted, gravity, text, highlightWords]);

  const handleTrigger = () => {
    if (!effectStarted) setEffectStarted(true);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full cursor-default overflow-hidden ${className}`}
      onClick={trigger === 'click' ? handleTrigger : undefined}
      onMouseEnter={trigger === 'hover' ? handleTrigger : undefined}
    >
      <div
        ref={textRef}
        className="absolute inset-0 z-10 w-full"
        style={{ fontSize, lineHeight: 1.4 }}
      />
      <div className="absolute inset-0 z-0 pointer-events-none" ref={canvasContainerRef} />
    </div>
  );
};

export default FallingText;
