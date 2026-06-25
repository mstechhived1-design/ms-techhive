# Animation Preloading Strategy

## Overview
This document explains the animation preloading optimizations implemented to make animations faster and smoother throughout the application.

## What is Animation Preloading?

Animation preloading is the practice of preparing elements for animations **before** they're triggered. This reduces the perceived delay and makes animations feel instant and smooth.

## Optimizations Implemented

### 1. **GPU Acceleration Hints**
- **`will-change` CSS property**: Hints to the browser about upcoming animations
- **`force3D: true`**: Forces GSAP to use 3D transforms (GPU-accelerated)
- Applied to all animated elements before animations start

### 2. **Initial State Pre-setting**
- Elements are set to their initial animation state immediately on mount
- Uses `gsap.set()` to prepare transforms and opacity values
- Prevents layout shifts and prepares the browser's compositor layer

### 3. **RequestAnimationFrame Timing**
- Animations are initialized using `requestAnimationFrame` to ensure DOM is ready
- Prevents animation conflicts and ensures smooth initialization

### 4. **Image Preloading**
- First 3 images on Industries page use `priority` prop
- Images are loaded before they're needed
- Reduces animation stutter caused by image loading

### 5. **ScrollTrigger Optimization**
- Earlier trigger points (`top 75%` instead of `top 70%`) for smoother feel
- `fromTo` animations instead of `from` for better control
- ScrollTrigger refresh after setup for accurate calculations

## Performance Benefits

### Before Optimization:
- ❌ Animations start after scroll trigger
- ❌ Browser calculates transforms on-the-fly
- ❌ Images load during animation (causes stutter)
- ❌ Layout shifts during animation

### After Optimization:
- ✅ Animations are pre-prepared and ready
- ✅ GPU acceleration is active from the start
- ✅ Images are preloaded
- ✅ Smooth, instant-feeling animations
- ✅ No layout shifts

## Technical Details

### Industries Page Example

```typescript
// 1. Pre-set initial states
gsap.set(content, {
  opacity: 0,
  x: initialX,
  force3D: true,
});
content.style.willChange = 'transform, opacity';

// 2. Initialize animations with requestAnimationFrame
requestAnimationFrame(() => {
  gsap.fromTo(content, 
    { opacity: 0, x: initialX },
    { 
      opacity: 1, 
      x: 0,
      scrollTrigger: { ... }
    }
  );
});
```

## Best Practices

1. **Always pre-set initial states** before creating animations
2. **Use `will-change`** for elements that will animate
3. **Preload images** that are part of animated sections
4. **Use `force3D: true`** for GPU acceleration
5. **Initialize in `requestAnimationFrame`** for timing accuracy

## Future Optimizations

- [ ] Intersection Observer for viewport-based preloading
- [ ] CSS animations for simple transforms (faster than JS)
- [ ] Animation timeline pre-calculation
- [ ] Reduced motion support for accessibility

## Testing

To verify preloading is working:

1. Open DevTools → Performance tab
2. Record while navigating to Industries page
3. Check for:
   - No layout shifts during animation
   - Smooth 60fps animations
   - GPU-accelerated layers (green in Layers panel)

## Notes

- Preloading adds minimal overhead (one-time setup)
- Benefits are most noticeable on lower-end devices
- Works best with ScrollTrigger-based animations
- Compatible with all modern browsers

